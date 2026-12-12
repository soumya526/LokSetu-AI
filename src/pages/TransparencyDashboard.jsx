import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Landmark,
  Home,
  LayoutDashboard,
  Users,
  Info,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
  Hourglass,
  AlertTriangle,
  Clock,
  History,
  ShieldCheck,
} from 'lucide-react'
import { sampleApplications } from '../services/sampleData.js'
import {
  getAccountabilitySummary,
  ACCOUNTABILITY_STATUS,
} from '../services/accountabilityEngine.js'
import {
  STORAGE_KEY,
  WORKFLOW_TRANSITIONS,
  LONG_PENDING_DAYS,
  getBaseStatuses,
  loadAuditLog,
  buildOfficerItems,
  getOfficerOverview,
} from '../services/officerService.js'
import './TransparencyDashboard.css'

/* ------------------------------ Helpers ---------------------------------- */

// Percentage of `part` in `whole`, one decimal place. 0 when there is no data.
const pct = (part, whole) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0

// Same read the Officer Dashboard does, so both pages see the same data.
// loadAuditLog() already ignores corrupted or out-of-sequence entries.
const readAuditLog = () => loadAuditLog(getBaseStatuses(sampleApplications))

const AUDIT_LABELS = {
  'Documents Verified': 'Documents verified',
  'Under Review': 'Moved to Under Review',
  Issued: 'Application issued',
}

const ATTENTION_REASONS = [
  { key: 'overdue', label: 'Past illustrative expected completion date' },
  { key: 'verification', label: 'Awaiting document verification' },
  {
    key: 'long_pending',
    label: `Open for ${LONG_PENDING_DAYS}+ days since submission (illustrative)`,
  },
]

/* ------------------------------ Header ----------------------------------- */

