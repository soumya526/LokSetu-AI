import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Landmark, Menu, X } from 'lucide-react'
import Button from './Button.jsx'
import './Navbar.css'

const NAV_LINKS = [
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'About', href: '/#about' },
]

function Navbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand" onClick={close}>
          <span className="navbar__logo">
            <Landmark size={20} />
          </span>
          <span className="navbar__name">
            Lok<span>Setu</span> AI
          </span>
        </Link>

        <button
          className="navbar__toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>

        <nav className={`navbar__menu ${open ? 'is-open' : ''}`}>
          <ul className="navbar__links">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} onClick={close}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <Button to="/dashboard" size="md" onClick={close}>
            Get Started
          </Button>
        </nav>
      </div>
    </header>
  )
}

export default Navbar