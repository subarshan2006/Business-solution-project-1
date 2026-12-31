// Google Classroom, Google Drive, and Gmail API client for the Admin Portal.

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const CLASSROOM_TOKEN_STORAGE_KEY = 'nxtstep_google_classroom_token'
const OAUTH_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'
const CLASSROOM_API_BASE = 'https://classroom.googleapis.com/v1'
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'
const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1'
const DRIVE_FOLDER_NAME = 'Nxt Step Tutoring - Session PDFs'
const MAX_INLINE_EMAIL_PDF_BYTES = 8 * 1024 * 1024 // 8 MB safe limit for JSON raw payload

export function loadSavedClassroomToken() {
  try {
    const raw = sessionStorage.getItem(CLASSROOM_TOKEN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.accessToken || !parsed?.expiresAt || parsed.expiresAt <= Date.now() + 60_000) {
      sessionStorage.removeItem(CLASSROOM_TOKEN_STORAGE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveClassroomToken(tokenInfo) {
  try {
    sessionStorage.setItem(CLASSROOM_TOKEN_STORAGE_KEY, JSON.stringify(tokenInfo))
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredClassroomToken() {
  try {
    sessionStorage.removeItem(CLASSROOM_TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export class GoogleApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'GoogleApiError'
    this.status = status
  }
}

/**
 * Ensure the Google Identity Services script is loaded so both accounts.id and accounts.oauth2 exist.
 */
export function ensureGsiScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'))
  }
  if (window.google?.accounts?.oauth2 && window.google?.accounts?.id) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GSI_SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    if (window.google?.accounts?.oauth2 && window.google?.accounts?.id) {
      resolve()
      return
    }

    const onLoad = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error('Unable to load Google Identity Services script.'))
    }
    const cleanup = () => {
      script.removeEventListener('load', onLoad)
      script.removeEventListener('error', onError)
    }

    script.addEventListener('load', onLoad)
    script.addEventListener('error', onError)
  })
}

async function googleFetchJson(url, accessToken, options = {}) {
  const headers = new Headers(options.headers || {})
  headers.set('Authorization', `Bearer ${accessToken}`)

  const response = await fetch(url, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const apiMessage =
      data?.error?.message ||
      data?.error_description ||
      `Google API request failed (${response.status})`
    throw new GoogleApiError(apiMessage, response.status)
  }

  return data
}

/**
 * Fetch the signed-in Google user profile using an OAuth 2.0 access token.
 */
export async function fetchGoogleUserProfile(accessToken) {
  return googleFetchJson(OAUTH_USERINFO_URL, accessToken)
}

/**
 * Fetch active Google Classrooms where the signed-in admin teaches (or participates).
 */
export async function fetchGoogleClassrooms(accessToken) {
  const collectCourses = async (queryParams) => {
    const items = []
    let pageToken = ''

    do {
      const params = new URLSearchParams(queryParams)
      if (pageToken) params.set('pageToken', pageToken)
      const data = await googleFetchJson(
        `${CLASSROOM_API_BASE}/courses?${params.toString()}`,
        accessToken
      )
      if (Array.isArray(data.courses)) {
        items.push(...data.courses)
      }
      pageToken = data.nextPageToken || ''
    } while (pageToken)

    return items
  }

  let courses = await collectCourses({
    teacherId: 'me',
    courseStates: 'ACTIVE',
    pageSize: '100',
  })

  if (courses.length === 0) {
    courses = await collectCourses({
      courseStates: 'ACTIVE',
      pageSize: '100',
    })
  }

  return courses
}

/**
 * Fetch enrolled students (name & email if available) for quick-pick suggestions in a classroom.
 * Gracefully returns [] if roster/email permissions are restricted.
 */
export async function fetchCourseRosterEmails(accessToken, courseId) {
  try {
    const data = await googleFetchJson(
      `${CLASSROOM_API_BASE}/courses/${encodeURIComponent(courseId)}/students?pageSize=100`,
      accessToken
    )
    const students = Array.isArray(data.students) ? data.students : []
    return students
      .map((student) => ({
        userId: student.userId,
        name: student.profile?.name?.fullName || '',
        email: student.profile?.emailAddress || '',
      }))
      .filter((entry) => entry.email)
  } catch {
    return []
  }
}

async function getOrCreateSessionFolderId(accessToken) {
  const query = `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  const params = new URLSearchParams({
    q: query,
    fields: 'files(id,name)',
    pageSize: '1',
  })

  const searchResult = await googleFetchJson(
    `${DRIVE_API_BASE}/files?${params.toString()}`,
    accessToken
  )
  if (searchResult.files?.length > 0) {
    return searchResult.files[0].id
  }

  const created = await googleFetchJson(`${DRIVE_API_BASE}/files?fields=id`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  })
  return created.id
}

/**
 * Upload a PDF Blob/File to Google Drive inside the dedicated session PDFs folder.
 */
export async function uploadPdfToDrive(accessToken, pdfBlob, fileName) {
  let folderId = ''
  try {
    folderId = await getOrCreateSessionFolderId(accessToken)
  } catch {
    // Fallback to root Drive if folder creation fails
  }

  const metadata = {
    name: fileName || 'session-update.pdf',
    mimeType: 'application/pdf',
    ...(folderId ? { parents: [folderId] } : {}),
  }

  const boundary = `nxtstep_drive_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  const part1 = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    '',
    `--${boundary}`,
    'Content-Type: application/pdf',
    '',
    '',
  ].join('\r\n')
  const part2 = `\r\n--${boundary}--`
  const multipartBody = new Blob([part1, pdfBlob, part2])

  const uploaded = await googleFetchJson(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink`,
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  )

  // Make link readable so email recipients can open the Drive link if needed (ignore Workspace restrictions)
  try {
    await googleFetchJson(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(uploaded.id)}/permissions`,
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      }
    )
  } catch {
    // Non-fatal: Classroom attachment shares automatically with enrolled students
  }

  return uploaded
}

