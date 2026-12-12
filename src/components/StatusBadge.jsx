import './StatusBadge.css'

/** Shows the current stage, plus a red "Delayed" tag when past the deadline. */
function StatusBadge({ status, isDelayed = false }) {
  const tone = status === 'Issued' ? 'success' : 'info'

  return (
    <span className="status-group">
      <span className={`status-badge status-badge--${tone}`}>{status}</span>
      {isDelayed && (
        <span className="status-badge status-badge--danger">Delayed</span>
      )}
    </span>
  )
}

export default StatusBadge