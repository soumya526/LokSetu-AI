import { useEffect, useMemo, useState } from 'react'
import {
  MessageSquareWarning,
  ClipboardList,
  Send,
  CheckCircle2,
  AlertTriangle,
  History,
  Info,
  Inbox,
  X,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import {
  sampleApplications,
  currentUser,
  formatDate,
} from '../services/sampleData.js'
import './Grievances.css'

const STORAGE_KEY = 'loksetu.grievances.v1'
const MIN_DESCRIPTION_LENGTH = 20

const REASONS = [
  'Application delayed',
  'No status update',
  'Documents issue',
  'Other',
]

const STATUS_TONE = {
  Submitted: 'info',
  'Under Review': 'warning',
  Resolved: 'success',
}

/* ---------- Demo data (fictional) ---------- */

const daysAgoISO = (days) => {
  const d = new Date()
  d.setHours(10, 0, 0, 0)
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

// Seeded only the first time the page is opened, so the history is not empty.
function buildSeedGrievances() {
  const seeds = [
    {
      id: 'GRV-2026-0003',
      applicationId: 'ODI-INC-2026-004821',
      reason: 'Application delayed',
      description:
        'My Income Certificate application has been under review beyond the expected date. Kindly review and update me on the status.',
      daysAgo: 5,
      status: 'Under Review',
    },
    {
      id: 'GRV-2026-0002',
      applicationId: 'ODI-CST-2026-001377',
      reason: 'No status update',
      description:
        'There has been no change in the status of my Caste Certificate application since submission. Please share an update.',
      daysAgo: 2,
      status: 'Submitted',
    },
    {
      id: 'GRV-2026-0001',
      applicationId: 'ODI-RCN-2026-002265',
      reason: 'Documents issue',
      description:
        'The uploaded address proof was marked unreadable. I have re-submitted a clearer copy and request verification.',
      daysAgo: 35,
      status: 'Resolved',
    },
  ]

  return seeds
    .map((seed) => {
      const app = sampleApplications.find((a) => a.id === seed.applicationId)
      if (!app) return null
      return {
        id: seed.id,
        applicationId: app.id,
        service: app.service,
        reason: seed.reason,
        description: seed.description,
        submittedAt: daysAgoISO(seed.daysAgo),
        status: seed.status,
      }
    })
    .filter(Boolean)
}

/* ---------- localStorage helpers (wrapped: storage can be blocked) ---------- */

function loadGrievances() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return buildSeedGrievances()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return buildSeedGrievances()
  }
}

function saveGrievances(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* ignore: the page still works for this session */
  }
}

function nextGrievanceId(list) {
  const year = new Date().getFullYear()
  const highest = list.reduce((max, g) => {
    const n = parseInt(String(g.id).split('-').pop(), 10)
    return Number.isNaN(n) ? max : Math.max(max, n)
  }, 0)
  return `GRV-${year}-${String(highest + 1).padStart(4, '0')}`
}

/* ---------- Template-based draft (no AI service is called) ---------- */

function buildDraft(app, reason) {
  const overdue = `${app.delayDays} ${app.delayDays === 1 ? 'day' : 'days'}`

  const reasonParagraphs = {
    'Application delayed': app.isDelayed
      ? `The application was expected to be completed by ${formatDate(app.expectedOn)} and is now overdue by ${overdue}.`
      : `I am concerned that the application may not be completed by the expected date of ${formatDate(app.expectedOn)}.`,
    'No status update':
      'I have not received any update on the progress of this application and am unable to tell which stage it is at.',
    'Documents issue':
      'There appears to be an issue with the documents submitted for this application. [Please describe the issue, e.g. which document.]',
    Other: '[Please describe your concern here.]',
  }

  return [
    `Subject: Grievance regarding ${app.service} application ${app.id}`,
    '',
    'To,',
    `The Officer-in-Charge, ${app.office}`,
    '',
    'Respected Sir/Madam,',
    '',
    `I, ${currentUser.name}, submitted an application for ${app.service} on ${formatDate(app.submittedOn)}.`,
    '',
    'Application details:',
    `- Application ID: ${app.id}`,
    `- Service: ${app.service}`,
    `- Current status: ${app.status}`,
    `- Expected completion date: ${formatDate(app.expectedOn)}`,
    '',
    `Reason for grievance: ${reason || '[Select a reason]'}`,
    reasonParagraphs[reason] || '[Please describe the issue here.]',
    '',
    'Request:',
    'Kindly review this application and inform me of its current status and the expected date of completion.',
    '',
    'Thank you for your attention.',
    '',
    'Yours sincerely,',
    currentUser.name,
  ].join('\n')
}

