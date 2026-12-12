// Officer service: workflow rules, local audit log, alerts and overview.
// ---------------------------------------------------------------------------
// PROTOTYPE ONLY
// - Officer actions are simulated. No government system is updated.
// - All records are fictional. Deadlines are illustrative demo values.
// - The audit log is a local record in this browser, not an official audit log.
//
// Deadline logic is NOT repeated here. Overdue / on-track / completed always
// comes from evaluateApplication() in accountabilityEngine.js.
// ---------------------------------------------------------------------------

import {
  evaluateApplication,
  getNextAction,
  getAccountabilitySummary,
  ACCOUNTABILITY_STATUS,
} from './accountabilityEngine.js'

const DAY_MS = 24 * 60 * 60 * 1000

/** Fictional officer shown in the demo. */
export const OFFICER = Object.freeze({
  name: 'Officer Demo',
  office: 'Cuttack Sadar Tahasil',
  role: 'Officer Demo — Cuttack Sadar Tahasil',
})

export const STORAGE_KEY = 'loksetu.officer.audit.v1'

/** Illustrative threshold for "pending for an unusually long period". */
export const LONG_PENDING_DAYS = 25

/** Workflow stages, in order. Status can only move forward. */
export const WORKFLOW_STATUSES = [
  'Submitted',
  'Documents Verified',
  'Under Review',
  'Issued',
]

/**
 * The only allowed moves. Each status has at most one next step, and there is
 * no move out of "Issued", so a status can never go backwards.
 */
export const WORKFLOW_TRANSITIONS = [
  {
    from: 'Submitted',
    to: 'Documents Verified',
    action: 'Marked documents as verified',
    buttonLabel: 'Mark documents as verified',
    summary: 'Record that the submitted documents have been checked.',
  },
  {
    from: 'Documents Verified',
    to: 'Under Review',
    action: 'Moved application to Under Review',
    buttonLabel: 'Move to Under Review',
    summary: 'Start the officer review of this application.',
  },
  {
    from: 'Under Review',
    to: 'Issued',
    action: 'Marked application as Issued',
    buttonLabel: 'Mark as Issued',
    summary: 'Record that the certificate has been issued.',
  },
]

/** Actions that make sense for the current status (empty for "Issued"). */
export function getAvailableTransitions(status) {
  return WORKFLOW_TRANSITIONS.filter((t) => t.from === status)
}

/* ------------------------------ Helpers ---------------------------------- */

// Date at local midnight, or null if the value is missing or invalid.
function toMidnight(value) {
  let date = null
  if (value instanceof Date) date = new Date(value.getTime())
  else if (typeof value === 'string' || typeof value === 'number') date = new Date(value)
  if (!date || Number.isNaN(date.getTime())) return null
  date.setHours(0, 0, 0, 0)
  return date
}

// Whole days from `value` until today (null if the date is unusable).
function daysSince(value) {
  const date = toMidnight(value)
  const today = toMidnight(new Date())
  if (!date || !today) return null
  return Math.round((today.getTime() - date.getTime()) / DAY_MS)
}