function PublicHeader() {
  return (
    <header className="pub-top">
      <div className="pub-top__row">
        <Link to="/" className="pub-brand">
          <span className="pub-brand__logo">
            <Landmark size={18} />
          </span>
          <span className="pub-brand__name">
            Lok<span>Setu</span> AI
          </span>
        </Link>

        <nav className="pub-nav" aria-label="Main navigation">
          <Link to="/">
            <Home size={16} />
            Home
          </Link>
          <Link to="/dashboard">
            <LayoutDashboard size={16} />
            Citizen Dashboard
          </Link>
          <Link to="/officer">
            <Users size={16} />
            Officer Dashboard
            <span className="pub-nav__demo">Demo area</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}

/* ------------------------------ Pieces ----------------------------------- */

function MetricCard({ icon, label, value, hint, tone }) {
  return (
    <article className={`pub-metric pub-metric--${tone}`}>
      <span className="pub-metric__icon">{icon}</span>
      <p className="pub-metric__value">{value}</p>
      <p className="pub-metric__label">{label}</p>
      <p className="pub-metric__hint">{hint}</p>
    </article>
  )
}

function SectionHead({ id, title, text }) {
  return (
    <div className="pub-section__head">
      <h2 id={id}>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  )
}

function EmptyNote({ children }) {
  return <p className="pub-empty">{children}</p>
}

// Donut drawn with a CSS conic-gradient. The legend beside it carries all the
// numbers, so the chart never relies on colour alone.
function StatusChart({ stages, total }) {
  let running = 0
  const parts = stages
    .filter((stage) => stage.value > 0)
    .map((stage) => {
      const start = (running / total) * 100
      running += stage.value
      const end = (running / total) * 100
      return `var(--seg-${stage.key}) ${start}% ${end}%`
    })

  const donutStyle =
    total > 0 ? { background: `conic-gradient(${parts.join(', ')})` } : undefined

  const summary = stages.map((s) => `${s.label}: ${s.value}`).join(', ')

  return (
    <div className="pub-status">
      <div
        className={`pub-donut ${total === 0 ? 'is-empty' : ''}`}
        style={donutStyle}
        role="img"
        aria-label={`Status distribution of ${total} applications. ${summary}.`}
      >
        <div className="pub-donut__hole">
          <strong>{total}</strong>
          <span>applications</span>
        </div>
      </div>

      <ul className="pub-legend">
        {stages.map((stage) => (
          <li key={stage.key}>
            <div className="pub-legend__row">
              <span className={`pub-swatch pub-swatch--${stage.key}`} aria-hidden="true" />
              <span className="pub-legend__label">{stage.label}</span>
              <span className="pub-legend__value">
                {stage.value}
                <small> ({pct(stage.value, total)}%)</small>
              </span>
            </div>
            <div className="pub-bar" aria-hidden="true">
              <span
                className={`pub-bar__fill pub-bar__fill--${stage.key}`}
                style={{ width: `${pct(stage.value, total)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ServiceRow({ row }) {
  const segments = [
    ['completed', row.completed, 'Completed'],
    ['ontrack', row.onTrack, 'On track'],
    ['overdue', row.overdue, 'Past expected date'],
    ['other', row.other, 'Date unavailable'],
  ]
  const label = segments
    .filter(([, value]) => value > 0)
    .map(([, value, name]) => `${name}: ${value}`)
    .join(', ')

  return (
    <li className="pub-service">
      <div className="pub-service__top">
        <h3>{row.service}</h3>
        <span className="pub-service__total">
          {row.total} {row.total === 1 ? 'application' : 'applications'}
        </span>
      </div>

      <div
        className="pub-stack"
        role="img"
        aria-label={`${row.service}. ${label || 'No applications'}.`}
      >
        {segments.map(([key, value]) =>
          value > 0 ? (
            <span
              key={key}
              className={`pub-stack__seg pub-stack__seg--${key}`}
              style={{ width: `${pct(value, row.total)}%` }}
            />
          ) : null,
        )}
      </div>

      <dl className="pub-service__nums">
        <div>
          <dt>Total</dt>
          <dd>{row.total}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{row.completed}</dd>
        </div>
        <div>
          <dt>Pending</dt>
          <dd>{row.pending}</dd>
        </div>
        <div>
          <dt>Past expected date</dt>
          <dd className={row.overdue > 0 ? 'is-flagged' : ''}>{row.overdue}</dd>
        </div>
      </dl>
    </li>
  )
}

/* -------------------------------- Page ----------------------------------- */

function TransparencyDashboard() {
  const [auditLog, setAuditLog] = useState(readAuditLog)
  const [refreshedAt, setRefreshedAt] = useState(() => new Date())

  // Re-read the shared Stage 9 data. A new array also makes the day counts
  // recalculate, so a refresh after midnight picks up the new date.
  const refresh = useCallback(() => {
    setAuditLog(readAuditLog())
    setRefreshedAt(new Date())
  }, [])

  useEffect(() => {
    // "storage" fires when ANOTHER tab changes localStorage.
    const onStorage = (event) => {
      // key === null means the whole storage was cleared.
      if (event.key === null || event.key === STORAGE_KEY) refresh()
    }
    // Refresh when the person comes back to this tab.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  // Everything below is derived from the sample data + the audit log.
  const data = useMemo(() => {
    const items = buildOfficerItems(sampleApplications, auditLog)
    const apps = items.map((item) => item.app)
    const summary = getAccountabilitySummary(apps) // engine: overdue / on track / completed
    const overview = getOfficerOverview(items) // stage counts
    const total = summary.total

    const stages = [
      { key: 'submitted', label: 'Submitted', value: overview.awaitingVerification },
      { key: 'verified', label: 'Documents Verified', value: overview.documentsVerified },
      { key: 'review', label: 'Under Review', value: overview.underReview },
      { key: 'issued', label: 'Issued', value: overview.completed },
    ]
    const staged = stages.reduce((sum, stage) => sum + stage.value, 0)

    // Services come from the data itself, in the order they first appear.
    const services = [...new Set(sampleApplications.map((app) => app.service))].map(
      (service) => {
        const group = items.filter((item) => item.app.service === service)
        const completed = group.filter(
          (i) => i.evaluation.status === ACCOUNTABILITY_STATUS.COMPLETED,
        ).length
        const onTrack = group.filter(
          (i) => i.evaluation.status === ACCOUNTABILITY_STATUS.ON_TRACK,
        ).length
        const overdue = group.filter(
          (i) => i.evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE,
        ).length
        return {
          service,
          total: group.length,
          completed,
          pending: group.length - completed,
          onTrack,
          overdue,
          other: group.length - completed - onTrack - overdue,
        }
      },
    )

    const attention = items.filter((item) => item.alerts.length > 0)
    const reasons = ATTENTION_REASONS.map((reason) => ({
      ...reason,
      count: attention.filter((item) =>
        item.alerts.some((alert) => alert.key === reason.key),
      ).length,
    }))

    const actionTypes = WORKFLOW_TRANSITIONS.map((transition) => ({
      key: transition.to,
      label: AUDIT_LABELS[transition.to] || transition.to,
      count: auditLog.filter(
        (entry) =>
          entry.previousStatus === transition.from && entry.newStatus === transition.to,
      ).length,
    }))

    return {
      total,
      completed: summary.completed,
      pending: total - summary.completed,
      onTrack: summary.onTrack,
      overdue: summary.overdue,
      overduePercentage: summary.overduePercentage,
      stages,
      unclassified: Math.max(total - staged, 0),
      services,
      attentionCount: attention.length,
      reasons,
      totalActions: auditLog.length,
      appsWithAction: new Set(auditLog.map((entry) => entry.applicationId)).size,
      actionTypes,
    }
  }, [auditLog])

  const refreshedText = refreshedAt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <div className="pub">
      <PublicHeader />

      <main className="pub-main">
        {/* Hero */}
        <section className="pub-hero">
          <div>
            <p className="pub-hero__eyebrow">LokSetu AI · Transparency portal</p>
            <h1>Public Accountability Dashboard</h1>
            <p className="pub-hero__sub">
              Transparent insights into public-service application processing.
            </p>
          </div>
          <div className="pub-hero__refresh">
            <button type="button" className="pub-btn" onClick={refresh}>
              <RefreshCw size={16} />
              Refresh data
            </button>
            <p role="status" aria-live="polite">
              Last refreshed at {refreshedText}
            </p>
          </div>
        </section>

        {/* Short disclosure at the top; full details are further down */}
        <p className="pub-banner" role="note">
          <Info size={18} />
          <span>
            <strong>Prototype with fictional data.</strong> Figures cover{' '}
            {data.total} sample {data.total === 1 ? 'application' : 'applications'},
            deadlines are illustrative and officer actions are simulated. No
            government database is connected. See the methodology section below.
          </span>
        </p>

        {/* 1. Overview */}
        <section className="pub-section" aria-labelledby="pub-overview">
          <SectionHead id="pub-overview" title="Overview" />
          <div className="pub-metrics">
            <MetricCard
              tone="navy"
              icon={<ClipboardList size={22} />}
              value={data.total}
              label="Total applications"
              hint="All sample applications"
            />
            <MetricCard
              tone="green"
              icon={<CheckCircle2 size={22} />}
              value={data.completed}
              label="Completed"
              hint="Status: Issued"
            />
            <MetricCard
              tone="saffron"
              icon={<Hourglass size={22} />}
              value={data.pending}
              label="Currently pending"
              hint="Not yet issued"
            />
            <MetricCard
              tone="red"
              icon={<AlertTriangle size={22} />}
              value={data.overdue}
              label="Past expected date"
              hint="Illustrative deadline passed"
            />
            <MetricCard
              tone="blue"
              icon={<Clock size={22} />}
              value={data.onTrack}
              label="On track"
              hint="Within illustrative deadline"
            />
            <MetricCard
              tone="navy"
              icon={<History size={22} />}
              value={data.totalActions}
              label="Recorded actions"
              hint="Simulated, stored locally"
            />
          </div>
        </section>

        {/* 3 + 4. Distribution and indicators */}
        <div className="pub-two">
          <section className="pub-card" aria-labelledby="pub-distribution">
            <SectionHead
              id="pub-distribution"
              title="Application status distribution"
              text="Where applications currently are in the processing workflow."
            />
            {data.total === 0 ? (
              <EmptyNote>No applications to show.</EmptyNote>
            ) : (
              <>
                <StatusChart stages={data.stages} total={data.total} />
                {data.unclassified > 0 && (
                  <p className="pub-note">
                    {data.unclassified} application(s) have a status outside this
                    workflow and are not shown in the chart.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="pub-card" aria-labelledby="pub-indicators">
            <SectionHead
              id="pub-indicators"
              title="Accountability indicators"
              text="Neutral counts. They show where an illustrative date has passed, not why."
            />

            <div className="pub-indicator">
              <div className="pub-indicator__row">
                <span>Applications past their illustrative expected completion date</span>
                <strong>{data.overdue}</strong>
              </div>
              <div className="pub-indicator__row">
                <span>Share of all applications currently past that date</span>
                <strong>{data.overduePercentage}%</strong>
              </div>
              <div
                className="pub-bar pub-bar--lg"
                role="progressbar"
                aria-label="Percentage of applications past their illustrative expected date"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={data.overduePercentage}
              >
                <span
                  className="pub-bar__fill pub-bar__fill--overdue"
                  style={{ width: `${data.overduePercentage}%` }}
                />
              </div>
            </div>

            <div className="pub-indicator">
              <div className="pub-indicator__row">
                <span>Applications requiring attention</span>
                <strong>{data.attentionCount}</strong>
              </div>
              <ul className="pub-reasons">
                {data.reasons.map((reason) => (
                  <li key={reason.key}>
                    <span>{reason.label}</span>
                    <b>{reason.count}</b>
                  </li>
                ))}
              </ul>
              <p className="pub-note">
                An application can appear under more than one reason, so these do not
                add up to the total.
              </p>
            </div>

            <div className="pub-indicator">
              <div className="pub-indicator__row">
                <span>Total administrative actions recorded</span>
                <strong>{data.totalActions}</strong>
              </div>
            </div>

            <p className="pub-neutral">
              <ShieldCheck size={16} />
              <span>
                Being past an illustrative expected date does not establish
                wrongdoing. Delays can have ordinary causes such as pending
                documents or workload.
              </span>
            </p>
          </section>
        </div>

        {/* 2. Services */}
        <section className="pub-section" aria-labelledby="pub-services">
          <SectionHead
            id="pub-services"
            title="Service-wise performance"
            text="Counts per service, using each application’s current simulated status."
          />
          {data.services.length === 0 ? (
            <EmptyNote>No services to show.</EmptyNote>
          ) : (
            <>
              <ul className="pub-services">
                {data.services.map((row) => (
                  <ServiceRow key={row.service} row={row} />
                ))}
              </ul>
              <ul className="pub-key" aria-label="Chart key">
                <li><span className="pub-swatch pub-swatch--completed" /> Completed</li>
                <li><span className="pub-swatch pub-swatch--ontrack" /> On track</li>
                <li><span className="pub-swatch pub-swatch--overdue" /> Past expected date</li>
                <li><span className="pub-swatch pub-swatch--other" /> Date unavailable</li>
              </ul>
            </>
          )}
        </section>

        {/* 5. Audit */}
        <section className="pub-section pub-card" aria-labelledby="pub-audit">
          <SectionHead
            id="pub-audit"
            title="Audit transparency"
            text="Aggregate counts only. No applicant details, application IDs or individual records are shown."
          />

          <div className="pub-audit">
            <div className="pub-audit__nums">
              <div>
                <p className="pub-audit__big">{data.totalActions}</p>
                <p>Recorded processing actions</p>
              </div>
              <div>
                <p className="pub-audit__big">{data.appsWithAction}</p>
                <p>
                  {data.appsWithAction === 1 ? 'Application' : 'Applications'} with at
                  least one recorded action
                </p>
              </div>
            </div>

            <div className="pub-audit__types">
              <h3>Actions by type</h3>
              {data.totalActions === 0 ? (
                <EmptyNote>
                  No processing actions have been recorded yet. Actions simulated on
                  the Officer Dashboard will appear here.
                </EmptyNote>
              ) : (
                <ul>
                  {data.actionTypes.map((type) => (
                    <li key={type.key}>
                      <div className="pub-legend__row">
                        <span className="pub-legend__label">{type.label}</span>
                        <span className="pub-legend__value">
                          {type.count}
                          <small> ({pct(type.count, data.totalActions)}%)</small>
                        </span>
                      </div>
                      <div className="pub-bar" aria-hidden="true">
                        <span
                          className="pub-bar__fill pub-bar__fill--action"
                          style={{ width: `${pct(type.count, data.totalActions)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* 8. Methodology */}
        <section className="pub-section pub-method" aria-labelledby="pub-method">
          <SectionHead id="pub-method" title="Methodology and disclosure" />
          <ul>
            <li>
              This dashboard uses <strong>fictional prototype data</strong>. It is not
              an official government report.
            </li>
            <li>
              Processing timelines are <strong>illustrative demo values</strong>, not
              official government deadlines.
            </li>
            <li>
              Statistics are calculated from the {data.total} sample{' '}
              {data.total === 1 ? 'application' : 'applications'} in this prototype.
              Nothing is hardcoded: every figure is recalculated whenever the data
              changes.
            </li>
            <li>
              “Past expected date”, “on track” and “completed” come from the same
              accountability engine used on the citizen and officer pages.
            </li>
            <li>
              Officer actions are <strong>simulated</strong> and update no real
              application.
            </li>
            <li>
              Audit history is stored <strong>locally in this browser</strong>. It is
              not encrypted, secure or tamper-proof, and it is not an official audit
              log. Anyone with access to the browser could change it.
            </li>
            <li>
              In this prototype the “public” figures come from the same browser as
              the Officer Dashboard. A real deployment would publish figures from a
              server.
            </li>
            <li>
              <strong>No government database is connected.</strong>
            </li>
            <li>
              Being past an expected date <strong>does not establish wrongdoing</strong>.
            </li>
            <li>
              No processing-time averages or historical trends are shown, because the
              sample data does not contain issue dates for completed applications.
              Only figures the data supports are calculated.
            </li>
          </ul>
        </section>
      </main>

      <footer className="pub-footer">
        <p>
          LokSetu AI · Prototype · Fictional data. Not an official Government of Odisha
          website.
        </p>
      </footer>
    </div>
  )
}

export default TransparencyDashboard