/* ---------- Component ---------- */

function Grievances() {
  const [grievances, setGrievances] = useState(loadGrievances)
  const [applicationId, setApplicationId] = useState('')
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState({})
  const [success, setSuccess] = useState(null) // grievance ID after submit
  const [lastDraft, setLastDraft] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)

  // Persist on every change
  useEffect(() => {
    saveGrievances(grievances)
  }, [grievances])

  const selectedApp = useMemo(
    () => sampleApplications.find((a) => a.id === applicationId) || null,
    [applicationId],
  )

  const sortedHistory = useMemo(
    () =>
      [...grievances].sort(
        (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt),
      ),
    [grievances],
  )

  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })

  /* ----- Draft generation ----- */

  const applyDraft = () => {
    const draft = buildDraft(selectedApp, reason)
    setDescription(draft)
    setLastDraft(draft)
    setConfirmReplace(false)
    clearError('description')
  }

  const handleGenerateDraft = () => {
    if (!selectedApp) {
      setErrors((prev) => ({
        ...prev,
        applicationId: 'Select an application to generate a draft.',
      }))
      return
    }
    // Don't silently overwrite text the person typed themselves
    if (description.trim() && description !== lastDraft) {
      setConfirmReplace(true)
      return
    }
    applyDraft()
  }

  /* ----- Submit ----- */

  const validate = () => {
    const next = {}
    if (!applicationId) next.applicationId = 'Please select an application.'
    if (!reason) next.reason = 'Please select a reason.'
    if (!description.trim()) {
      next.description = 'Please describe your grievance.'
    } else if (description.trim().length < MIN_DESCRIPTION_LENGTH) {
      next.description = `Please write at least ${MIN_DESCRIPTION_LENGTH} characters.`
    }
    return next
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const newGrievance = {
      id: nextGrievanceId(grievances),
      applicationId: selectedApp.id,
      service: selectedApp.service,
      reason,
      description: description.trim(),
      submittedAt: new Date().toISOString(),
      status: 'Submitted',
    }

    setGrievances((prev) => [newGrievance, ...prev])
    setSuccess(newGrievance.id)

    // Reset the form
    setApplicationId('')
    setReason('')
    setDescription('')
    setLastDraft('')
    setConfirmReplace(false)
    setErrors({})
  }

  return (
    <DashboardLayout title="Grievances">
      {/* Intro */}
      <section className="griev-intro">
        <span className="griev-intro__icon">
          <MessageSquareWarning size={26} />
        </span>
        <div>
          <h2 className="griev-intro__title">Raise a grievance</h2>
          <p className="griev-intro__text">
            Report a delay, missing update or document problem on one of your
            applications.
          </p>
        </div>
      </section>

      {/* Success message */}
      {success && (
        <div className="griev-success" role="status">
          <CheckCircle2 size={22} className="griev-success__icon" />
          <div className="griev-success__body">
            <p className="griev-success__title">Grievance submitted</p>
            <p className="griev-success__text">
              Your grievance ID is <strong>{success}</strong>. You can follow its
              status in the history below.
            </p>
          </div>
          <button
            type="button"
            className="griev-success__close"
            aria-label="Dismiss message"
            onClick={() => setSuccess(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Form */}
      <section className="griev-card" aria-labelledby="griev-form-title">
        <h2 id="griev-form-title" className="griev-card__title">
          New grievance
        </h2>

        <form className="griev-form" onSubmit={handleSubmit} noValidate>
          <div className="griev-grid">
            {/* Application */}
            <div className="griev-field">
              <label htmlFor="griev-application">Application *</label>
              <select
                id="griev-application"
                value={applicationId}
                aria-invalid={Boolean(errors.applicationId)}
                aria-describedby={errors.applicationId ? 'err-application' : undefined}
                onChange={(e) => {
                  setApplicationId(e.target.value)
                  clearError('applicationId')
                }}
              >
                <option value="">Select an application</option>
                {sampleApplications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.service} · {app.id}
                    {app.isDelayed ? ' (Delayed)' : ''}
                  </option>
                ))}
              </select>
              {errors.applicationId && (
                <p id="err-application" className="griev-error">
                  {errors.applicationId}
                </p>
              )}
            </div>

            {/* Reason */}
            <div className="griev-field">
              <label htmlFor="griev-reason">Reason *</label>
              <select
                id="griev-reason"
                value={reason}
                aria-invalid={Boolean(errors.reason)}
                aria-describedby={errors.reason ? 'err-reason' : undefined}
                onChange={(e) => {
                  setReason(e.target.value)
                  clearError('reason')
                }}
              >
                <option value="">Select a reason</option>
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {errors.reason && (
                <p id="err-reason" className="griev-error">
                  {errors.reason}
                </p>
              )}
            </div>
          </div>

          {/* Selected application summary */}
          {selectedApp && (
            <dl className="griev-selected" aria-label="Selected application">
              <div>
                <dt>Application ID</dt>
                <dd className="griev-mono">{selectedApp.id}</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd>{selectedApp.service}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{selectedApp.status}</dd>
              </div>
              <div>
                <dt>Expected by</dt>
                <dd className={selectedApp.isDelayed ? 'griev-overdue' : ''}>
                  {formatDate(selectedApp.expectedOn)}
                  {selectedApp.isDelayed &&
                    ` (overdue ${selectedApp.delayDays}d)`}
                </dd>
              </div>
            </dl>
          )}

          {/* Description */}
          <div className="griev-field">
            <div className="griev-field__row">
              <label htmlFor="griev-description">Description *</label>
              <button
                type="button"
                className="griev-draft-btn"
                onClick={handleGenerateDraft}
              >
                <ClipboardList size={16} />
                Generate Grievance Draft
              </button>
            </div>

            {confirmReplace && (
              <div className="griev-confirm" role="alert">
                <p>Replace what you have written with a new template draft?</p>
                <div className="griev-confirm__actions">
                  <button
                    type="button"
                    className="griev-btn griev-btn--danger-sm"
                    onClick={applyDraft}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    className="griev-btn griev-btn--outline-sm"
                    onClick={() => setConfirmReplace(false)}
                  >
                    Keep mine
                  </button>
                </div>
              </div>
            )}

            <textarea
              id="griev-description"
              rows={12}
              value={description}
              placeholder="Describe the problem, or select an application and use “Generate Grievance Draft” to start from a template."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'err-description' : 'hint-description'
              }
              onChange={(e) => {
                setDescription(e.target.value)
                clearError('description')
              }}
            />
            {errors.description ? (
              <p id="err-description" className="griev-error">
                {errors.description}
              </p>
            ) : (
              <p id="hint-description" className="griev-hint">
                <Info size={14} />
                The draft is a fixed template filled with your application
                details. No AI service is connected yet. Please review and edit
                it before submitting.
              </p>
            )}
          </div>

          <div className="griev-form__footer">
            <button type="submit" className="griev-btn griev-btn--primary">
              <Send size={18} />
              Submit grievance
            </button>
          </div>
        </form>
      </section>

      {/* History */}
      <section className="griev-history" aria-labelledby="griev-history-title">
        <h2 id="griev-history-title" className="griev-heading">
          <History size={20} />
          Grievance history
        </h2>

        {sortedHistory.length === 0 ? (
          <div className="griev-empty">
            <Inbox size={32} />
            <p>No grievances submitted yet.</p>
          </div>
        ) : (
          <div className="griev-table-wrap">
            <table className="griev-table">
              <thead>
                <tr>
                  <th>Grievance ID</th>
                  <th>Linked application</th>
                  <th>Reason</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedHistory.map((g) => (
                  <tr key={g.id}>
                    <td data-label="Grievance ID" className="griev-mono griev-table__id">
                      {g.id}
                    </td>
                    <td data-label="Application">
                      <span className="griev-table__service">{g.service}</span>
                      <span className="griev-table__appid griev-mono">
                        {g.applicationId}
                      </span>
                    </td>
                    <td data-label="Reason">{g.reason}</td>
                    <td data-label="Submitted">
                      {formatDate(new Date(g.submittedAt))}
                    </td>
                    <td data-label="Status">
                      <span
                        className={`griev-badge griev-badge--${
                          STATUS_TONE[g.status] || 'info'
                        }`}
                      >
                        {g.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="griev-footnote">
          <AlertTriangle size={14} />
          Demo only: grievances are stored in this browser and are not sent to
          any government system. Statuses are sample values.
        </p>
      </section>
    </DashboardLayout>
  )
}

export default Grievances