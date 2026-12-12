import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { formatDate } from '../services/sampleData.js'
import './DelayAlert.css'

/**
 * Prominent warning shown only when at least one application has passed its
 * expected completion date. Renders nothing otherwise.
 */
function DelayAlert({ delayedApplications, onView }) {
  if (delayedApplications.length === 0) return null

  const count = delayedApplications.length

  return (
    <section className="delay-alert" role="alert">
      <div className="delay-alert__head">
        <span className="delay-alert__icon">
          <AlertTriangle size={24} />
        </span>
        <div>
          <h2 className="delay-alert__title">
            {count === 1
              ? '1 application has crossed its processing deadline'
              : `${count} applications have crossed their processing deadlines`}
          </h2>
          <p className="delay-alert__text">
            These applications were not completed by the expected date. You can
            review the details or raise a grievance.
          </p>
        </div>
      </div>

      <ul className="delay-alert__list">
        {delayedApplications.map((app) => (
          <li key={app.id} className="delay-alert__item">
            <div>
              <p className="delay-alert__service">
                {app.service} <span>· {app.id}</span>
              </p>
              <p className="delay-alert__meta">
                Overdue by {app.delayDays} {app.delayDays === 1 ? 'day' : 'days'}{' '}
                (expected by {formatDate(app.expectedOn)})
              </p>
            </div>
            <div className="delay-alert__actions">
              <button
                className="delay-alert__btn delay-alert__btn--outline"
                onClick={() => onView(app)}
              >
                View details
              </button>
              <Link
                to="/grievances"
                className="delay-alert__btn delay-alert__btn--solid"
              >
                Raise grievance
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default DelayAlert