/**
 * Build the announcement text shared on Google Classroom.
 */
export function formatClassroomAnnouncementText({
  courseName,
  sessionNo,
  sessionTopics,
  remarks,
}) {
  const lines = [
    `Session #${String(sessionNo).trim()} Update${courseName ? ` — ${courseName}` : ''}`,
    '',
    'Session Topics:',
    String(sessionTopics || '').trim(),
  ]

  const trimmedRemarks = String(remarks || '').trim()
  if (trimmedRemarks) {
    lines.push('', 'Remarks:', trimmedRemarks)
  }

  return lines.join('\n')
}

/**
 * Publish a Google Classroom announcement (with optional Google Drive PDF attachment).
 */
export async function createClassroomAnnouncement(
  accessToken,
  { courseId, courseName, sessionNo, sessionTopics, remarks, driveFileId }
) {
  const text = formatClassroomAnnouncementText({
    courseName,
    sessionNo,
    sessionTopics,
    remarks,
  })

  const body = {
    text,
    state: 'PUBLISHED',
    ...(driveFileId
      ? {
          materials: [
            {
              driveFile: {
                driveFile: { id: driveFileId },
                shareMode: 'VIEW',
              },
            },
          ],
        }
      : {}),
  }

  return googleFetchJson(
    `${CLASSROOM_API_BASE}/courses/${encodeURIComponent(courseId)}/announcements`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  )
}

/**
 * Parse and validate one or more comma/semicolon-separated email addresses.
 */