export function formatTimestamp(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const isText = (value) => typeof value === 'string' && value.trim() !== ''

/* ------------------------- Fictional applicants -------------------------- */

// The sample data has no applicant names, so these made-up names are used.
const DEMO_APPLICANTS = {
  'ODI-INC-2026-004821': 'Rabindra Nayak',
  'ODI-CST-2026-001377': 'Mamata Sahoo',
  'ODI-RES-2026-003092': 'Pratap Jena',
  'ODI-INC-2026-005140': 'Lipika Panda',
  'ODI-BCC-2026-000918': 'Santosh Rout',
  'ODI-RCN-2026-002265': 'Gitanjali Das',
}

export function getDemoApplicant(application) {
  // If your sample data ever gains a real field, it wins over the demo map.
  if (isText(application?.applicantName)) return application.applicantName
  const id = String(application?.id ?? '')
  return DEMO_APPLICANTS[id] || `Demo Applicant ${id.split('-').pop() || '000'}`
}

/* --------------------- Audit log (append-only, local) -------------------- */

/** { [applicationId]: original sample status } */
export function getBaseStatuses(applications) {
  const map = {}
  applications.forEach((app) => {
    map[app.id] = app.status
  })
  return map
}

/**
 * Replays the audit log over the original statuses.
 * Because the log is the only stored state, status and audit can never disagree.
 */
export function deriveStatuses(baseStatusById, entries) {
  const current = { ...baseStatusById }
  entries.forEach((entry) => {
    current[entry.applicationId] = entry.newStatus
  })
  return current
}

function hasValidShape(entry) {
  return (
    entry &&
    typeof entry === 'object' &&
    isText(entry.id) &&
    isText(entry.applicationId) &&
    isText(entry.previousStatus) &&
    isText(entry.newStatus) &&
    isText(entry.action) &&
    isText(entry.officerRole) &&
    isText(entry.timestamp) &&
    !Number.isNaN(Date.parse(entry.timestamp))
  )
}

/**
 * Loads the saved audit log safely.
 * Anything corrupted, unknown, backwards or out of sequence is skipped, so bad
 * data can never break the page or move a status backwards.
 */
export function loadAuditLog(baseStatusById) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    const list = Array.isArray(parsed?.entries) ? parsed.entries : []

    const current = { ...baseStatusById }
    const valid = []

    for (const entry of list) {
      if (!hasValidShape(entry)) continue
      if (!Object.prototype.hasOwnProperty.call(current, entry.applicationId)) continue

      const allowed = WORKFLOW_TRANSITIONS.find(
        (t) => t.from === entry.previousStatus && t.to === entry.newStatus,
      )
      if (!allowed) continue
      if (current[entry.applicationId] !== entry.previousStatus) continue

      current[entry.applicationId] = entry.newStatus
      valid.push({
        id: entry.id,
        applicationId: entry.applicationId,
        previousStatus: entry.previousStatus,
        newStatus: entry.newStatus,
        action: entry.action,
        timestamp: entry.timestamp,
        officerRole: entry.officerRole,
        note: typeof entry.note === 'string' ? entry.note.slice(0, 200) : '',
      })
    }
    return valid
  } catch {
    return []
  }
}

/** Saves the whole log. Returns true if it worked. */
export function saveAuditLog(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, entries }))
    return true
  } catch {
    return false
  }
}

/** Demo reset only. Returns true if the stored log was removed. */
export function clearAuditLog() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

/** Builds one new audit record. The caller appends it; nothing is edited. */
export function createAuditEntry({ applicationId, transition, note, existingEntries }) {
  const highest = existingEntries.reduce((max, entry) => {
    const n = parseInt(String(entry.id).split('-').pop(), 10)
    return Number.isNaN(n) ? max : Math.max(max, n)
  }, 0)

  return {
    id: `AUD-${String(highest + 1).padStart(4, '0')}`,
    applicationId,
    previousStatus: transition.from,
    newStatus: transition.to,
    action: transition.action,
    timestamp: new Date().toISOString(),
    officerRole: OFFICER.role,
    note: (note || '').trim().slice(0, 200),
  }
}

/* ------------------------ Officer view of the data ----------------------- */

// Neutral wording only. No accusations, scores or rankings.
function getAlerts(app, evaluation, ageDays) {
  if (evaluation.status === ACCOUNTABILITY_STATUS.COMPLETED) return []
  const alerts = []

  if (evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE) {
    alerts.push({
      key: 'overdue',
      title: 'Past illustrative expected date',
      text: `${evaluation.daysOverdue} ${
        evaluation.daysOverdue === 1 ? 'day' : 'days'
      } past the illustrative expected date. Review the application and record the reason for any additional delay.`,
    })
  }

  if (app.status === 'Submitted') {
    alerts.push({
      key: 'verification',
      title: 'Awaiting document verification',
      text: 'Documents have not been verified yet. Check the submitted documents and record the outcome.',
    })
  }

  if (ageDays !== null && ageDays >= LONG_PENDING_DAYS) {
    alerts.push({
      key: 'long_pending',
      title: 'Pending for a long period',
      text: `Open for ${ageDays} days since submission (illustrative threshold: ${LONG_PENDING_DAYS} days). Check what is still pending and whether the applicant should receive an update.`,
    })
  }

  return alerts
}

