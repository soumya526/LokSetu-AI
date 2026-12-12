import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Hourglass,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Info,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import StatCard from '../components/StatCard.jsx'
import DelayAlert from '../components/DelayAlert.jsx'
import QuickActions from '../components/QuickActions.jsx'
import ApplicationTable from '../components/ApplicationTable.jsx'
import ApplicationDetailsModal from '../components/ApplicationDetailsModal.jsx'
import {
  currentUser,
  sampleApplications,
  formatDate,
} from '../services/sampleData.js'
import {
  evaluateApplication,
  getNextAction,
  getAccountabilitySummary,
  ACCOUNTABILITY_STATUS,
} from '../services/accountabilityEngine.js'
import './CitizenDashboard.css'

function CitizenDashboard() {
  const [selected, setSelected] = useState(null)

  // Statistics come entirely from the accountability engine.
  const summary = useMemo(() => getAccountabilitySummary(sampleApplications), [])

  // Every application evaluated by the engine (not the precomputed isDelayed).
  const overdueItems = useMemo(
    () =>
      sampleApplications
        .map((app) => ({ app, evaluation: evaluateApplication(app) }))
        .filter(
          ({ evaluation }) => evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE,
        )
        .sort((a, b) => b.evaluation.daysOverdue - a.evaluation.daysOverdue), // most overdue first
    [],
  )

  // List for the existing DelayAlert component, using the engine's day count.
  const delayedForAlert = useMemo(
    () =>
      overdueItems.map(({ app, evaluation }) => ({
        ...app,
        delayDays: evaluation.daysOverdue,
      })),
    [overdueItems],
  )

  // The most overdue application drives the recommendation (or null).
  const focus = useMemo(() => {
    if (overdueItems.length === 0) return null
    const { app, evaluation } = overdueItems[0]
    return { app, evaluation, nextAction: getNextAction(app) }
  }, [overdueItems])

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const firstName = currentUser.name.split(' ')[0]

  return (
    <DashboardLayout title="Dashboard">
      {/* Welcome */}
      <section className="welcome">
        <div>
          <h2 className="welcome__title">Namaskar, {firstName}</h2>
          <p className="welcome__text">
            Here is an overview of your public service applications.
          </p>
        </div>
        <p className="welcome__date">{today}</p>
      </section>

      {/* Delay alert */}
      <DelayAlert delayedApplications={delayedForAlert} onView={setSelected} />

      {/* Stats (from the accountability engine) */}
      <section className="stats-grid" aria-label="Application summary">
        <StatCard
          icon={<FileText size={26} />}
          label="Total applications"
          value={summary.total}
          hint={
            summary.unknown > 0
              ? `${summary.unknown} without a valid deadline`
              : undefined
          }
          tone="navy"
        />
        <StatCard
          icon={<CheckCircle2 size={26} />}
          label="Completed"
          value={summary.completed}
          hint="Certificate issued"
          tone="green"
        />
        <StatCard
          icon={<Hourglass size={26} />}
          label="On track"
          value={summary.onTrack}
          hint="Within expected date"
          tone="saffron"
        />
        <StatCard
          icon={<AlertTriangle size={26} />}
          label="Overdue"
          value={summary.overdue}
          hint={`${summary.overduePercentage}% of all applications`}
          tone="red"
        />
      </section>
      <p className="dash-footnote dash-footnote--stats">
        <Info size={14} />
        Deadlines are illustrative demo values, not official government timelines.
        Being overdue does not by itself indicate wrongdoing.
      </p>

      {/* Recommended next action */}
      <section className="dash-section" aria-labelledby="next-action-title">
        <h2 id="next-action-title" className="dash-heading">
          Recommended next action
        </h2>

        {focus ? (
          <article className="next-action">
            <div className="next-action__head">
              <span className="next-action__icon">
                <Lightbulb size={22} />
              </span>
              <div className="next-action__meta">
                <p className="next-action__service">{focus.app.service}</p>
                <p className="next-action__id">{focus.app.id}</p>
              </div>
              <span className="next-action__badge">
                {focus.evaluation.daysOverdue}{' '}
                {focus.evaluation.daysOverdue === 1 ? 'day' : 'days'} past expected date
              </span>
            </div>

            <p className="next-action__expected">
              Expected by {formatDate(focus.evaluation.expectedOn)} (illustrative demo
              deadline)
            </p>

            <h3 className="next-action__title">{focus.nextAction.title}</h3>
            <p className="next-action__text">{focus.nextAction.description}</p>

            <div className="next-action__actions">
              {focus.nextAction.actions.map((action, index) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`next-action__btn ${
                    index === 0
                      ? 'next-action__btn--outline'
                      : 'next-action__btn--solid'
                  }`}
                >
                  {action.label}
                </Link>
              ))}
            </div>

            {overdueItems.length > 1 && (
              <p className="next-action__more">
                Showing the most overdue of {overdueItems.length} overdue
                applications.
              </p>
            )}
          </article>
        ) : (
          <article className="next-action next-action--clear">
            <span className="next-action__icon next-action__icon--ok">
              <CheckCircle2 size={22} />
            </span>
            <div>
              <h3 className="next-action__title">No overdue applications</h3>
              <p className="next-action__text">
                Nothing needs your attention right now. You can keep monitoring your
                applications from time to time.
              </p>
              <div className="next-action__actions">
                <Link
                  to="/applications"
                  className="next-action__btn next-action__btn--outline"
                >
                  Track applications
                </Link>
              </div>
            </div>
          </article>
        )}
      </section>

      {/* Quick actions */}
      <QuickActions />

      {/* Applications */}
      <section className="dash-section" aria-labelledby="applications-title">
        <h2 id="applications-title" className="dash-heading">
          Your applications
        </h2>
        <ApplicationTable applications={sampleApplications} onView={setSelected} />
        <p className="dash-footnote">
          Sample data for demonstration only. Not connected to any government system.
        </p>
      </section>

      {selected && (
        <ApplicationDetailsModal
          application={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </DashboardLayout>
  )
}

export default CitizenDashboard