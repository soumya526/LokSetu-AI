
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Landmark,
  User,
  Info,
  X,
  Search,
  Eye,
  History,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  ClipboardList,
  FileSearch,
  Hourglass,
  Inbox,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { sampleApplications, formatDate } from '../services/sampleData.js'
import { ACCOUNTABILITY_STATUS } from '../services/accountabilityEngine.js'
import {
  OFFICER,
  WORKFLOW_STATUSES,
  LONG_PENDING_DAYS,
  getBaseStatuses,
  loadAuditLog,
  saveAuditLog,
  clearAuditLog,
  createAuditEntry,
  buildOfficerItems,
  getOfficerOverview,
  buildApplicationHistory,
  formatTimestamp,
} from '../services/officerService.js'
import './OfficerDashboard.css'

/* ------------------------------ Helpers ---------------------------------- */

const STATUS_ICON = {
  [ACCOUNTABILITY_STATUS.OVERDUE]: AlertTriangle,
  [ACCOUNTABILITY_STATUS.ON_TRACK]: Clock,
  [ACCOUNTABILITY_STATUS.COMPLETED]: CheckCircle2,
  [ACCOUNTABILITY_STATUS.UNKNOWN]: HelpCircle,
}

const ACCOUNTABILITY_FILTERS = [
  { key: 'all', label: 'All' },
  { key: ACCOUNTABILITY_STATUS.OVERDUE, label: 'Overdue' },
  { key: ACCOUNTABILITY_STATUS.ON_TRACK, label: 'On track' },
  { key: ACCOUNTABILITY_STATUS.COMPLETED, label: 'Completed' },
]

const AUDIT_PREVIEW_COUNT = 10

const pluralDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

// formatDate() would print "Invalid Date" for bad values, so guard it.
function safeDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime())
    ? formatDate(value)
    : 'Not available'
}

function timingText(evaluation) {
  switch (evaluation.status) {
    case ACCOUNTABILITY_STATUS.OVERDUE:
      return `${pluralDays(evaluation.daysOverdue)} overdue`
    case ACCOUNTABILITY_STATUS.ON_TRACK:
      return evaluation.daysRemaining === 0
        ? 'Due today'
        : `${pluralDays(evaluation.daysRemaining)} remaining`
    case ACCOUNTABILITY_STATUS.COMPLETED:
      return 'Not applicable (issued)'
    default:
      return 'Cannot be determined'
  }
}

/**
 * getNextAction() is written for citizens ("raise a grievance"). For officers
 * we use its `type` to pick officer-appropriate wording.
 */
function officerGuidance(item) {
  const { nextAction, evaluation } = item
  switch (nextAction.type) {
    case 'review_and_grievance':
      return {
        title: 'Review the application and record the reason for any additional delay',
        text: `This application is ${pluralDays(
          evaluation.daysOverdue,
        )} past its illustrative expected date. Check its current stage, note any ordinary cause (for example pending documents or workload) and consider giving the applicant a status update. An overdue flag does not indicate misconduct.`,
      }
    case 'monitor':
      return {
        title: 'Continue processing within the expected timeline',
        text: `${evaluation.message} No escalation is suggested at this point.`,
      }
    case 'none':
      return {
        title: 'No further action needed',
        text: 'This application has been issued in the demo workflow.',
      }
    default:
      return {
        title: 'Check the application record',
        text: 'The expected date is missing or invalid, so progress cannot be compared with a deadline.',
      }
  }
}

function AccountabilityFlag({ evaluation, showDays = false }) {
  const Icon = STATUS_ICON[evaluation.status] || HelpCircle
  return (
    <span className={`off-flag off-flag--${evaluation.status}`}>
      <Icon size={14} />
      {evaluation.label}
      {showDays && evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE
        ? ` · ${evaluation.daysOverdue}d`
        : ''}
    </span>
  )
}

function jumpTo(id) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

/* ------------------------------ Header ----------------------------------- */

