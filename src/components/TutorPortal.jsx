import { useState, useEffect, useRef, useCallback } from 'react'
import {
  TUTOR_REPORT_EMAIL,
  FORMSUBMIT_AJAX_URL,
  GOOGLE_CLIENT_ID,
  GOOGLE_ADMIN_LOGIN_SCOPES,
  SESSION_TYPES,
  HOMEWORK_STATUSES,
  RATING_SCALE,
  decodeGoogleCredential,
  isAuthorizedTutorEmail,
  isAdminTutorEmail,
} from '../data/tutorPortal'
import {
  ensureGsiScript,
  fetchGoogleUserProfile,
  saveClassroomToken,
  clearStoredClassroomToken,
} from '../services/googleClassroomApi'
import ClassroomUpdatesPanel from './ClassroomUpdatesPanel'
import Footer from './Footer'

const AUTH_STORAGE_KEY = 'nxtstep_tutor_google_session'
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const BASE_TITLE = 'Kavitha JR — Online Math Tutor | US & Canada'

function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayDate(isoDate) {
  if (!isoDate || !isoDate.includes('-')) return isoDate || ''
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

function createInitialFormState(tutorName = '') {
  return {
    date: getTodayIsoDate(),
    studentName: '',
    sessionNo: '',
    subject: '',
    tutorName,
    sessionType: '',
    understanding: null,
    participation: null,
    homeworkStatus: '',
    remarks: '',
  }
}

function buildMailtoHref(form, tutorEmail = '') {
  const displayDate = formatDisplayDate(form.date)
  const subject = `Session Report: ${form.studentName.trim()} (Session #${form.sessionNo.trim()}) - ${displayDate}`
  const lines = [
    'TUTOR PORTAL — SESSION REPORT',
    '----------------------------------------',
    `Date: ${displayDate}`,
    `Student Name: ${form.studentName.trim()}`,
    `Session No: ${form.sessionNo.trim()}`,
    `Subject: ${form.subject.trim()}`,
    `Tutor Name: ${form.tutorName.trim()}`,
    tutorEmail ? `Signed-in Google Account: ${tutorEmail}` : null,
    `Session Type: ${form.sessionType}`,
    '',
    'Student Progress',
    `Student Understanding: ${form.understanding} / 5`,
    `Student Participation: ${form.participation} / 5`,
    `Previous Homework Status: ${form.homeworkStatus || 'Not specified'}`,
    `Tutor Remarks: ${form.remarks.trim() || 'None'}`,
  ].filter((line) => line !== null)
  return `mailto:${TUTOR_REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`
}

function isValidPortalSession(session) {
  if (!session?.email) return false
  if (session.role === 'admin') {
    return isAdminTutorEmail(session.email)
  }
  if (session.role === 'tutor') {
    return isAuthorizedTutorEmail(session.email) && !isAdminTutorEmail(session.email)
  }
  if (session.role) return false
  return isAuthorizedTutorEmail(session.email) || isAdminTutorEmail(session.email)
}

function loadSavedTutorSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.email || (parsed.exp && parsed.exp * 1000 <= Date.now())) {
      sessionStorage.removeItem(AUTH_STORAGE_KEY)
      return null
    }
    if (!isValidPortalSession(parsed)) {
      sessionStorage.removeItem(AUTH_STORAGE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function RatingSelector({ label, value, onChange, lowHint, highHint }) {
  return (
    <div className="tutor-rating-block">
      <span className="tutor-field-label">{label}</span>
      <div className="tutor-rating-buttons" role="radiogroup" aria-label={label}>
        {RATING_SCALE.map((score) => {
          const selected = value === score
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`tutor-rating-btn${selected ? ' active' : ''}`}
              onClick={() => onChange(score)}
            >
              {score}
            </button>
          )
        })}
      </div>
      <div className="tutor-rating-hints">
        <span>{lowHint}</span>
        <span>{highHint}</span>
      </div>
    </div>
  )
}

