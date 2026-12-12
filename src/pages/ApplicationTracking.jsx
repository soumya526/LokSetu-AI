import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  X,
  Eye,
  MessageSquareWarning,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  SearchX,
  HelpCircle,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import ApplicationDetailsModal from '../components/ApplicationDetailsModal.jsx'
import { sampleApplications, formatDate } from '../services/sampleData.js'
import {
  evaluateApplication,
  getAccountabilitySummary,
  ACCOUNTABILITY_STATUS,
} from '../services/accountabilityEngine.js'
import './ApplicationTracking.css'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: ACCOUNTABILITY_STATUS.COMPLETED, label: 'Completed' },
  { key: ACCOUNTABILITY_STATUS.ON_TRACK, label: 'On Track' },
  { key: ACCOUNTABILITY_STATUS.OVERDUE, label: 'Overdue' },
]

// Default display order: overdue first, then on track, unknown, completed.
const STATUS_ORDER = {
  [ACCOUNTABILITY_STATUS.OVERDUE]: 0,
  [ACCOUNTABILITY_STATUS.ON_TRACK]: 1,
  [ACCOUNTABILITY_STATUS.UNKNOWN]: 2,
  [ACCOUNTABILITY_STATUS.COMPLETED]: 3,
}

const STATUS_ICON = {
  [ACCOUNTABILITY_STATUS.OVERDUE]: AlertTriangle,
  [ACCOUNTABILITY_STATUS.ON_TRACK]: Clock,
  [ACCOUNTABILITY_STATUS.COMPLETED]: CheckCircle2,
  [ACCOUNTABILITY_STATUS.UNKNOWN]: HelpCircle,
}

const pluralDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

// formatDate() would print "Invalid Date" for a bad value, so guard it here.
function safeDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime())
    ? formatDate(value)
    : 'Not available'
}

// Short text for the "Timing" field of a card.
function timingText(evaluation) {
  switch (evaluation.status) {
    case ACCOUNTABILITY_STATUS.OVERDUE:
      return `${pluralDays(evaluation.daysOverdue)} overdue`
    case ACCOUNTABILITY_STATUS.ON_TRACK:
      return evaluation.daysRemaining === 0
        ? 'Due today'
        : `${pluralDays(evaluation.daysRemaining)} left`
    case ACCOUNTABILITY_STATUS.COMPLETED:
      return 'Not applicable'
    default:
      return 'Cannot be determined'
  }
}

