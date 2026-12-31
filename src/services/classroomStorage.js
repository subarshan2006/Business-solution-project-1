// IndexedDB persistence for Google Classroom session update drafts and saved/sent history.
// Stores PDF File/Blob data alongside session metadata so reopening a classroom restores everything.

const DB_NAME = 'nxtstep_classroom_updates_db'
const DB_VERSION = 1
const DRAFTS_STORE = 'drafts'
const UPDATES_STORE = 'updates'
const FALLBACK_KEY = 'nxtstep_classroom_updates_fallback_v1'

let dbPromise = null

function openDb() {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB unavailable'))
  }
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
        db.createObjectStore(DRAFTS_STORE, { keyPath: 'courseId' })
      }
      if (!db.objectStoreNames.contains(UPDATES_STORE)) {
        const updatesStore = db.createObjectStore(UPDATES_STORE, { keyPath: 'id' })
        updatesStore.createIndex('by_courseId', 'courseId', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      dbPromise = null
      reject(request.error || new Error('Failed to open IndexedDB'))
    }
  })

  return dbPromise
}

function readFallbackStore() {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY)
    return raw ? JSON.parse(raw) : { drafts: {}, updates: [] }
  } catch {
    return { drafts: {}, updates: [] }
  }
}

function writeFallbackStore(data) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

function runTx(storeName, mode, callback) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode)
        const store = tx.objectStore(storeName)
        const request = callback(store)

        if (request) {
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        } else {
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error)
        }
      })
  )
}

/**
 * Retrieve the active saved draft for a given classroom ID.
 */
export async function getClassroomDraft(courseId) {
  if (!courseId) return null
  try {
    return (await runTx(DRAFTS_STORE, 'readonly', (store) => store.get(courseId))) || null
  } catch {
    const fallback = readFallbackStore()
    return fallback.drafts[courseId] || null
  }
}

/**
 * Retrieve all saved drafts keyed by courseId (for showing badges on the classroom list).
 */
export async function getAllClassroomDrafts() {
  try {
    const list = await runTx(DRAFTS_STORE, 'readonly', (store) => store.getAll())
    const map = {}
    for (const item of list || []) {
      map[item.courseId] = item
    }
    return map
  } catch {
    return readFallbackStore().drafts || {}
  }
}

/**
 * Save or update the active draft for a classroom (including optional PDF Blob).
 */
export async function saveClassroomDraft(draft) {
  const record = {
    courseId: draft.courseId,
    courseName: draft.courseName || '',
    editingUpdateId: draft.editingUpdateId || null,
    sessionNo: draft.sessionNo || '',
    sessionTopics: draft.sessionTopics || '',
    remarks: draft.remarks || '',
    email: draft.email || '',
    pdfFileName: draft.pdfFileName || '',
    pdfFileSize: draft.pdfFileSize || 0,
    pdfMimeType: draft.pdfMimeType || '',
    pdfBlob: draft.pdfBlob || null,
    updatedAt: new Date().toISOString(),
  }

  try {
    await runTx(DRAFTS_STORE, 'readwrite', (store) => store.put(record))
    return record
  } catch {
    const fallback = readFallbackStore()
    const { pdfBlob: _omitBlob, ...metadataOnly } = record
    fallback.drafts[record.courseId] = metadataOnly
    writeFallbackStore(fallback)
    return record
  }
}

/**
 * Clear the active draft for a classroom.
 */
export async function deleteClassroomDraft(courseId) {
  if (!courseId) return
  try {
    await runTx(DRAFTS_STORE, 'readwrite', (store) => store.delete(courseId))
  } catch {
    const fallback = readFallbackStore()
    delete fallback.drafts[courseId]
    writeFallbackStore(fallback)
  }
}

/**
 * List all saved and submitted session updates for a classroom (newest first).
 */
export async function getClassroomUpdates(courseId) {
  if (!courseId) return []
  try {
    const list = await runTx(UPDATES_STORE, 'readonly', (store) => {
      const index = store.index('by_courseId')
      return index.getAll(courseId)
    })
    return (list || []).sort(
      (a, b) => new Date(b.updatedAt || b.savedAt || 0) - new Date(a.updatedAt || a.savedAt || 0)
    )
  } catch {
    const fallback = readFallbackStore()
    return (fallback.updates || [])
      .filter((item) => item.courseId === courseId)
      .sort(
        (a, b) => new Date(b.updatedAt || b.savedAt || 0) - new Date(a.updatedAt || a.savedAt || 0)
      )
  }
}

/**
 * Get update counts per courseId for the classroom overview cards.
 */
export async function getAllClassroomUpdateCounts() {
  try {
    const list = await runTx(UPDATES_STORE, 'readonly', (store) => store.getAll())
    const counts = {}
    for (const item of list || []) {
      counts[item.courseId] = (counts[item.courseId] || 0) + 1
    }
    return counts
  } catch {
    const fallback = readFallbackStore()
    const counts = {}
    for (const item of fallback.updates || []) {
      counts[item.courseId] = (counts[item.courseId] || 0) + 1
    }
    return counts
  }
}

/**
 * Save or update a session update record (either as a saved message or after submission).
 */
export async function saveClassroomUpdate(update) {
  const now = new Date().toISOString()
  const record = {
    id: update.id || `${update.courseId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    courseId: update.courseId,
    courseName: update.courseName || '',
    sessionNo: update.sessionNo || '',
    sessionTopics: update.sessionTopics || '',
    remarks: update.remarks || '',
    email: update.email || '',
    pdfFileName: update.pdfFileName || '',
    pdfFileSize: update.pdfFileSize || 0,
    pdfMimeType: update.pdfMimeType || '',
    pdfBlob: update.pdfBlob || null,
    driveFileId: update.driveFileId || '',
    driveWebViewLink: update.driveWebViewLink || '',
    classroomStatus: update.classroomStatus || 'pending', // 'pending' | 'sent' | 'failed'
    classroomError: update.classroomError || '',
    classroomAnnouncementId: update.classroomAnnouncementId || '',
    emailStatus: update.emailStatus || 'pending', // 'pending' | 'sent' | 'failed'
    emailError: update.emailError || '',
    status: update.status || 'saved', // 'saved' | 'sent' | 'partial'
    savedAt: update.savedAt || now,
    submittedAt: update.submittedAt || null,
    updatedAt: now,
  }

  try {
    await runTx(UPDATES_STORE, 'readwrite', (store) => store.put(record))
    return record
  } catch {
    const fallback = readFallbackStore()
    const { pdfBlob: _omitBlob, ...metadataOnly } = record
    const existingIdx = fallback.updates.findIndex((u) => u.id === record.id)
    if (existingIdx >= 0) {
      fallback.updates[existingIdx] = metadataOnly
    } else {
      fallback.updates.unshift(metadataOnly)
    }
    writeFallbackStore(fallback)
    return record
  }
}

/**
 * Delete a saved or submitted session update record by ID.
 */
export async function deleteClassroomUpdate(id) {
  if (!id) return
  try {
    await runTx(UPDATES_STORE, 'readwrite', (store) => store.delete(id))
  } catch {
    const fallback = readFallbackStore()
    fallback.updates = (fallback.updates || []).filter((u) => u.id !== id)
    writeFallbackStore(fallback)
  }
}
