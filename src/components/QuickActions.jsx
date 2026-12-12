import { Link } from 'react-router-dom'
import {
  FilePlus,
  Search,
  Bot,
  MessageSquareWarning,
  ChevronRight,
} from 'lucide-react'
import './QuickActions.css'

const ACTIONS = [
  {
    label: 'Apply for a service',
    description: 'Start a new application',
    to: '/apply',
    icon: FilePlus,
  },
  {
    label: 'Track application',
    description: 'See status of each request',
    to: '/applications',
    icon: Search,
  },
  {
    label: 'Ask AI Assistant',
    description: 'Get help in plain language',
    to: '/assistant',
    icon: Bot,
  },
  {
    label: 'Raise a grievance',
    description: 'Report a delay or issue',
    to: '/grievances',
    icon: MessageSquareWarning,
  },
]

function QuickActions() {
  return (
    <section className="quick-actions" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title" className="dash-heading">
        Quick actions
      </h2>
      <div className="quick-actions__grid">
        {ACTIONS.map(({ label, description, to, icon: Icon }) => (
          <Link key={to} to={to} className="quick-action">
            <span className="quick-action__icon">
              <Icon size={22} />
            </span>
            <span className="quick-action__body">
              <span className="quick-action__label">{label}</span>
              <span className="quick-action__desc">{description}</span>
            </span>
            <ChevronRight size={18} className="quick-action__arrow" />
          </Link>
        ))}
      </div>
    </section>
  )
}

export default QuickActions