function ApplicationTracking() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)

  // Evaluate every application once with the accountability engine.
  const items = useMemo(
    () =>
      sampleApplications
        .map((app) => ({ app, evaluation: evaluateApplication(app) }))
        .sort((a, b) => {
          const byStatus =
            STATUS_ORDER[a.evaluation.status] - STATUS_ORDER[b.evaluation.status]
          if (byStatus !== 0) return byStatus
          // Most overdue first; soonest deadline first for on-track items.
          if (a.evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE) {
            return b.evaluation.daysOverdue - a.evaluation.daysOverdue
          }
          if (a.evaluation.status === ACCOUNTABILITY_STATUS.ON_TRACK) {
            return a.evaluation.daysRemaining - b.evaluation.daysRemaining
          }
          return 0
        }),
    [],
  )

  // Counts shown on the filter chips come from the engine's summary.
  const summary = useMemo(() => getAccountabilitySummary(sampleApplications), [])
  const counts = {
    all: summary.total,
    [ACCOUNTABILITY_STATUS.COMPLETED]: summary.completed,
    [ACCOUNTABILITY_STATUS.ON_TRACK]: summary.onTrack,
    [ACCOUNTABILITY_STATUS.OVERDUE]: summary.overdue,
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(({ app, evaluation }) => {
      const matchesFilter = filter === 'all' || evaluation.status === filter
      const matchesQuery =
        q === '' ||
        String(app.id).toLowerCase().includes(q) ||
        String(app.service).toLowerCase().includes(q)
      return matchesFilter && matchesQuery
    })
  }, [items, query, filter])

  // Give the existing modal the engine's values instead of the precomputed ones.
  const openDetails = (app, evaluation) =>
    setSelected({
      ...app,
      isCompleted: evaluation.isCompleted,
      isDelayed: evaluation.isOverdue,
      delayDays: evaluation.daysOverdue,
      daysLeft: evaluation.daysRemaining,
    })

  const resetFilters = () => {
    setQuery('')
    setFilter('all')
  }

  return (
    <DashboardLayout title="My Applications">
      {/* Demo data notice */}
      <p className="track-notice">
        <Info size={16} />
        <span>
          All applications shown are <strong>fictional demo data</strong>, not
          connected to any government system. Deadlines are illustrative demo
          values, not official timelines.
        </span>
      </p>

      {/* Search + filters */}
      <section className="track-controls" aria-label="Search and filter applications">
        <div className="track-search">
          <Search size={18} className="track-search__icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by application ID or service name"
            aria-label="Search by application ID or service name"
          />
          {query && (
            <button
              type="button"
              className="track-search__clear"
              aria-label="Clear search"
              onClick={() => setQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="track-filters" role="group" aria-label="Filter by status">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`track-chip ${filter === key ? 'is-active' : ''}`}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
              <span className="track-chip__count">{counts[key]}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="track-results" aria-live="polite">
        Showing {visible.length} of {items.length}{' '}
        {items.length === 1 ? 'application' : 'applications'}
      </p>

      {/* Application list */}
      {visible.length === 0 ? (
        <div className="track-empty">
          <SearchX size={34} />
          <h2>No applications match</h2>
          <p>Try a different search term or choose another filter.</p>
          <button type="button" className="track-btn track-btn--outline" onClick={resetFilters}>
            Clear search and filters
          </button>
        </div>
      ) : (
        <ul className="track-list">
          {visible.map(({ app, evaluation }) => {
            const StatusIcon = STATUS_ICON[evaluation.status] || HelpCircle
            const overdue = evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE

            return (
              <li
                key={app.id}
                className={`track-card track-card--${evaluation.status}`}
              >
                <div className="track-card__head">
                  <div className="track-card__title">
                    <h2>{app.service}</h2>
                    <p className="track-card__id">{app.id}</p>
                  </div>
                  <span className={`track-flag track-flag--${evaluation.status}`}>
                    <StatusIcon size={15} />
                    {evaluation.label}
                  </span>
                </div>

                <dl className="track-card__facts">
                  <div>
                    <dt>Current stage</dt>
                    <dd>
                      <StatusBadge status={app.status} />
                    </dd>
                  </div>
                  <div>
                    <dt>Submitted</dt>
                    <dd>{safeDate(app.submittedOn)}</dd>
                  </div>
                  <div>
                    <dt>Expected by</dt>
                    <dd>{safeDate(evaluation.expectedOn)}</dd>
                  </div>
                  <div>
                    <dt>{overdue ? 'Delay' : 'Timing'}</dt>
                    <dd className={overdue ? 'track-card__delay' : ''}>
                      {timingText(evaluation)}
                    </dd>
                  </div>
                </dl>

                {/* Why is this flagged? */}
                {overdue && (
                  <div className="track-why" role="note">
                    <p className="track-why__title">
                      <AlertTriangle size={16} />
                      Why is this flagged as overdue?
                    </p>
                    <ul>
                      <li>
                        The expected completion date was{' '}
                        <strong>{safeDate(evaluation.expectedOn)}</strong>
                        {app.slaDays ? (
                          <> (a {app.slaDays}-day demo timeline)</>
                        ) : null}
                        .
                      </li>
                      <li>
                        Today is <strong>{pluralDays(evaluation.daysOverdue)}</strong>{' '}
                        after that date.
                      </li>
                      <li>
                        The application has not been issued yet. Its current
                        stage is <strong>{app.status}</strong>
                        {app.office ? <> at {app.office}</> : null}.
                      </li>
                    </ul>
                    <p className="track-why__caution">
                      This only means the illustrative demo deadline has passed.
                      It does not show wrongdoing. Delays can have ordinary
                      causes such as pending documents or workload.
                    </p>
                  </div>
                )}

                {!overdue && (
                  <p className="track-card__message">{evaluation.message}</p>
                )}

                <div className="track-card__actions">
                  <button
                    type="button"
                    className="track-btn track-btn--outline"
                    onClick={() => openDetails(app, evaluation)}
                  >
                    <Eye size={16} />
                    View Details
                  </button>
                  {overdue && (
                    <Link to="/grievances" className="track-btn track-btn--solid">
                      <MessageSquareWarning size={16} />
                      Raise Grievance
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="track-footnote">
        Sample data for demonstration only. Not connected to any government
        system.
      </p>

      {selected && (
        <ApplicationDetailsModal
          application={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </DashboardLayout>
  )
}

export default ApplicationTracking