export function parseRecipientEmails(rawEmail) {
  const parts = String(rawEmail || '')
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const invalid = parts.filter((email) => !emailRegex.test(email))

  return {
    emails: parts,
    invalid,
    isValid: parts.length > 0 && invalid.length === 0,
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function bytesToBase64(bytes) {
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return window.btoa(binary)
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str)
  return bytesToBase64(bytes)
}

function encodeBase64Url(str) {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function encodeMimeHeaderUtf8(value) {
  if (/^[\x20-\x7E]*$/.test(value)) return value
  return `=?UTF-8?B?${utf8ToBase64(value)}?=`
}

function chunkBase64Lines(base64) {
  return base64.replace(/(.{76})/g, '$1\r\n')
}

async function blobToBase64(blob) {
  const buffer = await blob.arrayBuffer()
  return bytesToBase64(new Uint8Array(buffer))
}

/**
 * Send a session update email via the authenticated admin's Gmail account,
 * attaching the PDF directly when <= 8 MB and linking the Drive PDF when available.
 */
export async function sendEmailViaGmail(
  accessToken,
  {
    fromEmail,
    toEmail,
    courseName,
    sessionNo,
    sessionTopics,
    remarks,
    pdfBlob,
    pdfFileName,
    driveWebViewLink,
  }
) {
  const { emails, isValid } = parseRecipientEmails(toEmail)
  if (!isValid) {
    throw new GoogleApiError('Please provide a valid recipient email address.', 400)
  }

  const subject = `Session #${String(sessionNo).trim()} Update — ${courseName || 'Google Classroom'}`
  const safeTopics = escapeHtml(sessionTopics).replace(/\n/g, '<br />')
  const safeRemarks = escapeHtml(remarks).replace(/\n/g, '<br />')
  const attachInline = Boolean(pdfBlob && pdfBlob.size <= MAX_INLINE_EMAIL_PDF_BYTES)

  const htmlBody = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #1f2937; max-width: 640px; line-height: 1.6;">
      <h2 style="margin: 0 0 8px; color: #111827;">Session #${escapeHtml(sessionNo)} Update</h2>
      <p style="margin: 0 0 16px; color: #4b5563;"><strong>Classroom:</strong> ${escapeHtml(courseName)}</p>
      <div style="padding: 14px 16px; background: #f9fafb; border-left: 4px solid #f59e0b; border-radius: 6px; margin-bottom: 14px;">
        <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 6px;">Session Topics</div>
        <div>${safeTopics}</div>
      </div>
      ${
        safeRemarks
          ? `<div style="padding: 14px 16px; background: #f9fafb; border-left: 4px solid #6b7280; border-radius: 6px; margin-bottom: 14px;">
              <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 6px;">Remarks</div>
              <div>${safeRemarks}</div>
            </div>`
          : ''
      }
      ${
        driveWebViewLink
          ? `<p style="margin: 12px 0;"><strong>Session PDF:</strong> <a href="${escapeHtml(driveWebViewLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(pdfFileName || 'Open PDF in Google Drive')}</a></p>`
          : pdfFileName && !attachInline
            ? `<p style="margin: 12px 0; color: #6b7280;"><em>Attached file (${escapeHtml(pdfFileName)}) exceeded 8 MB inline attachment limit.</em></p>`
            : ''
      }
      <p style="margin-top: 20px; font-size: 13px; color: #6b7280;">Sent via Nxt Step Tutoring Portal</p>
    </div>
  `.trim()

  const boundary = `nxtstep_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  const headers = [
    `From: ${fromEmail}`,
    `To: ${emails.join(', ')}`,
    `Subject: ${encodeMimeHeaderUtf8(subject)}`,
    'MIME-Version: 1.0',
  ]

  let rawMessage = ''

  if (attachInline) {
    const safeFileName = String(pdfFileName || 'session-update.pdf').replace(/["\r\n]/g, '')
    const pdfBase64 = chunkBase64Lines(await blobToBase64(pdfBlob))
    const htmlBase64 = chunkBase64Lines(utf8ToBase64(htmlBody))

    rawMessage = [
      ...headers,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      htmlBase64,
      '',
      `--${boundary}`,
      `Content-Type: application/pdf; name="${safeFileName}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${safeFileName}"`,
      '',
      pdfBase64,
      '',
      `--${boundary}--`,
    ].join('\r\n')
  } else {
    const htmlBase64 = chunkBase64Lines(utf8ToBase64(htmlBody))
    rawMessage = [
      ...headers,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      htmlBase64,
    ].join('\r\n')
  }

  return googleFetchJson(`${GMAIL_API_BASE}/users/me/messages/send`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: encodeBase64Url(rawMessage) }),
  })
}
