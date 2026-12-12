import { useState } from 'react'
import { Menu } from 'lucide-react'
import Sidebar from './Sidebar.jsx'
import { currentUser } from '../services/sampleData.js'
import './DashboardLayout.css'

/**
 * Shared shell for every citizen screen: sidebar + top bar + content area.
 * The portal navigation is provided by the layout route in App.jsx.
 */
function DashboardLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const initials = currentUser.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)

  return (
    <div className="dash">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="dash__main">
        <header className="dash__topbar">
          <button
            className="dash__menu"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>

          <h1 className="dash__title">{title}</h1>

          <div className="dash__user">
            <span className="dash__avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="dash__user-name">{currentUser.name}</span>
          </div>
        </header>

        <main className="dash__content">{children}</main>
      </div>
    </div>
  )
}

export default DashboardLayout