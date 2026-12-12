import { NavLink, Link } from 'react-router-dom'
import {
  Landmark,
  LayoutDashboard,
  FileText,
  Bot,
  MessageSquareWarning,
  User,
  Home,
  X,
} from 'lucide-react'
import './Sidebar.css'

const MENU_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Applications', to: '/applications', icon: FileText },
  { label: 'AI Assistant', to: '/assistant', icon: Bot },
  { label: 'Grievances', to: '/grievances', icon: MessageSquareWarning },
  { label: 'Profile', to: '/profile', icon: User },
]

/**
 * Props:
 *  - isOpen: controls the slide-in drawer on mobile
 *  - onClose: called when a link, the close button or the overlay is clicked
 */
function Sidebar({ isOpen, onClose }) {
  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`}>
        <div className="sidebar__head">
          <Link to="/" className="sidebar__brand" onClick={onClose}>
            <span className="sidebar__logo">
              <Landmark size={20} />
            </span>
            <span className="sidebar__name">
              Lok<span>Setu</span> AI
            </span>
          </Link>
          <button
            className="sidebar__close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Citizen navigation">
          <p className="sidebar__section">Citizen Services</p>
          <ul>
            {MENU_ITEMS.map(({ label, to, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <Icon size={19} />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__foot">
          <Link to="/" className="sidebar__link" onClick={onClose}>
            <Home size={19} />
            <span>Back to Home</span>
          </Link>
        </div>
      </aside>
    </>
  )
}

export default Sidebar