const ORDER = {
  [ACCOUNTABILITY_STATUS.OVERDUE]: 0,
  [ACCOUNTABILITY_STATUS.ON_TRACK]: 1,
  [ACCOUNTABILITY_STATUS.UNKNOWN]: 2,
  [ACCOUNTABILITY_STATUS.COMPLETED]: 3,
}

// Default order: most overdue first, then soonest deadline, then completed.
function compareItems(a, b) {
  const byStatus = ORDER[a.evaluation.status] - ORDER[b.evaluation.status]
  if (byStatus !== 0) return byStatus
  if (a.evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE) {
    return b.evaluation.daysOverdue - a.evaluation.daysOverdue
  }
  if (a.evaluation.status === ACCOUNTABILITY_STATUS.ON_TRACK) {
    return a.evaluation.daysRemaining - b.evaluation.daysRemaining
  }
  return 0
}

/**
 * Combines sample applications with the audit log into the objects the page
 * displays. The original sample objects are never changed.
 */
export function buildOfficerItems(applications, auditLog) {
  const base = getBaseStatuses(applications)
  const statuses = deriveStatuses(base, auditLog)

  return applications
    .map((original) => {
      const status = statuses[original.id] ?? original.status
      // Copy with the officer-updated status; the engine decides everything else.
      const app = { ...original, status, isCompleted: status === 'Issued' }
      const evaluation = evaluateApplication(app)
      const ageDays = daysSince(original.submittedOn)

      return {
        id: original.id,
        app,
        baseStatus: original.status,
        applicant: getDemoApplicant(original),
        evaluation,
        nextAction: getNextAction(app),
        ageDays,
        transitions: getAvailableTransitions(status),
        alerts: getAlerts(app, evaluation, ageDays),
      }
    })
    .sort(compareItems)
}

/** Numbers for the overview cards. Overdue and completed come from the engine. */
export function getOfficerOverview(items) {
  const summary = getAccountabilitySummary(items.map((item) => item.app))
  const countStatus = (status) =>
    items.filter((item) => item.app.status === status).length

  return {
    total: summary.total,
    awaitingVerification: countStatus('Submitted'),
    documentsVerified: countStatus('Documents Verified'),
    underReview: countStatus('Under Review'),
    overdue: summary.overdue,
    completed: summary.completed,
    overduePercentage: summary.overduePercentage,
  }
}

/**
 * Timeline for one application. Dates for stages before the demo began are not
 * in the sample data, so none are invented.
 */
export function buildApplicationHistory(item, auditLog) {
  const events = []
  const submitted = toMidnight(item.app.submittedOn)

  events.push({
    key: 'submitted',
    title: 'Application submitted',
    detail: 'From the fictional sample record.',
    timestamp: submitted ? submitted.toISOString() : null,
    dateOnly: true,
  })

  if (item.baseStatus !== 'Submitted') {
    events.push({
      key: 'baseline',
      title: `Sample record status: ${item.baseStatus}`,
      detail: 'Earlier processing dates are not part of the sample data.',
      timestamp: null,
      dateOnly: false,
    })
  }

  auditLog
    .filter((entry) => entry.applicationId === item.id)
    .forEach((entry) => {
      events.push({
        key: entry.id,
        title: entry.action,
        detail:
          `${entry.previousStatus} → ${entry.newStatus} · ${entry.officerRole}` +
          (entry.note ? ` · Note: ${entry.note}` : ''),
        timestamp: entry.timestamp,
        dateOnly: false,
      })
    })

  return events
}