function OfficerHeader() {
  const links = [
    ['off-overview', 'Overview'],
    ['off-alerts', 'Alerts'],
    ['off-applications', 'Applications'],
    ['off-audit', 'Audit history'],
  ]

  return (
    <header className="off-top">
      <div className="off-top__row">
        <Link to="/" className="off-brand">
          <span className="off-brand__logo">
            <Landmark size={18} />
          </span>
          <span className="off-brand__name">
            Lok<span>Setu</span> AI
          </span>
          <span className="off-brand__tag">Officer workspace · Demo</span>
        </Link>

        <div className="off-top__right">
          <span className="off-identity">
            <User size={16} />
            {OFFICER.role}
          </span>
          <Link to="/dashboard" className="off-top__link">
            Citizen view
          </Link>
        </div>
      </div>

      <nav className="off-subnav" aria-label="Officer dashboard sections">
        {links.map(([id, label]) => (
          <button key={id} type="button" onClick={() => jumpTo(id)}>
            {label}
          </button>
        ))}
      </nav>
    </header>
  )
}

/* ------------------------------ Overview --------------------------------- */

function Overview({ overview }) {
  return (
    <section id="off-overview" className="off-section" aria-labelledby="off-overview-title">
      <h2 id="off-overview-title" className="off-heading">
        Overview
      </h2>
      <div className="off-stats">
        <StatCard
          icon={<ClipboardList size={26} />}
          label="Total assigned"
          value={overview.total}
          hint="Demo desk queue"
          tone="navy"
        />
        <StatCard
          icon={<FileSearch size={26} />}
          label="Awaiting document verification"
          value={overview.awaitingVerification}
          hint="Status: Submitted"
          tone="saffron"
        />
        <StatCard
          icon={<Hourglass size={26} />}
          label="Under review"
          value={overview.underReview}
          hint="Status: Under Review"
          tone="navy"
        />
        <StatCard
          icon={<AlertTriangle size={26} />}
          label="Past illustrative date"
          value={overview.overdue}
          hint={`${overview.overduePercentage}% of all assigned`}
          tone="red"
        />
        <StatCard
          icon={<CheckCircle2 size={26} />}
          label="Completed"
          value={overview.completed}
          hint="Issued"
          tone="green"
        />
      </div>
      <p className="off-footnote">
        Cards can overlap. For example, an application can be both Under Review and
        past its expected date. {overview.documentsVerified} application(s) with status
        Documents Verified are counted in the total only.
      </p>
    </section>
  )
}

/* ------------------------------ Alerts ----------------------------------- */

