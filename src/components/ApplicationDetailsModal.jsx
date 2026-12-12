import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { X, CheckCircle2, Clock } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import { STATUS_STEPS, formatDate } from '../services/sampleData.js'
import './ApplicationDetailsModal.css'

function ApplicationDetailsModal({ application, onClose }) {
  // Close with the Escape key
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!application) return null

  const currentIndex = STATUS_STEPS.indexOf(application.status)

  const stepState = (index) => {
    if (index < currentIndex) return 'done'
    if (index === currentIndex) return application.isCompleted ? 'done' : 'current'
    return 'pending'
  }

  const details = [
    ['Application ID', application.id],
    ['Service', application.service],
    ['Handling office', application.office],
    ['Submitted on', formatDate(application.submittedOn)],
    ['Expected by', formatDate(application.expectedOn)],
    ['Configured timeline', `${application.slaDays} days`],
  ]

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 id="modal-title" className="modal__title">
              {application.service}
            </h2>
            <StatusBadge status={application.status} isDelayed={application.isDelayed} />
          </div>
          <button className="modal__close" aria-label="Close" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        {application.isDelayed && (
          <p className="modal__warning">
            This application is overdue by {application.delayDays}{' '}
            {application.delayDays === 1 ? 'day' : 'days'}. You may raise a grievance.
          </p>
        )}

        {!application.isCompleted && !application.isDelayed && (
          <p className="modal__note">
            On track: {application.daysLeft}{' '}
            {application.daysLeft === 1 ? 'day' : 'days'} left before the expected
            completion date.
          </p>
        )}

        <dl className="modal__details">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="modal__subtitle">Progress</h3>
        <ol className="modal__steps">
          {STATUS_STEPS.map((step, index) => {
            const state = stepState(index)
            return (
              <li key={step} className={`modal__step is-${state}`}>
                <span className="modal__step-icon">
                  {state === 'done' && <CheckCircle2 size={20} />}
                  {state === 'current' && <Clock size={20} />}
                  {state === 'pending' && <span className="modal__dot" />}
                </span>
                {step}
              </li>
            )
          })}
        </ol>

        <div className="modal__actions">
          {application.isDelayed && (
            <Link to="/grievances" className="modal__btn modal__btn--danger">
              Raise grievance
            </Link>
          )}
          <button className="modal__btn modal__btn--outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default ApplicationDetailsModal