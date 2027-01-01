// Google Classroom, Google Drive, and Gmail API client for the Admin Portal.

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const CLASSROOM_TOKEN_STORAGE_KEY = 'nxtstep_google_classroom_token'
const OAUTH_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo'
const CLASSROOM_API_BASE = 'https://classroom.googleapis.com/v1'
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'
const DRIVE_FOLDER_NAME = 'Nxt Step Tutoring - Session PDFs'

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

function buildSessionEmailContent({
  fromEmail,
  toEmail,
  courseName,
  sessionNo,
  sessionTopics,
  remarks,
  pdfFileName,
  driveWebViewLink,
}) {
  const { emails } = parseRecipientEmails(toEmail)
  const recipientList = emails.join(',')
  const subject = `Session #${String(sessionNo || '').trim()} Update${courseName ? ` - ${courseName}` : ''}`

  const lines = [
    `Classroom: ${courseName || 'Google Classroom'}`,
    `Session No: ${String(sessionNo || '').trim()}`,
    '',
    'Session Topics:',
    String(sessionTopics || '').trim(),
  ]

  const trimmedRemarks = String(remarks || '').trim()
  if (trimmedRemarks) {
    lines.push('', 'Remarks:', trimmedRemarks)
  }

  if (driveWebViewLink) {
    lines.push(
      '',
      `Session PDF${pdfFileName ? ` (${pdfFileName})` : ''}:`,
      driveWebViewLink
    )
  } else if (pdfFileName) {
    lines.push('', `Attached PDF in Classroom: ${pdfFileName}`)
  }

  lines.push('', `-- Nxt Step Tutoring${fromEmail ? ` (${fromEmail})` : ''}`)

  return {
    recipientList,
    subject,
    body: lines.join('\n'),
  }
}

/**
 * Build a lightweight Gmail Web standalone compose URL (tf=1) from explicit fields.
 * Uses encodeURIComponent (%20 spaces) and caps body length to avoid browser/Gmail URL limits.
 */
export function createGmailComposeUrl({ fromEmail, to, subject, body }) {
  const safeBody = body.length > 1200 ? `${body.slice(0, 1180)}...` : body
  const parts = [
    'view=cm',
    'fs=1',
    'tf=1',
    `to=${encodeURIComponent(to || '')}`,
    `su=${encodeURIComponent(subject || '')}`,
    `body=${encodeURIComponent(safeBody)}`,
  ]
  if (fromEmail) {
    parts.push(`authuser=${encodeURIComponent(fromEmail)}`)
  }
  return `https://mail.google.com/mail/?${parts.join('&')}`
}

/**
 * Build a lightweight Gmail Web standalone compose URL (tf=1) with From = admin, To = form email.
 */
export function buildGmailComposeHref(params) {
  const { recipientList, subject, body } = buildSessionEmailContent(params)
  return createGmailComposeUrl({
    fromEmail: params.fromEmail,
    to: recipientList,
    subject,
    body,
  })
}
