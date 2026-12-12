import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, Users, Briefcase, BarChart3, ChevronDown } from 'lucide-react'
import './PortalNavigation.css'

// "paths" lists every route that belongs to a portal, so nested citizen pages
// still highlight the Citizen Portal.
const PORTALS = [
  { key: 'home', label: 'Home', to: '/', icon: Home, paths: ['/'], exact: true },
  {
    key: 'citizen',
    label: 'Citizen Portal',
    to: '/dashboard',
    icon: Users,
    paths: ['/dashboard', '/applications', '/apply', '/assistant', '/grievances', '/profile'],
  },
  { key: 'officer', label: 'Officer Portal', to: '/officer', icon: Briefcase, paths: ['/officer'], badge: 'DEMO' },
  { key: 'public', label: 'Public Transparency', to: '/transparency', icon: BarChart3, paths: ['/transparency'] },
]

function isActive(portal, pathname) {
  if (portal.exact) return pathname === '/'
  return portal.paths.some((base) => pathname === base || pathname.startsWith(`${base}/`))
}

function PortalNavigation() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const current = PORTALS.find((portal) => isActive(portal, pathname))

  // Close the mobile menu after navigating, and on Escape.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="portal-nav">
      <div className="portal-nav__inner">
        <span className="portal-nav__label">LokSetu AI</span>

        <button
          type="button"
          className="portal-nav__toggle"
          aria-expanded={open}
          aria-controls="portal-nav-links"
          onClick={() => setOpen((value) => !value)}
        >
          <span>{current ? current.label : 'Portals'}</span>
          <ChevronDown size={16} className={open ? 'is-flipped' : ''} />
        </button>

        <nav
          id="portal-nav-links"
          className={`portal-nav__links ${open ? 'is-open' : ''}`}
          aria-label="LokSetu AI portals"
        >
          <ul>
            {PORTALS.map((portal) => {
              const active = isActive(portal, pathname)
              const Icon = portal.icon
              return (
                <li key={portal.key}>
                  <Link
                    to={portal.to}
                    className={`portal-nav__link ${active ? 'is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon size={16} />
                    <span>{portal.label}</span>
                    {portal.badge && (
                      <span
                        className="portal-nav__badge"
                        title="Simulated area: no real officer login"
                      >
                        {portal.badge}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </div>
  )
}

export default PortalNavigation