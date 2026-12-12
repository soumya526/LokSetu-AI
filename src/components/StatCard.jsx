import './StatCard.css'

/**
 * tone: 'navy' | 'saffron' | 'green' | 'red'
 */
function StatCard({ icon, label, value, hint, tone = 'navy' }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__icon">{icon}</div>
      <div>
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{value}</p>
        {hint && <p className="stat-card__hint">{hint}</p>}
      </div>
    </article>
  )
}

export default StatCard