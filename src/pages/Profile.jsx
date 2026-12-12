import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  User,
  Mail,
  Phone,
  Pencil,
  Save,
  X,
  RotateCcw,
  FileText,
  CheckCircle2,
  Hourglass,
  AlertTriangle,
  Bell,
  FlaskConical,
  ChevronRight,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
  Info,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { currentUser, sampleApplications } from '../services/sampleData.js'
import { getAccountabilitySummary } from '../services/accountabilityEngine.js'
import './Profile.css'

/* ------------------------------ Constants -------------------------------- */

const PROFILE_KEY = 'loksetu.profile.v1'
const PREFS_KEY = 'loksetu.profile.prefs.v1'

const DEFAULT_PREFS = {
  statusUpdates: true,
  grievanceUpdates: true,
  serviceNotices: true,
}

const PREF_OPTIONS = [
  {
    key: 'statusUpdates',
    title: 'Application status updates',
    text: 'Simulated alerts when an application changes stage.',
  },
  {
    key: 'grievanceUpdates',
    title: 'Grievance updates',
    text: 'Simulated alerts when a grievance status changes.',
  },
  {
    key: 'serviceNotices',
    title: 'Important service notifications',
    text: 'Simulated notices about new or changed services.',
  },
]

const QUICK_LINKS = [
  {
    to: '/applications',
    title: 'My Applications',
    text: 'Track every application and see its deadline.',
    icon: FileText,
  },
  {
    to: '/grievances',
    title: 'My Grievances',
    text: 'Raise a grievance or follow its history.',
    icon: MessageSquareWarning,
  },
  {
    to: '/dashboard',
    title: 'Citizen Dashboard',
    text: 'Back to your overview and next actions.',
    icon: LayoutDashboard,
  },
]

const DEMO_DETAILS = {
  name: currentUser.name,
  email: currentUser.email,
  phone: currentUser.phone,
}

/* ---------------------- localStorage (always in try/catch) ---------------------- */

function readProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY))
    if (!saved || typeof saved !== 'object') return DEMO_DETAILS
    return {
      name: typeof saved.name === 'string' && saved.name.trim() ? saved.name : DEMO_DETAILS.name,
      email: typeof saved.email === 'string' && saved.email.trim() ? saved.email : DEMO_DETAILS.email,
      phone: typeof saved.phone === 'string' && saved.phone.trim() ? saved.phone : DEMO_DETAILS.phone,
    }
  } catch {
    return DEMO_DETAILS
  }
}

function readPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY))
    if (!saved || typeof saved !== 'object') return DEFAULT_PREFS
    const prefs = { ...DEFAULT_PREFS }
    Object.keys(DEFAULT_PREFS).forEach((key) => {
      if (typeof saved[key] === 'boolean') prefs[key] = saved[key]
    })
    return prefs
  } catch {
    return DEFAULT_PREFS
  }
}

// Returns true if the write worked.
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

/* ------------------------------ Validation -------------------------------- */

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// The demo phone number is masked (for example 98XXXXXX21), so an unchanged
// demo value is accepted. Any new value must be a real-looking 10-digit number.
function validate(values) {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()

  if (!name) errors.name = 'Please enter your name.'
  else if (name.length < 2) errors.name = 'Please enter at least 2 characters.'
  else if (!NAME_PATTERN.test(name)) {
    errors.name = 'Use letters only. Spaces, dots and hyphens are allowed.'
  }

  if (!email) errors.email = 'Please enter an email address.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'

  if (!phone) errors.phone = 'Please enter a phone number.'
  else if (phone !== DEMO_DETAILS.phone) {
    const digits = phone.replace(/[\s-]/g, '').replace(/^\+91/, '')
    if (!/^[6-9]\d{9}$/.test(digits)) {
      errors.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'
    }
  }
  return errors
}

function getInitials(name) {
  const letters = String(name)
    .split(' ')
    .filter(Boolean)
    .map((part) => Array.from(part)[0])
    .join('')
  return Array.from(letters).slice(0, 2).join('').toUpperCase() || '?'
}

/* -------------------------------- Page ----------------------------------- */

