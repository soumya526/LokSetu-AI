import { Eye } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import { formatDate } from '../services/sampleData.js'
import './ApplicationTable.css'

/**
 * Props:
 *  - applications: array from sampleData
 *  - onView(application): called when "View Details" is clicked
 * On small screens each row turns into a stacked card (see the CSS).
 */
function ApplicationTable({ applications, onView }) {
  return (
    <div className="app-table-wrap">
      <table className="app-table">
        <thead>
          <tr>
            <th>Application ID</th>
            <th>Service</th>
            <th>Submitted</th>
            <th>Status</th>
            <th>Expected completion</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app.id} className={app.isDelayed ? 'is-delayed' : ''}>
              <td data-label="Application ID" className="app-table__id">
                {app.id}
              </td>
              <td data-label="Service">{app.service}</td>
              <td data-label="Submitted">{formatDate(app.submittedOn)}</td>
              <td data-label="Status">
                <StatusBadge status={app.status} isDelayed={app.isDelayed} />
              </td>
              <td data-label="Expected by">
                <span>{formatDate(app.expectedOn)}</span>
                {app.isDelayed && (
                  <span className="app-table__overdue">
                    Overdue by {app.delayDays} {app.delayDays === 1 ? 'day' : 'days'}
                  </span>
                )}
              </td>
              <td className="app-table__action">
                <button className="app-table__btn" onClick={() => onView(app)}>
                  <Eye size={16} />
                  View Details
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ApplicationTable