function AlertsPanel({ alertItems, onOpen }) {
  return (
    <section id="off-alerts" className="off-section" aria-labelledby="off-alerts-title">
      <h2 id="off-alerts-title" className="off-heading">
        Accountability alerts
      </h2>
      <p className="off-neutral">
        <ShieldCheck size={16} />
        <span>
          Alerts only show where an illustrative expected date has passed or a step is
          waiting. They do not show wrongdoing, and no scores or rankings are
          produced. Delays often have ordinary causes.
        </span>
      </p>

      {alertItems.length === 0 ? (
        <div className="off-empty">
          <CheckCircle2 size={30} />
          <p>No applications need attention right now.</p>
        </div>
      ) : (
        <ul className="off-alerts">
          {alertItems.map((item) => (
            <li key={item.id} className={`off-alert off-alert--${item.evaluation.status}`}>
              <div className="off-alert__head">
                <div>
                  <p className="off-alert__service">{item.app.service}</p>
                  <p className="off-alert__meta">
                    <span className="off-mono">{item.id}</span> · {item.applicant}
                  </p>
                </div>
                <button
                  type="button"
                  className="off-btn off-btn--outline off-btn--sm"
                  onClick={() => onOpen(item.id)}
                >
                  <Eye size={15} />
                  Review
                </button>
              </div>
              <ul className="off-alert__reasons">
                {item.alerts.map((alert) => (
                  <li key={alert.key}>
                    <span className={`off-tag off-tag--${alert.key}`}>{alert.title}</span>
                    <p>{alert.text}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/* -------------------------- Applications table --------------------------- */

function ApplicationsSection({
  items,
  total,
  query,
  statusFilter,
  accFilter,
  hasFilters,
  onQuery,
  onStatus,
  onAcc,
  onClear,
  onOpen,
}) {
  return (
    <section
      id="off-applications"
      className="off-section"
      aria-labelledby="off-applications-title"
    >
      <h2 id="off-applications-title" className="off-heading">
        Applications
      </h2>

      <div className="off-filters">
        <div className="off-search">
          <Search size={18} className="off-search__icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search by application ID or applicant name"
            aria-label="Search by application ID or applicant name"
          />
          {query && (
            <button
              type="button"
              className="off-search__clear"
              aria-label="Clear search"
              onClick={() => onQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="off-select">
          <label htmlFor="off-status-filter">Status</label>
          <select
            id="off-status-filter"
            value={statusFilter}
            onChange={(e) => onStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {WORKFLOW_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="off-select">
          <label htmlFor="off-acc-filter">Accountability</label>
          <select
            id="off-acc-filter"
            value={accFilter}
            onChange={(e) => onAcc(e.target.value)}
          >
            {ACCOUNTABILITY_FILTERS.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="off-btn off-btn--outline off-btn--sm"
          onClick={onClear}
          disabled={!hasFilters}
        >
          <X size={15} />
          Clear filters
        </button>
      </div>

      <p className="off-results" aria-live="polite">
        Showing {items.length} of {total} {total === 1 ? 'application' : 'applications'}
      </p>

      {items.length === 0 ? (
        <div className="off-empty">
          <Inbox size={30} />
          <p>No applications match your search or filters.</p>
          <button type="button" className="off-btn off-btn--outline off-btn--sm" onClick={onClear}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="off-table-wrap">
          <table className="off-table">
            <thead>
              <tr>
                <th>Application ID</th>
                <th>Applicant (fictional)</th>
                <th>Service</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Expected by</th>
                <th>Accountability</th>
                <th>
                  <span className="off-sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className={
                    item.evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE
                      ? 'is-overdue'
                      : ''
                  }
                >
                  <td data-label="Application ID" className="off-table__id">
                    {item.id}
                  </td>
                  <td data-label="Applicant">{item.applicant}</td>
                  <td data-label="Service">{item.app.service}</td>
                  <td data-label="Submitted">{safeDate(item.app.submittedOn)}</td>
                  <td data-label="Status">
                    <StatusBadge status={item.app.status} />
                  </td>
                  <td data-label="Expected by">{safeDate(item.evaluation.expectedOn)}</td>
                  <td data-label="Accountability">
                    <AccountabilityFlag evaluation={item.evaluation} showDays />
                  </td>
                  <td className="off-table__action">
                    <button
                      type="button"
                      className="off-btn off-btn--primary off-btn--sm"
                      onClick={() => onOpen(item.id)}
                    >
                      <Eye size={15} />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/* --------------------------- Notice (messages) --------------------------- */

function Notice({ notice, onDismiss }) {
  if (!notice) return null
  const Icon = notice.type === 'success' ? CheckCircle2 : AlertTriangle
  return (
    <div
      className={`off-notice off-notice--${notice.type}`}
      role={notice.type === 'success' ? 'status' : 'alert'}
    >
      <Icon size={20} className="off-notice__icon" />
      <div className="off-notice__body">
        <p className="off-notice__title">{notice.title}</p>
        <p className="off-notice__text">{notice.text}</p>
      </div>
      <button
        type="button"
        className="off-notice__close"
        aria-label="Dismiss message"
        onClick={onDismiss}
      >
        <X size={16} />
      </button>
    </div>
  )
}

/* ------------------------------ Details modal ---------------------------- */

function DetailsModal({ item, auditLog, notice, onDismissNotice, onClose, onProcess }) {
  const [pending, setPending] = useState(null) // the transition awaiting confirmation
  const [note, setNote] = useState('')
  const closeRef = useRef(null)

  // Focus the close button and lock page scrolling while the modal is open.
  useEffect(() => {
    closeRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // Escape closes the modal.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // After a status change, drop any open confirmation.
  useEffect(() => {
    setPending(null)
    setNote('')
  }, [item.app.status])

  const history = useMemo(() => buildApplicationHistory(item, auditLog), [item, auditLog])
  const guidance = officerGuidance(item)
  const { evaluation } = item
  const isOverdue = evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE

  const facts = [
    ['Application ID', <span className="off-mono">{item.id}</span>],
    ['Service', item.app.service],
    ['Applicant (fictional demo)', item.applicant],
    ['Handling office', item.app.office || 'Not available'],
    ['Submitted on', safeDate(item.app.submittedOn)],
    ['Expected by (illustrative)', safeDate(evaluation.expectedOn)],
    ['Current status', <StatusBadge status={item.app.status} />],
    ['Accountability status', <AccountabilityFlag evaluation={evaluation} />],
  ]

  return (
    <div className="off-backdrop" onClick={onClose}>
      <div
        className="off-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="off-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="off-modal__head">
          <div>
            <h2 id="off-modal-title">{item.app.service}</h2>
            <p className="off-mono off-modal__sub">{item.id}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="off-modal__close"
            aria-label="Close details"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        <Notice notice={notice} onDismiss={onDismissNotice} />

        <dl className="off-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {/* Accountability */}
        <div className={`off-box ${isOverdue ? 'off-box--overdue' : ''}`}>
          <p className="off-box__title">
            <Clock size={16} />
            Timing: {timingText(evaluation)}
          </p>
          <p>{evaluation.message}</p>
          {isOverdue && (
            <p className="off-box__caution">
              This only means the illustrative expected date has passed. It does not
              show wrongdoing or misconduct.
            </p>
          )}
        </div>

        {/* Recommendation */}
        <div className="off-box off-box--action">
          <p className="off-box__title">
            <Lightbulb size={16} />
            Recommended next action
          </p>
          <p className="off-box__strong">{guidance.title}</p>
          <p>{guidance.text}</p>
          <p className="off-box__small">
            What the citizen is currently advised: “{item.nextAction.title}”
          </p>
        </div>

        {/* Processing actions */}
        <section className="off-process" aria-labelledby="off-process-title">
          <h3 id="off-process-title">Simulated processing action</h3>

          {item.transitions.length === 0 ? (
            <p className="off-process__done">
              <CheckCircle2 size={16} />
              This application is Issued. In the workflow it cannot move backwards, so no
              further actions are available.
            </p>
          ) : pending ? (
            <div className="off-confirm" role="group" aria-labelledby="off-confirm-title">
              <p id="off-confirm-title" className="off-confirm__title">
                Confirm simulated action
              </p>
              <p>
                <strong>{pending.action}</strong>: {item.app.status} → {pending.to}.
              </p>
              <p className="off-confirm__small">
                This changes only the local demo record in this browser. No government
                application is updated, and the status cannot be moved backwards.
              </p>
              <label htmlFor="off-note">Optional note (do not enter personal details)</label>
              <textarea
                id="off-note"
                rows={2}
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="For example: documents checked, address proof clear"
              />
              <div className="off-confirm__actions">
                <button
                  type="button"
                  className="off-btn off-btn--primary off-btn--sm"
                  onClick={() => onProcess(item.id, pending, note)}
                >
                  Confirm
                </button>
                <button
                  type="button"
                  className="off-btn off-btn--outline off-btn--sm"
                  onClick={() => {
                    setPending(null)
                    setNote('')
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="off-process__buttons">
              {item.transitions.map((transition) => (
                <div key={transition.to} className="off-process__option">
                  <button
                    type="button"
                    className="off-btn off-btn--primary"
                    onClick={() => setPending(transition)}
                  >
                    {transition.buttonLabel}
                    <ArrowRight size={16} />
                  </button>
                  <p>{transition.summary}</p>
                </div>
              ))}
            </div>
          )}
          <p className="off-process__note">
            Simulated action only. Nothing here updates any real government application.
          </p>
        </section>

        {/* History */}
        <section aria-labelledby="off-history-title">
          <h3 id="off-history-title" className="off-modal__h3">
            Application history
          </h3>
          <ol className="off-timeline">
            {history.map((event) => (
              <li key={event.key}>
                <span className="off-timeline__dot" aria-hidden="true" />
                <div>
                  <p className="off-timeline__title">{event.title}</p>
                  <p className="off-timeline__detail">{event.detail}</p>
                  <p className="off-timeline__time">
                    {event.timestamp
                      ? event.dateOnly
                        ? formatDate(new Date(event.timestamp))
                        : formatTimestamp(event.timestamp)
                      : 'Date not available'}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className="off-modal__disclosure">
          Prototype: fictional record, illustrative deadlines, simulated actions. The
          history above is a local prototype record, not an official audit log.
        </p>
      </div>
    </div>
  )
}

/* ------------------------------ Audit history ---------------------------- */

function AuditSection({
  entries,
  showAll,
  onToggleShowAll,
  confirmReset,
  onAskReset,
  onCancelReset,
  onReset,
}) {
  // Newest first. The stored log itself is never re-ordered or edited.
  const newestFirst = useMemo(() => [...entries].reverse(), [entries])
  const shown = showAll ? newestFirst : newestFirst.slice(0, AUDIT_PREVIEW_COUNT)

  return (
    <section id="off-audit" className="off-section" aria-labelledby="off-audit-title">
      <h2 id="off-audit-title" className="off-heading">
        <History size={20} />
        Audit history
      </h2>
      <p className="off-neutral">
        <Info size={16} />
        <span>
          Append-only local prototype record. New actions add a row; earlier rows are
          never changed. This is <strong>not</strong> an official government audit log.
        </span>
      </p>

      {entries.length === 0 ? (
        <div className="off-empty">
          <History size={30} />
          <p>No processing actions recorded yet.</p>
          <p className="off-empty__small">
            Open an application and confirm a simulated action to create the first
            record.
          </p>
        </div>
      ) : (
        <>
          <div className="off-table-wrap">
            <table className="off-table off-table--audit">
              <thead>
                <tr>
                  <th>Audit ID</th>
                  <th>Application ID</th>
                  <th>Previous status</th>
                  <th>New status</th>
                  <th>Action performed</th>
                  <th>Timestamp</th>
                  <th>Officer role</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((entry) => (
                  <tr key={entry.id}>
                    <td data-label="Audit ID" className="off-table__id">
                      {entry.id}
                    </td>
                    <td data-label="Application ID" className="off-mono">
                      {entry.applicationId}
                    </td>
                    <td data-label="Previous status">{entry.previousStatus}</td>
                    <td data-label="New status">{entry.newStatus}</td>
                    <td data-label="Action">
                      {entry.action}
                      {entry.note && <span className="off-table__note">Note: {entry.note}</span>}
                    </td>
                    <td data-label="Timestamp">{formatTimestamp(entry.timestamp)}</td>
                    <td data-label="Officer role">{entry.officerRole} (fictional)</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {entries.length > AUDIT_PREVIEW_COUNT && (
            <button
              type="button"
              className="off-btn off-btn--outline off-btn--sm off-audit__more"
              onClick={onToggleShowAll}
            >
              {showAll ? 'Show fewer' : `Show all ${entries.length} records`}
            </button>
          )}
        </>
      )}

      {/* Demo-only control, kept visually minor */}
      <div className="off-reset">
        {confirmReset ? (
          <div className="off-confirm" role="group" aria-label="Confirm demo reset">
            <p>
              <strong>Reset the demo?</strong> This deletes all local prototype audit
              records and returns every application to its original sample status. Use
              this only to restart a demo.
            </p>
            <div className="off-confirm__actions">
              <button type="button" className="off-btn off-btn--danger off-btn--sm" onClick={onReset}>
                Yes, reset demo data
              </button>
              <button type="button" className="off-btn off-btn--outline off-btn--sm" onClick={onCancelReset}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="off-reset__btn" onClick={onAskReset}>
            <RotateCcw size={14} />
            Reset demo data
          </button>
        )}
      </div>
    </section>
  )
}

/* -------------------------------- Page ----------------------------------- */

function OfficerDashboard() {
  // The audit log is the only stored state; statuses are derived from it.
  const [auditLog, setAuditLog] = useState(() =>
    loadAuditLog(getBaseStatuses(sampleApplications)),
  )

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [accFilter, setAccFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showAllAudit, setShowAllAudit] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const items = useMemo(() => buildOfficerItems(sampleApplications, auditLog), [auditLog])
  const overview = useMemo(() => getOfficerOverview(items), [items])
  const alertItems = useMemo(() => items.filter((item) => item.alerts.length > 0), [items])

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.app.status !== statusFilter) return false
      if (accFilter !== 'all' && item.evaluation.status !== accFilter) return false
      if (!q) return true
      return item.id.toLowerCase().includes(q) || item.applicant.toLowerCase().includes(q)
    })
  }, [items, query, statusFilter, accFilter])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all' || accFilter !== 'all'
  const selectedItem = items.find((item) => item.id === selectedId) || null

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setAccFilter('all')
  }

  const openDetails = (id) => {
    setNotice(null)
    setSelectedId(id)
  }
  const closeDetails = useCallback(() => setSelectedId(null), [])

  // Confirmed simulated action: append ONE new audit record. Nothing is edited.
  const handleProcess = (applicationId, transition, note) => {
    const item = items.find((entry) => entry.id === applicationId)
    if (!item) return
    // Re-check against the current status so a stale click cannot skip steps.
    if (!item.transitions.some((t) => t.to === transition.to)) return

    const entry = createAuditEntry({
      applicationId,
      transition,
      note,
      existingEntries: auditLog,
    })
    const next = [...auditLog, entry]
    const saved = saveAuditLog(next)
    setAuditLog(next)

    setNotice({
      type: saved ? 'success' : 'warning',
      title: saved ? 'Simulated action recorded' : 'Recorded for this session only',
      text:
        `${applicationId} moved from ${entry.previousStatus} to ${entry.newStatus}. ` +
        `Audit record ${entry.id} was added to the local prototype history. ` +
        'No government record was changed.' +
        (saved
          ? ''
          : ' Your browser did not allow saving, so this change will be lost on reload.'),
    })
  }

  const handleReset = () => {
    const cleared = clearAuditLog()
    setAuditLog([])
    setConfirmReset(false)
    setShowAllAudit(false)
    setSelectedId(null)
    setNotice(
      cleared
        ? {
            type: 'success',
            title: 'Demo reset',
            text: 'Local prototype records were removed. All applications are back to their original sample status.',
          }
        : {
            type: 'warning',
            title: 'Reset for this session only',
            text: 'The view was reset, but your browser did not allow stored records to be removed. They may return on reload.',
          },
    )
  }

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="off">
      <OfficerHeader />

      <main className="off-main">
        {/* Desk banner */}
        <section className="off-desk">
          <div>
            <p className="off-desk__eyebrow">Officer desk</p>
            <h1>{OFFICER.office}</h1>
            <p className="off-desk__text">
              Monitor, process and transparently record the handling of citizen
              applications.
            </p>
          </div>
          <p className="off-desk__date">{today}</p>
        </section>

        {/* Honesty disclosure */}
        <div className="off-disclosure" role="note">
          <Info size={18} />
          <div>
            <p className="off-disclosure__title">Prototype with fictional data</p>
            <ul>
              <li>Officer actions are simulated and update no real application.</li>
              <li>All applications and applicant names are fictional.</li>
              <li>
                Expected dates are illustrative demo values, not official timelines
                ({LONG_PENDING_DAYS} days is also an illustrative “long pending” threshold).
              </li>
              <li>No government database is connected, and this page has no login.</li>
              <li>
                The audit history is a local prototype record in this browser, not an
                official government audit log.
              </li>
              <li>
                For the demo, every sample application is placed in this desk’s queue,
                whichever office it belongs to.
              </li>
            </ul>
          </div>
        </div>

        {/* Page-level message (the modal shows its own copy while open) */}
        {!selectedItem && <Notice notice={notice} onDismiss={() => setNotice(null)} />}

        <Overview overview={overview} />
        <AlertsPanel alertItems={alertItems} onOpen={openDetails} />
        <ApplicationsSection
          items={visibleItems}
          total={items.length}
          query={query}
          statusFilter={statusFilter}
          accFilter={accFilter}
          hasFilters={hasFilters}
          onQuery={setQuery}
          onStatus={setStatusFilter}
          onAcc={setAccFilter}
          onClear={clearFilters}
          onOpen={openDetails}
        />
        <AuditSection
          entries={auditLog}
          showAll={showAllAudit}
          onToggleShowAll={() => setShowAllAudit((value) => !value)}
          confirmReset={confirmReset}
          onAskReset={() => setConfirmReset(true)}
          onCancelReset={() => setConfirmReset(false)}
          onReset={handleReset}
        />
      </main>

      {selectedItem && (
        <DetailsModal
          item={selectedItem}
          auditLog={auditLog}
          notice={notice}
          onDismissNotice={() => setNotice(null)}
          onClose={closeDetails}
          onProcess={handleProcess}
        />
      )}
    </div>
  )
}

export default OfficerDashboard