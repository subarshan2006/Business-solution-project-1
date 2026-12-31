// Tutor Portal configuration, Google Sign-In settings, and session form options.

export const TUTOR_REPORT_EMAIL = 'kavitha.nextsteptutoring@gmail.com'
export const ADMIN_TUTOR_EMAILS = [
  'kavitha.nextsteptutoring@gmail.com',
  'subarshan195@gmail.com',
]
export const FORMSUBMIT_AJAX_URL = `https://formsubmit.co/ajax/${TUTOR_REPORT_EMAIL}`

// Paste your Google OAuth 2.0 Web Client ID here (or set VITE_GOOGLE_CLIENT_ID in .env)
// Create one in Google Cloud Console -> APIs & Services -> Credentials -> OAuth client ID (Web application)
// Authorized JavaScript origins: https://www.nxtsteptutoring.com and http://localhost:5173
export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '918213413383-3oln25knj98sk8adgelhj6rcr6n66fgj.apps.googleusercontent.com'

// Google OAuth 2.0 scopes requested when the admin connects Google Classroom.
export const GOOGLE_CLASSROOM_SCOPES = [
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.announcements',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.profile.emails',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/gmail.send',
]

// Scopes for one-step Admin Login + Google Classroom connection.
export const GOOGLE_ADMIN_LOGIN_SCOPES = [
  'openid',
  'email',
  'profile',
  ...GOOGLE_CLASSROOM_SCOPES,
]

// Authorized tutor Google emails allowed to access the Tutor Portal.
// Leave empty ([]) to allow any verified Google account.
export const ALLOWED_TUTOR_EMAILS = [
  'kavitha.nextsteptutoring@gmail.com',
  'subarshan195@gmail.com',
]

export const SESSION_TYPES = [
  '1-on-1 Class',
  'Trial / Intro Session',
  'Test / Exam Prep',
  'Homework Review',
]

export const HOMEWORK_STATUSES = [
  'Completed',
  'Partially Completed',
  'Not Completed',
  'No Homework Assigned',
]

export const RATING_SCALE = [1, 2, 3, 4, 5]

/**
 * Decode a Google Identity Services JWT credential payload safely with UTF-8 support.
 */
export function decodeGoogleCredential(jwt) {
  const parts = jwt.split('.')
  if (parts.length !== 3) {
    throw new Error('Invalid Google credential format.')
  }

  const base64Url = parts[1]
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = window.atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  const json = new TextDecoder().decode(bytes)
  return JSON.parse(json)
}

/**
 * Check whether a Google email is authorized for the Tutor Portal.
 */
export function isAuthorizedTutorEmail(email) {
  if (!email) return false
  if (ALLOWED_TUTOR_EMAILS.length === 0) return true
  const normalized = email.trim().toLowerCase()
  return ALLOWED_TUTOR_EMAILS.some((allowed) => allowed.trim().toLowerCase() === normalized)
}

/**
 * Check whether the signed-in user is an admin (Google Classroom access).
 */
export function isAdminTutorEmail(email) {
  if (!email) return false
  const normalized = email.trim().toLowerCase()
  return ADMIN_TUTOR_EMAILS.some((adminEmail) => adminEmail.trim().toLowerCase() === normalized)
}
