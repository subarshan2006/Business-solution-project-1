import { useState, useEffect, useCallback, useRef } from 'react'
import { GOOGLE_CLIENT_ID, GOOGLE_CLASSROOM_SCOPES } from '../data/tutorPortal'
import {
  getClassroomDraft,
  getAllClassroomDrafts,
  saveClassroomDraft,
  deleteClassroomDraft,
  getClassroomUpdates,
  getAllClassroomUpdateCounts,
  saveClassroomUpdate,
  deleteClassroomUpdate,
} from '../services/classroomStorage'
import {
  ensureGsiScript,
  loadSavedClassroomToken,
  saveClassroomToken,
  clearStoredClassroomToken,
  fetchGoogleClassrooms,
  uploadPdfToDrive,
  createClassroomAnnouncement,
  buildGmailComposeHref,
  parseRecipientEmails,
  GoogleApiError,
} from '../services/googleClassroomApi'

function createEmptyUpdateForm() {
  return {
    editingUpdateId: null,
    sessionNo: '',
    sessionTopics: '',
    remarks: '',
    email: '',
    pdfFileName: '',
    pdfFileSize: 0,
    pdfMimeType: '',
    pdfBlob: null,
  }
}

function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDateTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function openBlobInNewTab(blob) {
  if (!blob) return
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener,noreferrer')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function ClassroomUpdatesPanel({ tutorSession }) {
  const [tokenInfo, setTokenInfo] = useState(loadSavedClassroomToken)
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionError, setConnectionError] = useState('')

  const [classrooms, setClassrooms] = useState([])
  const [isLoadingClassrooms, setIsLoadingClassrooms] = useState(false)
  const [classroomError, setClassroomError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [draftsByCourse, setDraftsByCourse] = useState({})
  const [updateCountsByCourse, setUpdateCountsByCourse] = useState({})

  // Selected classroom & form state
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [form, setForm] = useState(createEmptyUpdateForm)
  const [courseUpdates, setCourseUpdates] = useState([])
  const [isLoadingCourseDetails, setIsLoadingCourseDetails] = useState(false)

  const [formError, setFormError] = useState('')
  const [statusNotice, setStatusNotice] = useState(null) // { type: 'saved' | 'sent' | 'partial' | 'error', title, message }
  const [isSaving, setIsSaving] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [retryingId, setRetryingId] = useState('')
  const [copiedNotice, setCopiedNotice] = useState(false)
  const [gmailModal, setGmailModal] = useState(null)
  const [gmailLaunchStarted, setGmailLaunchStarted] = useState(false)

  const fileInputRef = useRef(null)
  const gmailOpenedAtRef = useRef(0)
  const accessToken = tokenInfo?.accessToken || ''

  const refreshOverviewMetadata = useCallback(async () => {
    const [drafts, counts] = await Promise.all([
      getAllClassroomDrafts(),
      getAllClassroomUpdateCounts(),
    ])
    setDraftsByCourse(drafts)
    setUpdateCountsByCourse(counts)
  }, [])

  useEffect(() => {
    refreshOverviewMetadata()
  }, [refreshOverviewMetadata])

  useEffect(() => {
    if (!gmailModal) return

    const closeIfReturnedFromGmail = () => {
      if (
        gmailOpenedAtRef.current > 0 &&
        Date.now() - gmailOpenedAtRef.current >= 400 &&
        document.visibilityState !== 'hidden'
      ) {
        gmailOpenedAtRef.current = 0
        setGmailLaunchStarted(false)
        setGmailModal(null)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        gmailOpenedAtRef.current = 0
        setGmailLaunchStarted(false)
        setGmailModal(null)
      }
    }

    window.addEventListener('focus', closeIfReturnedFromGmail)
    document.addEventListener('visibilitychange', closeIfReturnedFromGmail)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('focus', closeIfReturnedFromGmail)
      document.removeEventListener('visibilitychange', closeIfReturnedFromGmail)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [gmailModal])

  const handleUnauthorized = useCallback(() => {
    clearStoredClassroomToken()
    setTokenInfo(null)
    setConnectionError(
      'Your Google Classroom session expired. Please click "Connect Google Classroom" again.'
    )
  }, [])

  const loadClassrooms = useCallback(
    async (token) => {
      if (!token) return
      setIsLoadingClassrooms(true)
      setClassroomError('')
      try {
        const list = await fetchGoogleClassrooms(token)
        setClassrooms(list)
        await refreshOverviewMetadata()
      } catch (err) {
        if (err instanceof GoogleApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        setClassroomError(
          err?.message ||
            'Could not load Google Classrooms. Make sure the Google Classroom API is enabled for your OAuth app.'
        )
      } finally {
        setIsLoadingClassrooms(false)
      }
    },
    [handleUnauthorized, refreshOverviewMetadata]
  )

  useEffect(() => {
    if (accessToken) {
      loadClassrooms(accessToken)
    }
  }, [accessToken, loadClassrooms])

  const handleConnectGoogleClassroom = async () => {
    if (!GOOGLE_CLIENT_ID) {
      setConnectionError('Google Client ID is not configured.')
      return
    }

    setIsConnecting(true)
    setConnectionError('')

    try {
      await ensureGsiScript()
      if (!window.google?.accounts?.oauth2?.initTokenClient) {
        throw new Error('Google OAuth2 client is unavailable. Please reload the page.')
      }

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: GOOGLE_CLASSROOM_SCOPES.join(' '),
        hint: tutorSession?.email || undefined,
        callback: (response) => {
          setIsConnecting(false)
          if (response?.error || !response?.access_token) {
            setConnectionError(
              response?.error_description ||
                response?.error ||
                'Google Classroom authorization was cancelled or denied.'
            )
            return
          }

          const expiresInSec = Number(response.expires_in) || 3600
          const saved = {
            accessToken: response.access_token,
            scope: response.scope || '',
            expiresAt: Date.now() + expiresInSec * 1000,
          }
          saveClassroomToken(saved)
          setTokenInfo(saved)
          setConnectionError('')
        },
        error_callback: (err) => {
          setIsConnecting(false)
          setConnectionError(
            err?.message || 'Popup closed or blocked while connecting Google Classroom.'
          )
        },
      })

      tokenClient.requestAccessToken({ prompt: tokenInfo ? 'consent' : '' })
    } catch (err) {
      setIsConnecting(false)
      setConnectionError(err?.message || 'Failed to start Google Classroom connection.')
    }
  }

  const handleDisconnectClassroom = () => {
    if (accessToken && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(accessToken, () => {})
    }
    clearStoredClassroomToken()
    setTokenInfo(null)
    setClassrooms([])
    setSelectedCourse(null)
    setConnectionError('')
    setClassroomError('')
  }

  const openCourseUpdates = async (course) => {
    setSelectedCourse(course)
    setFormError('')
    setStatusNotice(null)
    setIsLoadingCourseDetails(true)

    try {
      const [draft, history] = await Promise.all([
        getClassroomDraft(course.id),
        getClassroomUpdates(course.id),
      ])

      if (draft) {
        setForm({
          editingUpdateId: draft.editingUpdateId || null,
          sessionNo: draft.sessionNo || '',
          sessionTopics: draft.sessionTopics || '',
          remarks: draft.remarks || '',
          email: draft.email || '',
          pdfFileName: draft.pdfFileName || '',
          pdfFileSize: draft.pdfFileSize || 0,
          pdfMimeType: draft.pdfMimeType || '',
          pdfBlob: draft.pdfBlob || null,
        })
      } else {
        setForm(createEmptyUpdateForm())
      }

      setCourseUpdates(history)
    } finally {
      setIsLoadingCourseDetails(false)
    }
  }

  const handleBackToClassrooms = async () => {
    setSelectedCourse(null)
    setFormError('')
    setStatusNotice(null)
    await refreshOverviewMetadata()
  }

  const updateFormField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (formError) setFormError('')
    if (statusNotice) setStatusNotice(null)
  }

  const handlePdfSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      setFormError('Please select a valid PDF file (.pdf).')
      event.target.value = ''
      return
    }

    setForm((prev) => ({
      ...prev,
      pdfFileName: file.name,
      pdfFileSize: file.size,
      pdfMimeType: file.type || 'application/pdf',
      pdfBlob: file,
    }))
    setFormError('')
    setStatusNotice(null)
  }

  const handleRemovePdf = () => {
    setForm((prev) => ({
      ...prev,
      pdfFileName: '',
      pdfFileSize: 0,
      pdfMimeType: '',
      pdfBlob: null,
    }))
    if (fileInputRef.current) fileInputRef.current.value = ''
    setStatusNotice(null)
  }

  const handleSaveMessage = async () => {
    if (!selectedCourse) return

    const hasContent =
      form.sessionNo.trim() ||
      form.sessionTopics.trim() ||
      form.remarks.trim() ||
      form.email.trim() ||
      form.pdfBlob ||
      form.pdfFileName

    if (!hasContent) {
      setFormError('Enter session details before saving.')
      return
    }

    if (form.email.trim()) {
      const emailCheck = parseRecipientEmails(form.email)
      if (!emailCheck.isValid) {
        setFormError(`Invalid email address: ${emailCheck.invalid.join(', ')}`)
        return
      }
    }

    setIsSaving(true)
    setFormError('')

    try {
      const savedUpdate = await saveClassroomUpdate({
        id: form.editingUpdateId || undefined,
        courseId: selectedCourse.id,
        courseName: selectedCourse.name,
        sessionNo: form.sessionNo.trim(),
        sessionTopics: form.sessionTopics.trim(),
        remarks: form.remarks.trim(),
        email: form.email.trim(),
        pdfFileName: form.pdfFileName,
        pdfFileSize: form.pdfFileSize,
        pdfMimeType: form.pdfMimeType,
        pdfBlob: form.pdfBlob,
        status: 'saved',
        classroomStatus: 'pending',
        emailStatus: 'pending',
      })

      await saveClassroomDraft({
        courseId: selectedCourse.id,
        courseName: selectedCourse.name,
        editingUpdateId: savedUpdate.id,
        sessionNo: form.sessionNo.trim(),
        sessionTopics: form.sessionTopics.trim(),
        remarks: form.remarks.trim(),
        email: form.email.trim(),
        pdfFileName: form.pdfFileName,
        pdfFileSize: form.pdfFileSize,
        pdfMimeType: form.pdfMimeType,
        pdfBlob: form.pdfBlob,
      })

      setForm((prev) => ({ ...prev, editingUpdateId: savedUpdate.id }))
      const [history] = await Promise.all([
        getClassroomUpdates(selectedCourse.id),
        refreshOverviewMetadata(),
      ])
      setCourseUpdates(history)
      setStatusNotice({
        type: 'saved',
        title: 'Message saved',
        message: `Saved for ${selectedCourse.name}. Reopening this classroom will display all saved details.`,
      })
    } catch {
      setFormError('Could not save the message locally. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClearForm = async () => {
    if (!selectedCourse) return
    await deleteClassroomDraft(selectedCourse.id)
    setForm(createEmptyUpdateForm())
    if (fileInputRef.current) fileInputRef.current.value = ''
    setFormError('')
    setStatusNotice(null)
    await refreshOverviewMetadata()
  }

  const executeDualDelivery = async (payload, existingRecord = null) => {
    if (!accessToken) {
      throw new GoogleApiError(
        'Connect Google Classroom before submitting announcements and emails.',
        401
      )
    }

    let driveFileId = existingRecord?.driveFileId || ''
    let driveWebViewLink = existingRecord?.driveWebViewLink || ''
    let driveUploadError = ''

    if (payload.pdfBlob && !driveFileId) {
      try {
        const uploaded = await uploadPdfToDrive(
          accessToken,
          payload.pdfBlob,
          payload.pdfFileName
        )
        driveFileId = uploaded.id || ''
        driveWebViewLink = uploaded.webViewLink || ''
      } catch (err) {
        if (err instanceof GoogleApiError && err.status === 401) {
          handleUnauthorized()
          throw err
        }
        driveUploadError = err?.message || 'Google Drive PDF upload failed.'
      }
    }

    let classroomStatus = existingRecord?.classroomStatus === 'sent' ? 'sent' : 'pending'
    let classroomError = ''
    let classroomAnnouncementId = existingRecord?.classroomAnnouncementId || ''

    if (classroomStatus !== 'sent') {
      if (payload.pdfBlob && !driveFileId) {
        classroomStatus = 'failed'
        classroomError = `Cannot attach PDF to Classroom: ${driveUploadError}`
      } else {
        try {
          const announcement = await createClassroomAnnouncement(accessToken, {
            courseId: payload.courseId,
            courseName: payload.courseName,
            sessionNo: payload.sessionNo,
            sessionTopics: payload.sessionTopics,
            remarks: payload.remarks,
            driveFileId,
          })
          classroomStatus = 'sent'
          classroomAnnouncementId = announcement.id || ''
        } catch (err) {
          if (err instanceof GoogleApiError && err.status === 401) {
            handleUnauthorized()
            throw err
          }
          classroomStatus = 'failed'
          classroomError = err?.message || 'Classroom announcement failed.'
        }
      }
    }

    const emailParams = {
      fromEmail: tutorSession.email,
      toEmail: payload.email,
      courseName: payload.courseName,
      sessionNo: payload.sessionNo,
      sessionTopics: payload.sessionTopics,
      remarks: payload.remarks,
      pdfFileName: payload.pdfFileName,
      driveWebViewLink,
    }
    const gmailHref = buildGmailComposeHref(emailParams)
    const emailCopyText = [
      `To: ${payload.email}`,
      `Subject: Session #${payload.sessionNo} Update${payload.courseName ? ` - ${payload.courseName}` : ''}`,
      '',
      `Classroom: ${payload.courseName}`,
      `Session No: ${payload.sessionNo}`,
      '',
      'Session Topics:',
      payload.sessionTopics,
      ...(payload.remarks ? ['', 'Remarks:', payload.remarks] : []),
      ...(driveWebViewLink ? ['', `Session PDF (${payload.pdfFileName || 'PDF'}): ${driveWebViewLink}`] : []),
    ].join('\n')

    const emailStatus = classroomStatus === 'sent' ? 'sent' : existingRecord?.emailStatus || 'pending'

    const savedRecord = await saveClassroomUpdate({
      ...existingRecord,
      id: existingRecord?.id || payload.editingUpdateId || undefined,
      courseId: payload.courseId,
      courseName: payload.courseName,
      sessionNo: payload.sessionNo,
      sessionTopics: payload.sessionTopics,
      remarks: payload.remarks,
      email: payload.email,
      pdfFileName: payload.pdfFileName,
      pdfFileSize: payload.pdfFileSize,
      pdfMimeType: payload.pdfMimeType,
      pdfBlob: payload.pdfBlob,
      driveFileId,
      driveWebViewLink,
      classroomStatus,
      classroomError,
      classroomAnnouncementId,
      emailStatus,
      emailError: '',
      status: classroomStatus === 'sent' ? 'sent' : 'saved',
      submittedAt: new Date().toISOString(),
    })

    return { savedRecord, gmailHref, emailCopyText }
  }

  const handleSubmitUpdate = async (event) => {
    event.preventDefault()
    if (!selectedCourse) return

    if (!form.sessionNo.trim()) {
      setFormError('Please enter the Session No.')
      return
    }
    if (!form.sessionTopics.trim()) {
      setFormError('Please enter the Session Topics.')
      return
    }
    const emailValidation = parseRecipientEmails(form.email)
    if (!emailValidation.isValid) {
      setFormError(
        emailValidation.invalid.length > 0
          ? `Please enter a valid email address (invalid: ${emailValidation.invalid.join(', ')}).`
          : 'Please enter the recipient Email address.'
      )
      return
    }
    if (!accessToken) {
      setFormError('Please connect Google Classroom before submitting.')
      return
    }

    setIsSubmitting(true)
    setFormError('')
    setStatusNotice(null)
    setCopiedNotice(false)

    try {
      const { savedRecord: result, gmailHref, emailCopyText } =
        await executeDualDelivery({
          courseId: selectedCourse.id,
          courseName: selectedCourse.name,
          editingUpdateId: form.editingUpdateId,
          sessionNo: form.sessionNo.trim(),
          sessionTopics: form.sessionTopics.trim(),
          remarks: form.remarks.trim(),
          email: emailValidation.emails.join(', '),
          pdfFileName: form.pdfFileName,
          pdfFileSize: form.pdfFileSize,
          pdfMimeType: form.pdfMimeType,
          pdfBlob: form.pdfBlob,
        })

      if (result.classroomStatus === 'sent') {
        await deleteClassroomDraft(selectedCourse.id)
        setForm(createEmptyUpdateForm())
        if (fileInputRef.current) fileInputRef.current.value = ''
        setStatusNotice({
          type: 'sent',
          title: 'Announcement Posted — Ready to Send Email',
          message: `Session #${result.sessionNo} was posted to "${selectedCourse.name}".`,
          gmailHref,
          emailCopyText,
        })
        gmailOpenedAtRef.current = 0
        setGmailLaunchStarted(false)
        setGmailModal({
          courseName: selectedCourse.name,
          sessionNo: result.sessionNo,
          fromEmail: tutorSession.email,
          toEmail: result.email,
          gmailHref,
          emailCopyText,
        })
      } else {
        setStatusNotice({
          type: 'error',
          title: 'Classroom announcement failed',
          message: result.classroomError || 'Could not post to Google Classroom.',
        })
      }

      const [history] = await Promise.all([
        getClassroomUpdates(selectedCourse.id),
        refreshOverviewMetadata(),
      ])
      setCourseUpdates(history)
    } catch (err) {
      setFormError(err?.message || 'Failed to submit session update.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLoadUpdateIntoForm = async (record) => {
    if (!selectedCourse) return
    const nextForm = {
      editingUpdateId: record.status === 'sent' ? null : record.id,
      sessionNo: record.sessionNo || '',
      sessionTopics: record.sessionTopics || '',
      remarks: record.remarks || '',
      email: record.email || '',
      pdfFileName: record.pdfFileName || '',
      pdfFileSize: record.pdfFileSize || 0,
      pdfMimeType: record.pdfMimeType || '',
      pdfBlob: record.pdfBlob || null,
    }
    setForm(nextForm)
    await saveClassroomDraft({
      courseId: selectedCourse.id,
      courseName: selectedCourse.name,
      ...nextForm,
    })
    setFormError('')
    setStatusNotice({
      type: 'saved',
      title: 'Loaded into form',
      message: `Session #${record.sessionNo || '—'} details loaded into the form.`,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRetryRecord = async (record) => {
    if (!selectedCourse || !accessToken) return
    const emailValidation = parseRecipientEmails(record.email)
    if (!record.sessionNo || !record.sessionTopics || !emailValidation.isValid) {
      await handleLoadUpdateIntoForm(record)
      setFormError('Please complete Session No, Session Topics, and valid Email before sending.')
      return
    }

    setRetryingId(record.id)
    setFormError('')
    setCopiedNotice(false)
    try {
      const { savedRecord: updated, gmailHref, emailCopyText } =
        await executeDualDelivery(
          {
            courseId: selectedCourse.id,
            courseName: selectedCourse.name,
            editingUpdateId: record.id,
            sessionNo: record.sessionNo,
            sessionTopics: record.sessionTopics,
            remarks: record.remarks,
            email: emailValidation.emails.join(', '),
            pdfFileName: record.pdfFileName,
            pdfFileSize: record.pdfFileSize,
            pdfMimeType: record.pdfMimeType,
            pdfBlob: record.pdfBlob,
          },
          record
        )
      const [history] = await Promise.all([
        getClassroomUpdates(selectedCourse.id),
        refreshOverviewMetadata(),
      ])
      setCourseUpdates(history)
      if (updated.classroomStatus === 'sent') {
        if (form.editingUpdateId === updated.id) {
          await deleteClassroomDraft(selectedCourse.id)
          setForm(createEmptyUpdateForm())
        }
        setStatusNotice({
          type: 'sent',
          title: 'Announcement Posted — Ready to Send Email',
          message: `Session #${updated.sessionNo} was posted to Google Classroom.`,
          gmailHref,
          emailCopyText,
        })
        gmailOpenedAtRef.current = 0
        setGmailLaunchStarted(false)
        setGmailModal({
          courseName: selectedCourse.name,
          sessionNo: updated.sessionNo,
          fromEmail: tutorSession.email,
          toEmail: updated.email,
          gmailHref,
          emailCopyText,
        })
      }
    } catch (err) {
      setFormError(err?.message || 'Retry failed.')
    } finally {
      setRetryingId('')
    }
  }

  const handleDeleteRecord = async (recordId) => {
    if (!selectedCourse) return
    await deleteClassroomUpdate(recordId)
    if (form.editingUpdateId === recordId) {
      await deleteClassroomDraft(selectedCourse.id)
      setForm((prev) => ({ ...prev, editingUpdateId: null }))
    }
    const [history] = await Promise.all([
      getClassroomUpdates(selectedCourse.id),
      refreshOverviewMetadata(),
    ])
    setCourseUpdates(history)
  }

  const filteredClassrooms = classrooms.filter((course) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.trim().toLowerCase()
    return (
      course.name?.toLowerCase().includes(q) ||
      course.section?.toLowerCase().includes(q) ||
      course.room?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="classroom-admin-shell">
      {/* Connection bar */}
      <section className="content-card classroom-connect-card">
        <div className="classroom-connect-row">
          <div className="classroom-connect-copy">
            <div className="classroom-connect-heading">
              <span
                className={`classroom-status-dot${accessToken ? ' connected' : ''}`}
                aria-hidden="true"
              />
              <h3 className="h3 tutor-section-title" style={{ marginBottom: 0 }}>
                {accessToken ? 'Google Classroom Connected' : 'Connect Google Classroom'}
              </h3>
            </div>
            <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
              {accessToken
                ? `Showing active Google Classrooms for ${tutorSession.email}. Announcements and PDFs post automatically to Classroom, then open your email app pre-filled.`
                : 'Grant access to your Google Classrooms and Google Drive (for PDF uploads). Announcements post automatically and open your email app with the details.'}
            </p>
          </div>

          <div className="classroom-connect-actions">
            {accessToken ? (
              <>
                <button
                  type="button"
                  className="tutor-secondary-btn"
                  onClick={() => loadClassrooms(accessToken)}
                  disabled={isLoadingClassrooms}
                >
                  <ion-icon name="refresh-outline" aria-hidden="true"></ion-icon>
                  <span>{isLoadingClassrooms ? 'Refreshing...' : 'Refresh'}</span>
                </button>
                <button
                  type="button"
                  className="tutor-logout-btn"
                  onClick={handleDisconnectClassroom}
                >
                  <ion-icon name="unlink-outline" aria-hidden="true"></ion-icon>
                  <span>Disconnect</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="hero-cta-btn primary"
                onClick={handleConnectGoogleClassroom}
                disabled={isConnecting}
              >
                <ion-icon name="logo-google" aria-hidden="true"></ion-icon>
                <span>
                  {isConnecting ? 'Connecting...' : 'Connect with Google Classroom'}
                </span>
              </button>
            )}
          </div>
        </div>

        {connectionError && (
          <p className="notes-error" role="alert" style={{ marginTop: 12, marginBottom: 0 }}>
            {connectionError}
          </p>
        )}
      </section>

      {/* Classroom List OR Selected Classroom Session Updates Workspace */}
      {!accessToken && !selectedCourse ? null : !selectedCourse ? (
        <section className="classroom-list-section">
          <div className="classroom-list-header">
            <div>
              <h3 className="h3 tutor-section-title">Your Google Classrooms</h3>
              <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                Select a classroom and click <strong>Session Updates</strong> to record, save, and
                publish updates.
              </p>
            </div>

            {classrooms.length > 3 && (
              <div className="classroom-search-wrap">
                <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
                <input
                  type="search"
                  className="tutor-input classroom-search-input"
                  placeholder="Search classrooms..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}
          </div>

          {classroomError && (
            <p className="notes-error" role="alert">
              {classroomError}
            </p>
          )}

          {isLoadingClassrooms ? (
            <section className="content-card classroom-empty-card">
              <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                Loading your Google Classrooms...
              </p>
            </section>
          ) : classroomError ? null : filteredClassrooms.length === 0 ? (
            <section className="content-card classroom-empty-card">
              <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                {classrooms.length === 0
                  ? 'No active Google Classrooms were found for this account.'
                  : 'No classrooms match your search.'}
              </p>
            </section>
          ) : (
            <div className="classroom-grid">
              {filteredClassrooms.map((course) => {
                const hasDraft = Boolean(draftsByCourse[course.id])
                const savedCount = updateCountsByCourse[course.id] || 0

                return (
                  <div key={course.id} className="content-card classroom-card">
                    <div className="classroom-card-top">
                      <div className="classroom-card-icon" aria-hidden="true">
                        <ion-icon name="school-outline"></ion-icon>
                      </div>
                      <div className="classroom-card-badges">
                        {hasDraft && (
                          <span className="classroom-badge draft">Saved draft</span>
                        )}
                        {savedCount > 0 && (
                          <span className="classroom-badge count">
                            {savedCount} {savedCount === 1 ? 'update' : 'updates'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="classroom-card-body">
                      <h4 className="h4 classroom-card-title" title={course.name}>
                        {course.name}
                      </h4>
                      {(course.section || course.room) && (
                        <p
                          className="classroom-card-meta"
                          title={[course.section, course.room].filter(Boolean).join(' • ')}
                        >
                          {[course.section, course.room].filter(Boolean).join(' • ')}
                        </p>
                      )}
                    </div>

                    <div className="classroom-card-footer">
                      <button
                        type="button"
                        className="hero-cta-btn primary classroom-updates-btn"
                        onClick={() => openCourseUpdates(course)}
                      >
                        <ion-icon name="create-outline" aria-hidden="true"></ion-icon>
                        <span>Session Updates</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="classroom-workspace">
          <div className="classroom-workspace-header">
            <button
              type="button"
              className="tutor-secondary-btn"
              onClick={handleBackToClassrooms}
            >
              <ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon>
              <span>All Classrooms</span>
            </button>

            <div className="classroom-workspace-title-wrap">
              <span className="tutor-eyebrow">SESSION UPDATES</span>
              <h3 className="h3 tutor-section-title" style={{ marginBottom: 0 }}>
                {selectedCourse.name}
              </h3>
              {selectedCourse.section && (
                <span className="tutor-field-hint">{selectedCourse.section}</span>
              )}
            </div>
          </div>

          {statusNotice && (
            <div
              className={`classroom-notice-banner ${statusNotice.type}`}
              role="status"
              aria-live="polite"
            >
              <ion-icon
                name={
                  statusNotice.type === 'sent'
                    ? 'checkmark-circle-outline'
                    : statusNotice.type === 'saved'
                      ? 'bookmark-outline'
                      : 'alert-circle-outline'
                }
                aria-hidden="true"
              ></ion-icon>
              <div style={{ width: '100%' }}>
                <div>
                  <strong>{statusNotice.title}:</strong> {statusNotice.message}
                </div>
                {(statusNotice.gmailHref || statusNotice.emailCopyText) && (
                  <div className="classroom-notice-actions">
                    {statusNotice.gmailHref && (
                      <a
                        href={statusNotice.gmailHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tutor-secondary-btn small accent"
                      >
                        <ion-icon name="logo-google" aria-hidden="true"></ion-icon>
                        <span>Send in Gmail ({tutorSession.email})</span>
                      </a>
                    )}
                    {statusNotice.emailCopyText && (
                      <button
                        type="button"
                        className="tutor-secondary-btn small"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(statusNotice.emailCopyText)
                            setCopiedNotice(true)
                          } catch {
                            setCopiedNotice(false)
                          }
                        }}
                      >
                        <ion-icon name="copy-outline" aria-hidden="true"></ion-icon>
                        <span>{copiedNotice ? 'Copied!' : 'Copy Email Text'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {isLoadingCourseDetails ? (
            <section className="content-card classroom-empty-card">
              <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                Loading saved session updates for {selectedCourse.name}...
              </p>
            </section>
          ) : (
            <>
              <form
                className="content-card tutor-form-card classroom-update-form"
                onSubmit={handleSubmitUpdate}
                noValidate
              >
                <div className="classroom-form-header">
                  <div>
                    <h4 className="h4 tutor-section-title">Session Update Form</h4>
                    <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                      Save your message to revisit anytime, or submit to publish on Google
                      Classroom and email the recipient.
                    </p>
                  </div>
                  {(form.sessionNo ||
                    form.sessionTopics ||
                    form.remarks ||
                    form.email ||
                    form.pdfFileName) && (
                    <button
                      type="button"
                      className="tutor-text-btn"
                      onClick={handleClearForm}
                    >
                      Clear form
                    </button>
                  )}
                </div>

                <div className="tutor-form-grid">
                  <div className="tutor-field">
                    <label htmlFor="classroom-session-no" className="tutor-field-label">
                      Session No
                    </label>
                    <input
                      id="classroom-session-no"
                      type="text"
                      className="tutor-input"
                      placeholder="e.g. 12"
                      value={form.sessionNo}
                      onChange={(e) => updateFormField('sessionNo', e.target.value)}
                      required
                    />
                  </div>

                  <div className="tutor-field">
                    <label htmlFor="classroom-recipient-email" className="tutor-field-label">
                      To Email
                    </label>
                    <input
                      id="classroom-recipient-email"
                      type="text"
                      className="tutor-input"
                      placeholder="parent@example.com (comma-separated for multiple)"
                      value={form.email}
                      onChange={(e) => updateFormField('email', e.target.value)}
                      required
                    />
                    <span className="tutor-field-hint">
                      From (Admin): {tutorSession.email}
                    </span>
                  </div>
                </div>

                <div className="tutor-field" style={{ marginTop: 16 }}>
                  <label htmlFor="classroom-session-topics" className="tutor-field-label">
                    Session Topics
                  </label>
                  <textarea
                    id="classroom-session-topics"
                    rows="3"
                    className="tutor-input tutor-textarea"
                    placeholder="Topics covered in this session (e.g. Quadratic equations, factoring practice)..."
                    value={form.sessionTopics}
                    onChange={(e) => updateFormField('sessionTopics', e.target.value)}
                    required
                  />
                </div>

                <div className="tutor-field" style={{ marginTop: 16 }}>
                  <label htmlFor="classroom-pdf-upload" className="tutor-field-label">
                    PDF Upload <span className="tutor-optional-tag">(attached to announcement &amp; linked in email)</span>
                  </label>
                  <div className="classroom-pdf-box">
                    <input
                      ref={fileInputRef}
                      id="classroom-pdf-upload"
                      type="file"
                      accept="application/pdf,.pdf"
                      className="classroom-file-input"
                      onChange={handlePdfSelect}
                    />
                    {form.pdfFileName ? (
                      <div className="classroom-pdf-selected">
                        <div className="classroom-pdf-meta">
                          <ion-icon name="document-attach-outline" aria-hidden="true"></ion-icon>
                          <div>
                            <strong>{form.pdfFileName}</strong>
                            {form.pdfFileSize > 0 && (
                              <small>{formatFileSize(form.pdfFileSize)}</small>
                            )}
                          </div>
                        </div>
                        <div className="classroom-pdf-actions">
                          {form.pdfBlob && (
                            <button
                              type="button"
                              className="tutor-secondary-btn small"
                              onClick={() => openBlobInNewTab(form.pdfBlob)}
                            >
                              <ion-icon name="open-outline" aria-hidden="true"></ion-icon>
                              <span>Preview</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="tutor-secondary-btn small"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <span>Replace</span>
                          </button>
                          <button
                            type="button"
                            className="tutor-logout-btn"
                            onClick={handleRemovePdf}
                          >
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="classroom-pdf-dropbtn"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <ion-icon name="cloud-upload-outline" aria-hidden="true"></ion-icon>
                        <span>Choose PDF file to upload</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="tutor-field" style={{ marginTop: 16 }}>
                  <label htmlFor="classroom-remarks" className="tutor-field-label">
                    Remarks <span className="tutor-optional-tag">(optional)</span>
                  </label>
                  <textarea
                    id="classroom-remarks"
                    rows="3"
                    className="tutor-input tutor-textarea"
                    placeholder="Add progress remarks, homework notes, or next session focus..."
                    value={form.remarks}
                    onChange={(e) => updateFormField('remarks', e.target.value)}
                  />
                </div>

                {formError && (
                  <p className="notes-error" role="alert" style={{ marginTop: 14, marginBottom: 0 }}>
                    {formError}
                  </p>
                )}

                <div className="classroom-form-actions">
                  <button
                    type="button"
                    className="tutor-secondary-btn"
                    onClick={handleSaveMessage}
                    disabled={isSaving || isSubmitting}
                  >
                    <ion-icon name="bookmark-outline" aria-hidden="true"></ion-icon>
                    <span>{isSaving ? 'Saving...' : 'Save Message'}</span>
                  </button>

                  <button
                    type="submit"
                    className="hero-cta-btn primary"
                    disabled={isSubmitting || isSaving}
                  >
                    <ion-icon name="send-outline" aria-hidden="true"></ion-icon>
                    <span>
                      {isSubmitting
                        ? 'Posting Announcement...'
                        : 'Submit & Open Email'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Saved & Sent History for this Classroom */}
              <div className="classroom-history-section">
                <h4 className="h4 tutor-section-title">
                  Saved &amp; Sent Session Updates ({courseUpdates.length})
                </h4>
                {courseUpdates.length === 0 ? (
                  <section className="content-card classroom-empty-card">
                    <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
                      No saved or sent session updates for {selectedCourse.name} yet.
                    </p>
                  </section>
                ) : (
                  <div className="classroom-history-list">
                    {courseUpdates.map((item) => (
                      <div key={item.id} className="content-card classroom-history-card">
                        <div className="classroom-history-top">
                          <div className="classroom-history-heading">
                            <span className="classroom-session-pill">
                              Session #{item.sessionNo || '—'}
                            </span>
                            <span className="tutor-field-hint">
                              {item.submittedAt
                                ? `Submitted ${formatDateTime(item.submittedAt)}`
                                : `Saved ${formatDateTime(item.updatedAt || item.savedAt)}`}
                            </span>
                          </div>

                          <div className="classroom-history-statuses">
                            <span
                              className={`classroom-badge ${
                                item.classroomStatus === 'sent'
                                  ? 'success'
                                  : item.classroomStatus === 'failed'
                                    ? 'danger'
                                    : 'draft'
                              }`}
                            >
                              Classroom: {item.classroomStatus === 'sent' ? 'Sent' : item.classroomStatus === 'failed' ? 'Failed' : 'Saved'}
                            </span>
                            <span
                              className={`classroom-badge ${
                                item.emailStatus === 'sent'
                                  ? 'success'
                                  : item.emailStatus === 'failed'
                                    ? 'danger'
                                    : 'draft'
                              }`}
                            >
                              Email: {item.emailStatus === 'sent' ? 'Prepared' : item.emailStatus === 'failed' ? 'Failed' : 'Saved'}
                            </span>
                          </div>
                        </div>

                        <div className="classroom-history-grid">
                          <div>
                            <span className="classroom-detail-label">Session Topics</span>
                            <p className="classroom-detail-text">
                              {item.sessionTopics || '—'}
                            </p>
                          </div>

                          <div>
                            <span className="classroom-detail-label">To Email</span>
                            <p className="classroom-detail-text">{item.email || '—'}</p>
                            <span className="tutor-field-hint">
                              From: {tutorSession.email}
                            </span>
                          </div>

                          {item.remarks && (
                            <div className="classroom-detail-full">
                              <span className="classroom-detail-label">Remarks</span>
                              <p className="classroom-detail-text">{item.remarks}</p>
                            </div>
                          )}

                          {item.pdfFileName && (
                            <div className="classroom-detail-full">
                              <span className="classroom-detail-label">PDF Attachment</span>
                              <div className="classroom-history-pdf">
                                <span>
                                  {item.pdfFileName}
                                  {item.pdfFileSize ? ` (${formatFileSize(item.pdfFileSize)})` : ''}
                                </span>
                                {item.pdfBlob && (
                                  <button
                                    type="button"
                                    className="tutor-text-btn"
                                    onClick={() => openBlobInNewTab(item.pdfBlob)}
                                  >
                                    Open PDF
                                  </button>
                                )}
                                {item.driveWebViewLink && (
                                  <a
                                    href={item.driveWebViewLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="tutor-text-btn"
                                  >
                                    View in Drive
                                  </a>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {(item.classroomError || item.emailError) && (
                          <p className="notes-error" style={{ marginTop: 10, marginBottom: 0 }}>
                            {[item.classroomError, item.emailError].filter(Boolean).join(' • ')}
                          </p>
                        )}

                        <div className="classroom-history-actions">
                          <button
                            type="button"
                            className="tutor-secondary-btn small"
                            onClick={() => handleLoadUpdateIntoForm(item)}
                          >
                            <ion-icon name="create-outline" aria-hidden="true"></ion-icon>
                            <span>Load into Form</span>
                          </button>

                          {item.email && (
                            <a
                              href={buildGmailComposeHref({
                                fromEmail: tutorSession.email,
                                toEmail: item.email,
                                courseName: item.courseName || selectedCourse.name,
                                sessionNo: item.sessionNo,
                                sessionTopics: item.sessionTopics,
                                remarks: item.remarks,
                                pdfFileName: item.pdfFileName,
                                driveWebViewLink: item.driveWebViewLink,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tutor-secondary-btn small"
                            >
                              <ion-icon name="logo-google" aria-hidden="true"></ion-icon>
                              <span>Send in Gmail</span>
                            </a>
                          )}

                          {item.status !== 'sent' && (
                            <button
                              type="button"
                              className="tutor-secondary-btn small accent"
                              onClick={() => handleRetryRecord(item)}
                              disabled={retryingId === item.id || !accessToken}
                            >
                              <ion-icon name="send-outline" aria-hidden="true"></ion-icon>
                              <span>
                                {retryingId === item.id
                                  ? 'Posting...'
                                  : 'Submit & Open Email'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            className="tutor-logout-btn"
                            onClick={() => handleDeleteRecord(item.id)}
                          >
                            <ion-icon name="trash-outline" aria-hidden="true"></ion-icon>
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {gmailModal && (
        <div
          className="classroom-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="classroom-gmail-modal-title"
          onClick={() => {
            gmailOpenedAtRef.current = 0
            setGmailLaunchStarted(false)
            setGmailModal(null)
          }}
        >
          <div
            className="content-card classroom-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="classroom-modal-header">
              <div className="classroom-modal-icon" aria-hidden="true">
                <ion-icon name="checkmark-circle-outline"></ion-icon>
              </div>
              <button
                type="button"
                className="tutor-logout-btn"
                aria-label="Close popup"
                onClick={() => {
                  gmailOpenedAtRef.current = 0
                  setGmailLaunchStarted(false)
                  setGmailModal(null)
                }}
              >
                <ion-icon name="close-outline" aria-hidden="true"></ion-icon>
              </button>
            </div>

            <h3 id="classroom-gmail-modal-title" className="h3 tutor-section-title">
              Announcement Posted!
            </h3>
            <p className="tutor-section-desc" style={{ marginBottom: 0 }}>
              Session #{gmailModal.sessionNo} has been posted to{' '}
              <strong>{gmailModal.courseName}</strong>. Send the update email via Gmail below:
            </p>

            <div className="classroom-modal-meta">
              <div>
                <span className="classroom-detail-label">From</span>
                <p className="classroom-detail-text">{gmailModal.fromEmail}</p>
              </div>
              <div>
                <span className="classroom-detail-label">To</span>
                <p className="classroom-detail-text">{gmailModal.toEmail}</p>
              </div>
            </div>

            {gmailLaunchStarted && (
              <p className="tutor-field-hint" style={{ margin: 0 }}>
                Gmail opened in a new tab. After sending, return to this tab and this popup will
                close automatically.
              </p>
            )}

            <div className="classroom-modal-actions">
              <a
                href={gmailModal.gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-cta-btn primary classroom-modal-send-btn"
                onClick={() => {
                  gmailOpenedAtRef.current = Date.now()
                  setGmailLaunchStarted(true)
                }}
              >
                <ion-icon name="logo-google" aria-hidden="true"></ion-icon>
                <span>Send in Gmail ({gmailModal.fromEmail})</span>
              </a>

              <div className="classroom-modal-secondary-row">
                <button
                  type="button"
                  className="tutor-secondary-btn small"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(gmailModal.emailCopyText)
                      setCopiedNotice(true)
                    } catch {
                      setCopiedNotice(false)
                    }
                  }}
                >
                  <ion-icon name="copy-outline" aria-hidden="true"></ion-icon>
                  <span>{copiedNotice ? 'Copied!' : 'Copy Email Text'}</span>
                </button>

                <button
                  type="button"
                  className="tutor-logout-btn"
                  onClick={() => {
                    gmailOpenedAtRef.current = 0
                    setGmailLaunchStarted(false)
                    setGmailModal(null)
                  }}
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ClassroomUpdatesPanel