function TutorPortal() {
  const [tutorSession, setTutorSession] = useState(loadSavedTutorSession)
  const isAdmin = Boolean(
    tutorSession && tutorSession.role !== 'tutor' && isAdminTutorEmail(tutorSession.email)
  )
  const [loginError, setLoginError] = useState('')
  const [gsiReady, setGsiReady] = useState(false)
  const [gsiLoadError, setGsiLoadError] = useState(false)
  const [isAdminConnecting, setIsAdminConnecting] = useState(false)
  const [avatarLoadError, setAvatarLoadError] = useState(false)
  const googleButtonRef = useRef(null)

  // Session report state
  const [form, setForm] = useState(() => createInitialFormState(tutorSession?.name || ''))
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState('idle') // 'idle' | 'success' | 'fallback'
  const [submittedSummary, setSubmittedSummary] = useState(null)

  useEffect(() => {
    if (!tutorSession) {
      document.title = 'Tutor Login | Nxt Step Tutoring'
    } else if (isAdmin) {
      document.title = 'Admin Portal — Google Classroom | Nxt Step Tutoring'
    } else {
      document.title = 'Tutor Portal — Report a Session | Nxt Step Tutoring'
    }
    window.scrollTo(0, 0)
    return () => {
      document.title = BASE_TITLE
    }
  }, [tutorSession, isAdmin])

  const handleGoogleCredentialResponse = useCallback((response) => {
    if (!response?.credential) {
      setLoginError('Google sign-in did not return a credential. Please try again.')
      return
    }

    try {
      const payload = decodeGoogleCredential(response.credential)
      if (!payload.email || !payload.email_verified) {
        setLoginError('Please sign in with a verified Google email address.')
        return
      }

      if (!isAuthorizedTutorEmail(payload.email)) {
        setLoginError(
          isAdminTutorEmail(payload.email)
            ? `Access restricted: ${payload.email} is an admin account. Only authorized tutor emails can access the Tutor Session Report portal — please use Admin Login instead.`
            : `Access restricted: ${payload.email} is not authorized for the Tutor Portal.`
        )
        return
      }

      const session = {
        name: payload.name || payload.email.split('@')[0],
        email: payload.email,
        picture: payload.picture || '',
        exp: payload.exp || null,
        role: 'tutor',
      }

      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
      setLoginError('')
      setAvatarLoadError(false)
      setTutorSession(session)
      setForm((prev) => ({
        ...prev,
        tutorName: prev.tutorName || session.name,
      }))
    } catch {
      setLoginError('Could not verify your Google sign-in token. Please try again.')
    }
  }, [])

  // Load Google Identity Services script and render official Sign in with Google button
  useEffect(() => {
    if (tutorSession || !GOOGLE_CLIENT_ID) return

    let cancelled = false

    const initGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleButtonRef.current) return

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
      })

      googleButtonRef.current.innerHTML = ''
      const isLight = document.documentElement.getAttribute('data-theme') === 'light'
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'standard',
        theme: isLight ? 'outline' : 'filled_black',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        width: 280,
      })
      setGsiReady(true)
    }

    if (window.google?.accounts?.id) {
      initGoogleButton()
      return () => {
        cancelled = true
      }
    }

    let script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GSI_SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    const handleLoad = () => initGoogleButton()
    const handleError = () => {
      if (!cancelled) setGsiLoadError(true)
    }

    script.addEventListener('load', handleLoad)
    script.addEventListener('error', handleError)

    return () => {
      cancelled = true
      script.removeEventListener('load', handleLoad)
      script.removeEventListener('error', handleError)
    }
  }, [tutorSession, handleGoogleCredentialResponse])

  const handleAdminGoogleClassroomLogin = async () => {
    if (!GOOGLE_CLIENT_ID) return
    setIsAdminConnecting(true)
    setLoginError('')

    try {
      await ensureGsiScript()
      if (!window.google?.accounts?.oauth2?.initTokenClient) {
        throw new Error('Google Sign-In is unavailable. Please reload the page.')
      }

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: GOOGLE_ADMIN_LOGIN_SCOPES.join(' '),
        callback: async (response) => {
          if (response?.error || !response?.access_token) {
            setIsAdminConnecting(false)
            setLoginError(
              response?.error_description ||
                response?.error ||
                'Google Classroom sign-in was cancelled or denied.'
            )
            return
          }

          try {
            const profile = await fetchGoogleUserProfile(response.access_token)
            if (!profile?.email || !profile?.email_verified) {
              throw new Error('Please sign in with a verified Google email address.')
            }
            if (!isAdminTutorEmail(profile.email)) {
              window.google?.accounts?.oauth2?.revoke?.(response.access_token, () => {})
              throw new Error(
                `Access restricted: ${profile.email} is not an admin Google Classroom account.`
              )
            }

            const expiresInSec = Number(response.expires_in) || 3600
            const expiresAtMs = Date.now() + expiresInSec * 1000
            const session = {
              name: profile.name || profile.email.split('@')[0],
              email: profile.email,
              picture: profile.picture || '',
              exp: Math.floor(expiresAtMs / 1000),
              role: 'admin',
            }

            sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
            saveClassroomToken({
              accessToken: response.access_token,
              scope: response.scope || '',
              expiresAt: expiresAtMs,
            })

            setLoginError('')
            setAvatarLoadError(false)
            setTutorSession(session)
          } catch (err) {
            setLoginError(
              err?.message || 'Could not complete admin Google Classroom sign-in.'
            )
          } finally {
            setIsAdminConnecting(false)
          }
        },
        error_callback: (err) => {
          setIsAdminConnecting(false)
          setLoginError(
            err?.message || 'Popup closed or blocked while signing in with Google.'
          )
        },
      })

      tokenClient.requestAccessToken({ prompt: 'select_account' })
    } catch (err) {
      setIsAdminConnecting(false)
      setLoginError(err?.message || 'Unable to start Google Classroom sign-in.')
    }
  }

  const handleLogout = () => {
    window.google?.accounts?.id?.disableAutoSelect()
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
    clearStoredClassroomToken()
    setTutorSession(null)
    setSubmitStatus('idle')
    setSubmittedSummary(null)
    setFormError('')
    setLoginError('')
    setForm(createInitialFormState(''))
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (formError) setFormError('')
  }

  const validateForm = () => {
    if (!form.date) return 'Please select the session date.'
    if (!form.studentName.trim()) return "Please enter the student's name."
    if (!form.sessionNo.trim()) return 'Please enter the session number.'
    if (!form.subject.trim()) return 'Please enter the subject.'
    if (!form.tutorName.trim()) return 'Please enter your tutor name.'
    if (!form.sessionType) return 'Please select a session type.'
    if (!form.understanding) return 'Please rate Student Understanding (1–5).'
    if (!form.participation) return 'Please rate Student Participation (1–5).'
    return ''
  }

  const handleSessionSubmit = async (e) => {
    e.preventDefault()
    const validationMessage = validateForm()
    if (validationMessage) {
      setFormError(validationMessage)
      return
    }

    setIsSubmitting(true)
    setFormError('')

    const displayDate = formatDisplayDate(form.date)
    const payload = {
      _subject: `Session Report: ${form.studentName.trim()} (Session #${form.sessionNo.trim()}) - ${displayDate}`,
      _template: 'table',
      _captcha: 'false',
      Date: displayDate,
      'Student Name': form.studentName.trim(),
      'Session No': form.sessionNo.trim(),
      Subject: form.subject.trim(),
      'Tutor Name': form.tutorName.trim(),
      'Signed-in Google Account': tutorSession.email,
      'Session Type': form.sessionType,
      'Student Understanding': `${form.understanding} / 5`,
      'Student Participation': `${form.participation} / 5`,
      'Previous Homework Status': form.homeworkStatus || 'Not specified',
      'Tutor Remarks': form.remarks.trim() || 'None',
    }

    try {
      const response = await fetch(FORMSUBMIT_AJAX_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.success === 'false' || data.success === false) {
        throw new Error(data.message || 'Email delivery service returned an error.')
      }

      setSubmittedSummary({ ...form, displayDate })
      setSubmitStatus('success')
    } catch {
      setSubmitStatus('fallback')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetForAnother = () => {
    setForm(createInitialFormState(tutorSession?.name || form.tutorName))
    setSubmitStatus('idle')
    setSubmittedSummary(null)
    setFormError('')
  }

  if (!tutorSession) {
    return (
      <article className="tutor-portal-page active" data-page="tutor-portal">
        <br />
        <br />
        <header>
          <span className="tutor-eyebrow">TUTOR &amp; ADMIN PORTAL</span>
          <h2 className="h2 article-title">Portal Login</h2>
        </header>

        <p className="page-subtitle">
          Choose your role below and sign in with your authorized Google account.
        </p>

        {!GOOGLE_CLIENT_ID ? (
          <section className="content-card tutor-login-card tutor-login-card--single">
            <div className="tutor-setup-notice" role="status" style={{ marginTop: 0 }}>
              <strong>Google Client ID needed:</strong> Set{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> (or paste your Web OAuth Client ID into{' '}
              <code>src/data/tutorPortal.js</code>) and add{' '}
              <code>https://www.nxtsteptutoring.com</code> and{' '}
              <code>http://localhost:5173</code> under Authorized JavaScript origins in Google
              Cloud Console.
            </div>
          </section>
        ) : gsiLoadError ? (
          <section className="content-card tutor-login-card tutor-login-card--single">
            <p className="notes-error" role="alert" style={{ marginBottom: 0 }}>
              Unable to load Google Sign-In. Please check your internet connection or disable
              script blockers and reload.
            </p>
          </section>
        ) : (
          <div className="tutor-login-grid">
            {/* Card 1: Tutor Login */}
            <section className="content-card tutor-login-card">
              <div className="tutor-google-login-box">
                <span className="tutor-role-badge">TUTOR LOGIN</span>
                <div className="tutor-google-icon-wrap" aria-hidden="true">
                  <ion-icon name="document-text-outline"></ion-icon>
                </div>
                <h3 className="h3 tutor-section-title">Tutor Session Portal</h3>
                <p className="tutor-section-desc tutor-login-card-desc">
                  For tutors to submit completed 1-on-1 session reports, student understanding
                  ratings, and monthly payroll tracking.
                </p>

                <div className="tutor-login-card-action">
                  <div className="tutor-google-btn-slot">
                    <div ref={googleButtonRef} />
                    {!gsiReady && <span className="tutor-field-hint">Loading Google Sign-In…</span>}
                  </div>
                </div>
              </div>
            </section>

            {/* Card 2: Admin Login */}
            <section className="content-card tutor-login-card">
              <div className="tutor-google-login-box">
                <span className="tutor-role-badge admin">ADMIN LOGIN</span>
                <div className="tutor-google-icon-wrap" aria-hidden="true">
                  <ion-icon name="school-outline"></ion-icon>
                </div>
                <h3 className="h3 tutor-section-title">Admin Google Classroom</h3>
                <p className="tutor-section-desc tutor-login-card-desc">
                  For admins only. One-step sign-in to connect Google Classroom, save session
                  updates with PDFs, and post announcements &amp; emails.
                </p>

                <div className="tutor-login-card-action">
                  <button
                    type="button"
                    className="hero-cta-btn primary tutor-admin-connect-btn"
                    onClick={handleAdminGoogleClassroomLogin}
                    disabled={isAdminConnecting}
                  >
                    <ion-icon name="logo-google" aria-hidden="true"></ion-icon>
                    <span>
                      {isAdminConnecting
                        ? 'Connecting Classroom...'
                        : 'Admin Sign In & Connect'}
                    </span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {loginError && (
          <p className="notes-error tutor-login-error" role="alert">
            {loginError}
          </p>
        )}

        <Footer />
      </article>
    )
  }

  return (
    <article className="tutor-portal-page active" data-page="tutor-portal">
      <br />
      <br />
      <div className="tutor-portal-topbar">
        <header>
          <span className="tutor-eyebrow">
            {isAdmin ? 'ADMIN PORTAL' : 'TUTOR PORTAL'}
          </span>
          <h2 className="h2 article-title">
            {isAdmin ? 'Google Classroom' : 'Report a session'}
          </h2>
        </header>

        <div className="tutor-session-pill">
          <span className="tutor-session-user">
            {tutorSession.picture && !avatarLoadError ? (
              <img
                src={tutorSession.picture}
                alt=""
                className="tutor-avatar-img"
                referrerPolicy="no-referrer"
                onError={() => setAvatarLoadError(true)}
              />
            ) : (
              <ion-icon name="person-circle-outline" aria-hidden="true"></ion-icon>
            )}
            <span className="tutor-session-meta">
              <span>{tutorSession.name}</span>
              <small>{tutorSession.email}</small>
            </span>
          </span>
          <button type="button" className="tutor-logout-btn" onClick={handleLogout}>
            <ion-icon name="log-out-outline" aria-hidden="true"></ion-icon>
            <span>Logout</span>
          </button>
        </div>
      </div>

      {isAdmin ? (
        <>
          <p className="page-subtitle">
            Connect Google Classroom, manage session updates with PDFs and remarks, and send
            updates to both Google Classroom announcements and email.
          </p>
          <ClassroomUpdatesPanel tutorSession={tutorSession} />
          <Footer />
        </>
      ) : (
        <>
          <p className="page-subtitle">
            Record each completed tutoring session for monthly payroll and student session tracking.
          </p>

          {submitStatus === 'success' && submittedSummary ? (
        <section className="content-card tutor-status-card" aria-live="polite">
          <div className="tutor-status-icon success">
            <ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon>
          </div>
          <h3 className="h3 tutor-status-title">Session submitted</h3>
          <p className="tutor-status-text">
            Your report for <strong>{submittedSummary.studentName}</strong> (Session #
            {submittedSummary.sessionNo}, {submittedSummary.displayDate}) has been sent to{' '}
            <span className="tutor-email-highlight">{TUTOR_REPORT_EMAIL}</span>.
          </p>
          <div className="tutor-status-actions">
            <button type="button" className="hero-cta-btn primary" onClick={handleResetForAnother}>
              <ion-icon name="add-circle-outline" aria-hidden="true"></ion-icon>
              <span>Report another session</span>
            </button>
          </div>
        </section>
      ) : (
        <form className="tutor-report-form" onSubmit={handleSessionSubmit} noValidate>
          {/* Section 1: Session details */}
          <section className="content-card tutor-form-card">
            <h3 className="h3 tutor-section-title">Session details</h3>

            <div className="tutor-form-grid">
              <div className="tutor-field">
                <label htmlFor="session-date" className="tutor-field-label">
                  Date
                </label>
                <input
                  id="session-date"
                  type="date"
                  className="tutor-input"
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  required
                />
                <span className="tutor-field-hint">
                  Formatted on report: {formatDisplayDate(form.date) || '30/12/2026'}
                </span>
              </div>

              <div className="tutor-field">
                <label htmlFor="student-name" className="tutor-field-label">
                  Student Name
                </label>
                <input
                  id="student-name"
                  type="text"
                  className="tutor-input"
                  placeholder="Enter student's name"
                  value={form.studentName}
                  onChange={(e) => updateField('studentName', e.target.value)}
                  required
                />
              </div>

              <div className="tutor-field">
                <label htmlFor="session-no" className="tutor-field-label">
                  Session No
                </label>
                <input
                  id="session-no"
                  type="number"
                  min="1"
                  className="tutor-input"
                  placeholder="e.g. 12"
                  value={form.sessionNo}
                  onChange={(e) => updateField('sessionNo', e.target.value)}
                  required
                />
              </div>

              <div className="tutor-field">
                <label htmlFor="session-subject" className="tutor-field-label">
                  Subject
                </label>
                <input
                  id="session-subject"
                  type="text"
                  className="tutor-input"
                  placeholder="e.g. Mathematics"
                  value={form.subject}
                  onChange={(e) => updateField('subject', e.target.value)}
                  required
                />
              </div>

              <div className="tutor-field">
                <label htmlFor="tutor-name" className="tutor-field-label">
                  Tutor Name
                </label>
                <input
                  id="tutor-name"
                  type="text"
                  className="tutor-input"
                  placeholder="Enter your name"
                  value={form.tutorName}
                  onChange={(e) => updateField('tutorName', e.target.value)}
                  required
                />
              </div>

              <div className="tutor-field">
                <label htmlFor="session-type" className="tutor-field-label">
                  Session Type
                </label>
                <select
                  id="session-type"
                  className="tutor-input tutor-select"
                  value={form.sessionType}
                  onChange={(e) => updateField('sessionType', e.target.value)}
                  required
                >
                  <option value="">Select session type</option>
                  {SESSION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Section 2: Student progress */}
          <section className="content-card tutor-form-card">
            <h3 className="h3 tutor-section-title">Student progress</h3>
            <p className="tutor-section-desc">
              Rate the student’s current understanding and participation.
            </p>

            <div className="tutor-progress-grid">
              <RatingSelector
                label="Student Understanding"
                value={form.understanding}
                onChange={(val) => updateField('understanding', val)}
                lowHint="1 — Needs support"
                highHint="5 — Excellent"
              />

              <RatingSelector
                label="Student Participation"
                value={form.participation}
                onChange={(val) => updateField('participation', val)}
                lowHint="1 — Low"
                highHint="5 — Excellent"
              />
            </div>

            <div className="tutor-optional-stack">
              <div className="tutor-field">
                <label htmlFor="homework-status" className="tutor-field-label">
                  Previous Homework Status <span className="tutor-optional-tag">(optional)</span>
                </label>
                <select
                  id="homework-status"
                  className="tutor-input tutor-select"
                  value={form.homeworkStatus}
                  onChange={(e) => updateField('homeworkStatus', e.target.value)}
                >
                  <option value="">Select if applicable</option>
                  {HOMEWORK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tutor-field">
                <label htmlFor="tutor-remarks" className="tutor-field-label">
                  Tutor Remarks <span className="tutor-optional-tag">(optional)</span>
                </label>
                <textarea
                  id="tutor-remarks"
                  rows="4"
                  className="tutor-input tutor-textarea"
                  placeholder="Add learning observations, areas of difficulty or anything the administrator should know."
                  value={form.remarks}
                  onChange={(e) => updateField('remarks', e.target.value)}
                />
              </div>
            </div>
          </section>

          {formError && (
            <p className="notes-error tutor-form-error" role="alert">
              {formError}
            </p>
          )}

          {submitStatus === 'fallback' && (
            <section className="content-card tutor-fallback-banner" role="alert">
              <div className="tutor-fallback-copy">
                <h4 className="h4">Automatic delivery needs activation or is unavailable</h4>
                <p>
                  If this is the first submission, check{' '}
                  <strong>{TUTOR_REPORT_EMAIL}</strong> for the one-time FormSubmit activation
                  email, or send this report directly via your email app:
                </p>
              </div>
              <a
                href={buildMailtoHref(form, tutorSession.email)}
                className="hero-cta-btn secondary"
              >
                <ion-icon name="mail-outline" aria-hidden="true"></ion-icon>
                <span>Open in Email App</span>
              </a>
            </section>
          )}

          <div className="tutor-submit-bar">
            <span className="tutor-destination-note">
              <ion-icon name="mail-outline" aria-hidden="true"></ion-icon>
              <span>Submits to {TUTOR_REPORT_EMAIL}</span>
            </span>
            <button type="submit" className="hero-cta-btn primary" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Submitting...' : 'Submit session'}</span>
              <ion-icon name="send-outline" aria-hidden="true"></ion-icon>
            </button>
          </div>
        </form>
          )}

          <Footer />
        </>
      )}
    </article>
  )
}

export default TutorPortal