function Profile() {
  const [profile, setProfile] = useState(readProfile)
  const [prefs, setPrefs] = useState(readPrefs)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(profile)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState(null) // { type, text }
  const nameRef = useRef(null)

  // Figures come from the same engine and sample data as the other pages.
  const summary = useMemo(() => getAccountabilitySummary(sampleApplications), [])
  const pending = summary.total - summary.completed

  useEffect(() => {
    if (editing) nameRef.current?.focus()
  }, [editing])

  const startEdit = () => {
    setDraft(profile)
    setErrors({})
    setNotice(null)
    setEditing(true)
  }

  const cancelEdit = () => {
    setEditing(false)
    setErrors({})
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setDraft((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
  }

  const handleSave = (e) => {
    e.preventDefault()
    const found = validate(draft)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const clean = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    }
    const saved = writeStorage(PROFILE_KEY, clean)
    setProfile(clean)
    setEditing(false)
    setNotice(
      saved
        ? { type: 'success', text: 'Profile saved on this device. It is not sent anywhere.' }
        : {
            type: 'warning',
            text: 'Profile updated for this session only. Your browser did not allow saving.',
          },
    )
  }

  const handleReset = () => {
    removeStorage(PROFILE_KEY)
    setProfile(DEMO_DETAILS)
    setDraft(DEMO_DETAILS)
    setErrors({})
    setEditing(false)
    setNotice({ type: 'success', text: 'Demo details restored.' })
  }

  const togglePref = (key) => {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    const saved = writeStorage(PREFS_KEY, next)
    if (!saved) {
      setNotice({
        type: 'warning',
        text: 'Preference changed for this session only. Your browser did not allow saving.',
      })
    }
  }

  const isCustom = profile.name !== DEMO_DETAILS.name ||
    profile.email !== DEMO_DETAILS.email ||
    profile.phone !== DEMO_DETAILS.phone

  const fields = [
    { name: 'name', label: 'Full name', icon: User, type: 'text', autoComplete: 'name' },
    { name: 'email', label: 'Email address', icon: Mail, type: 'email', autoComplete: 'email' },
    { name: 'phone', label: 'Phone number', icon: Phone, type: 'tel', autoComplete: 'tel' },
  ]

  return (
    <DashboardLayout title="Profile">
      {/* Hero */}
      <section className="prof-hero" aria-labelledby="prof-hero-title">
        <span className="prof-avatar" aria-hidden="true">
          {getInitials(profile.name)}
        </span>

        <div className="prof-hero__body">
          <span className="prof-badge">
            <FlaskConical size={14} />
            Demo Account
          </span>
          <h2 id="prof-hero-title" className="prof-hero__title">
            Your Citizen Profile
          </h2>
          <p className="prof-hero__name">{profile.name}</p>
          <ul className="prof-hero__contact">
            <li>
              <Mail size={16} />
              <span>{profile.email}</span>
            </li>
            <li>
              <Phone size={16} />
              <span>{profile.phone}</span>
            </li>
          </ul>
        </div>
      </section>

      {notice && (
        <div
          className={`prof-notice prof-notice--${notice.type}`}
          role={notice.type === 'warning' ? 'alert' : 'status'}
        >
          {notice.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <p>{notice.text}</p>
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Overview */}
      <section className="prof-section" aria-labelledby="prof-overview-title">
        <h2 id="prof-overview-title" className="prof-heading">
          Account overview
        </h2>
        <div className="prof-stats">
          <article className="prof-stat prof-stat--navy">
            <span className="prof-stat__icon">
              <FileText size={22} />
            </span>
            <p className="prof-stat__value">{summary.total}</p>
            <p className="prof-stat__label">Total applications</p>
          </article>
          <article className="prof-stat prof-stat--green">
            <span className="prof-stat__icon">
              <CheckCircle2 size={22} />
            </span>
            <p className="prof-stat__value">{summary.completed}</p>
            <p className="prof-stat__label">Completed</p>
            <p className="prof-stat__hint">Certificate issued</p>
          </article>
          <article className="prof-stat prof-stat--saffron">
            <span className="prof-stat__icon">
              <Hourglass size={22} />
            </span>
            <p className="prof-stat__value">{pending}</p>
            <p className="prof-stat__label">Pending</p>
            <p className="prof-stat__hint">
              {summary.overdue > 0
                ? `${summary.overdue} past illustrative expected date`
                : 'All within illustrative dates'}
            </p>
          </article>
        </div>
        <p className="prof-footnote">
          Counts come from fictional sample applications. Deadlines are illustrative demo values.
        </p>
      </section>

      <div className="prof-two">
        {/* Personal information */}
        <section className="prof-card" aria-labelledby="prof-info-title">
          <div className="prof-card__head">
            <h2 id="prof-info-title" className="prof-heading prof-heading--tight">
              Personal information
            </h2>
            {!editing && (
              <button type="button" className="prof-btn prof-btn--outline" onClick={startEdit}>
                <Pencil size={16} />
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <form className="prof-form" onSubmit={handleSave} noValidate>
              <p className="prof-warn">
                <Info size={15} />
                Please use fictional details. They are stored only in this browser.
              </p>

              {fields.map(({ name, label, icon: Icon, type, autoComplete }) => (
                <div className="prof-field" key={name}>
                  <label htmlFor={`prof-${name}`}>{label}</label>
                  <div className="prof-input">
                    <Icon size={18} />
                    <input
                      ref={name === 'name' ? nameRef : undefined}
                      id={`prof-${name}`}
                      name={name}
                      type={type}
                      value={draft[name]}
                      onChange={handleChange}
                      autoComplete={autoComplete}
                      maxLength={80}
                      aria-invalid={errors[name] ? 'true' : 'false'}
                      aria-describedby={errors[name] ? `prof-${name}-error` : undefined}
                    />
                  </div>
                  {errors[name] && (
                    <p id={`prof-${name}-error`} className="prof-error" role="alert">
                      {errors[name]}
                    </p>
                  )}
                </div>
              ))}

              <div className="prof-actions">
                <button type="submit" className="prof-btn prof-btn--primary">
                  <Save size={16} />
                  Save changes
                </button>
                <button type="button" className="prof-btn prof-btn--outline" onClick={cancelEdit}>
                  <X size={16} />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className="prof-details">
                {fields.map(({ name, label, icon: Icon }) => (
                  <div key={name}>
                    <dt>
                      <Icon size={16} />
                      {label}
                    </dt>
                    <dd>{profile[name]}</dd>
                  </div>
                ))}
              </dl>
              {isCustom && (
                <button type="button" className="prof-link" onClick={handleReset}>
                  <RotateCcw size={14} />
                  Reset to demo details
                </button>
              )}
            </>
          )}
        </section>

        {/* Notification preferences */}
        <section className="prof-card" aria-labelledby="prof-pref-title">
          <h2 id="prof-pref-title" className="prof-heading prof-heading--tight">
            <Bell size={20} />
            Notification preferences
          </h2>
          <p className="prof-simulated">
            Simulated prototype preferences. No real notifications are ever sent.
          </p>

          <ul className="prof-prefs">
            {PREF_OPTIONS.map(({ key, title, text }) => (
              <li key={key}>
                <div className="prof-pref__text">
                  <span id={`pref-${key}`} className="prof-pref__title">
                    {title}
                  </span>
                  <span className="prof-pref__desc">{text}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[key]}
                  aria-labelledby={`pref-${key}`}
                  className={`prof-switch ${prefs[key] ? 'is-on' : ''}`}
                  onClick={() => togglePref(key)}
                >
                  <span className="prof-switch__knob" />
                  <span className="prof-sr-only">{prefs[key] ? 'On' : 'Off'}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="prof-footnote">Saved on this device automatically.</p>
        </section>
      </div>

      {/* Quick access */}
      <section className="prof-section" aria-labelledby="prof-quick-title">
        <h2 id="prof-quick-title" className="prof-heading">
          Quick access
        </h2>
        <div className="prof-links">
          {QUICK_LINKS.map(({ to, title, text, icon: Icon }) => (
            <Link key={to} to={to} className="prof-link-card">
              <span className="prof-link-card__icon">
                <Icon size={22} />
              </span>
              <span className="prof-link-card__body">
                <span className="prof-link-card__title">{title}</span>
                <span className="prof-link-card__text">{text}</span>
              </span>
              <ChevronRight size={18} className="prof-link-card__arrow" />
            </Link>
          ))}
        </div>
      </section>

      {/* Privacy and demo information */}
      <section className="prof-demo" aria-labelledby="prof-demo-title">
        <ShieldCheck size={24} className="prof-demo__icon" />
        <div>
          <h2 id="prof-demo-title">About this demonstration account</h2>
          <ul>
            <li>This is a demo account. The details shown are fictional.</li>
            <li>
              Anything you edit here is stored locally in this browser. It is not encrypted and
              is not sent to any server.
            </li>
            <li>
              There is no secure sign-in, and LokSetu AI is not connected to any government
              system. Please do not enter real personal details.
            </li>
            <li>Clearing your browser data removes the saved profile and preferences.</li>
          </ul>
        </div>
      </section>
    </DashboardLayout>
  )
}

export default Profile