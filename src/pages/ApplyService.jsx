import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FilePlus,
  Wifi,
  WifiOff,
  Save,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
  ListChecks,
  Send,
  X,
  Clock,
  FileText,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import './ApplyService.css'

/* ------------------------------ Constants -------------------------------- */

const STORAGE_KEY = 'loksetu.applyDraft.income.v1'
const AUTOSAVE_DELAY_MS = 1200

const EMPTY_FORM = {
  fullName: '',
  guardianName: '',
  dob: '',
  mobile: '',
  district: '',
  tahasil: '',
  village: '',
  purpose: '',
  annualIncome: '',
  address: '',
}

// Form groups. Used for the progress indicator.
const SECTIONS = [
  {
    id: 'personal',
    title: 'Applicant details',
    fields: ['fullName', 'guardianName', 'dob', 'mobile'],
  },
  {
    id: 'location',
    title: 'Location and address',
    fields: ['district', 'tahasil', 'village', 'address'],
  },
  {
    id: 'certificate',
    title: 'Certificate details',
    fields: ['purpose', 'annualIncome'],
  },
]

const FIELD_ORDER = SECTIONS.flatMap((section) => section.fields)

// Prototype list. Verify against official sources before real use.
const DISTRICTS = [
  'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh',
  'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur',
  'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara',
  'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj',
  'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur',
  'Subarnapur', 'Sundargarh',
]

const PURPOSES = [
  'Scholarship or education',
  'Fee concession',
  'Government welfare scheme',
  'Bank loan',
  'Other',
]

// Illustrative only. Must be checked against official requirements.
const CHECKLIST = [
  {
    title: 'Identity proof',
    text: 'A valid photo identity document of the applicant.',
  },
  {
    title: 'Address proof',
    text: 'A document that shows the applicant’s current address.',
  },
  {
    title: 'Income proof',
    text: 'A document or declaration that supports the stated family income.',
  },
  {
    title: 'Passport-size photograph',
    text: 'A recent photograph of the applicant.',
  },
]

const HINTS = {
  fullName: 'Write your name as it should appear on the certificate.',
  guardianName: 'Your father’s or mother’s name.',
  mobile: '10-digit mobile number. Digits only.',
  tahasil: 'Type your tahasil. A tahasil list is not included in this prototype.',
  village: 'Village name, or ward number or name.',
  annualIncome: 'Total yearly income of your whole family, in rupees. Digits only.',
  address: 'House or locality, post office and PIN code.',
}

// Letters from any script (including Odia), spaces, dots, apostrophes, hyphens.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u

/* ------------------------------ Helpers ---------------------------------- */

function todayISO() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function formatSavedAt(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'earlier'
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function isFormEmpty(data) {
  return Object.values(data).every((value) => String(value).trim() === '')
}

/** Returns an error message for one field, or '' if the value is fine. */
function validateField(name, rawValue) {
  const value = String(rawValue ?? '').trim()

  switch (name) {
    case 'fullName':
    case 'guardianName': {
      const label = name === 'fullName' ? 'your full name' : 'your father’s or mother’s name'
      if (!value) return `Please enter ${label}.`
      if (value.length < 2) return 'Please enter at least 2 characters.'
      if (!NAME_PATTERN.test(value)) {
        return 'Use letters only. Spaces, dots and hyphens are allowed.'
      }
      return ''
    }

    case 'dob': {
      if (!value) return 'Please enter your date of birth.'
      const dob = new Date(`${value}T00:00:00`)
      if (Number.isNaN(dob.getTime())) return 'Please enter a valid date.'
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (dob > today) return 'Date of birth cannot be in the future.'
      const oldest = new Date(today)
      oldest.setFullYear(oldest.getFullYear() - 120)
      if (dob < oldest) return 'Please check the year of birth.'
      return ''
    }

    case 'mobile':
      if (!value) return 'Please enter your mobile number.'
      if (!/^[6-9]\d{9}$/.test(value)) {
        return 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'
      }
      return ''

    case 'district':
      return value ? '' : 'Please select your district.'

    case 'tahasil':
      if (!value) return 'Please enter your tahasil.'
      return value.length < 2 ? 'Please enter at least 2 characters.' : ''

    case 'village':
      if (!value) return 'Please enter your village or ward.'
      return value.length < 2 ? 'Please enter at least 2 characters.' : ''

    case 'purpose':
      return value ? '' : 'Please select the purpose of the certificate.'

    case 'annualIncome':
      if (!value) return 'Please enter the annual family income.'
      if (!/^\d+$/.test(value)) return 'Use digits only, in whole rupees.'
      return ''

    case 'address':
      if (!value) return 'Please enter your address.'
      return value.length < 10 ? 'Please enter at least 10 characters.' : ''

    default:
      return ''
  }
}

/* ---------------------- localStorage (always in try/catch) ---------------------- */

function readDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return null

    // Keep only known fields, and only if they are strings.
    const data = { ...EMPTY_FORM }
    Object.keys(EMPTY_FORM).forEach((key) => {
      if (typeof parsed.data[key] === 'string') data[key] = parsed.data[key]
    })

    const savedAt =
      typeof parsed.savedAt === 'string' && !Number.isNaN(Date.parse(parsed.savedAt))
        ? parsed.savedAt
        : null

    return { data, savedAt }
  } catch {
    return null
  }
}

/** Returns the saved-at timestamp, or null if saving failed. */
function writeDraft(data) {
  try {
    const savedAt = new Date().toISOString()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, savedAt }))
    return savedAt
  } catch {
    return null
  }
}

/** Returns true if the draft was removed (or storage was unavailable anyway). */
function removeDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

/* ----------------------------- Field wrapper ----------------------------- */

// Label + control + hint or error. The input itself is passed as children.
function Field({ name, label, error, hint, full = false, children }) {
  const id = `apply-${name}`
  return (
    <div className={`apply-field ${full ? 'apply-field--full' : ''}`}>
      <label htmlFor={id}>
        {label}{' '}
        <span className="apply-req" aria-hidden="true">
          *
        </span>
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="apply-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="apply-hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const NOTICE_ICON = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}

/* -------------------------------- Page ----------------------------------- */

function ApplyService() {
  // Read the saved draft once, when the page first loads.
  const [initialDraft] = useState(readDraft)

  const [data, setData] = useState(() => (initialDraft ? initialDraft.data : EMPTY_FORM))
  const [savedAt, setSavedAt] = useState(initialDraft ? initialDraft.savedAt : null)
  const [restored, setRestored] = useState(Boolean(initialDraft))
  const [autoSaveFailed, setAutoSaveFailed] = useState(false)

  const [touched, setTouched] = useState({})
  const [showAllErrors, setShowAllErrors] = useState(false)
  const [notice, setNotice] = useState(null) // { type, title, text }
  const [confirmClear, setConfirmClear] = useState(false)

  const [browserOnline, setBrowserOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [simulateOffline, setSimulateOffline] = useState(false)

  // JSON of the data that is currently saved. Prevents pointless re-saving.
  const lastSavedJson = useRef(JSON.stringify(initialDraft ? initialDraft.data : EMPTY_FORM))

  /* ----- Online / offline detection ----- */
  useEffect(() => {
    const goOnline = () => setBrowserOnline(true)
    const goOffline = () => setBrowserOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  const isOffline = !browserOnline || simulateOffline

  /* ----- Auto-save shortly after the person stops typing ----- */
  useEffect(() => {
    const json = JSON.stringify(data)
    if (json === lastSavedJson.current) return undefined

    const timer = setTimeout(() => {
      if (isFormEmpty(data)) {
        // Nothing left to keep: remove the stored draft too.
        removeDraft()
        lastSavedJson.current = json
        setSavedAt(null)
        setAutoSaveFailed(false)
        return
      }
      const at = writeDraft(data)
      if (at) {
        lastSavedJson.current = json
        setSavedAt(at)
        setAutoSaveFailed(false)
      } else {
        setAutoSaveFailed(true)
      }
    }, AUTOSAVE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [data])

  /* ----- Validation ----- */
  const errors = useMemo(() => {
    const result = {}
    FIELD_ORDER.forEach((name) => {
      const message = validateField(name, data[name])
      if (message) result[name] = message
    })
    return result
  }, [data])

  // Only show an error after the field was visited, or after a demo submit.
  const visibleError = (name) => (touched[name] || showAllErrors ? errors[name] : '')

  const totalFields = FIELD_ORDER.length
  const doneFields = totalFields - Object.keys(errors).length
  const percent = Math.round((doneFields / totalFields) * 100)

  /* ----- Input helpers ----- */
  const getHint = (name) => {
    if (name === 'annualIncome' && data.annualIncome) {
      return `₹${Number(data.annualIncome).toLocaleString('en-IN')} per year`
    }
    return HINTS[name]
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    // Keep mobile and income to digits only.
    let cleaned = value
    if (name === 'mobile') cleaned = value.replace(/\D/g, '').slice(0, 10)
    if (name === 'annualIncome') cleaned = value.replace(/\D/g, '').slice(0, 9)

    setData((prev) => ({ ...prev, [name]: cleaned }))
    setNotice(null)
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
  }

  // Props shared by every control: id, value, handlers and accessibility links.
  const inputProps = (name) => {
    const id = `apply-${name}`
    const error = visibleError(name)
    return {
      id,
      name,
      value: data[name],
      onChange: handleChange,
      onBlur: handleBlur,
      'aria-required': 'true',
      'aria-invalid': error ? 'true' : 'false',
      'aria-describedby': error ? `${id}-error` : getHint(name) ? `${id}-hint` : undefined,
    }
  }

  const fieldMeta = (name) => ({
    name,
    error: visibleError(name),
    hint: getHint(name),
  })

  /* ----- Actions ----- */

  // Save Draft: works offline, and does not require a complete form.
  const handleSaveDraft = (e) => {
    e.preventDefault()

    if (isFormEmpty(data)) {
      setNotice({
        type: 'info',
        title: 'Nothing to save yet',
        text: 'Fill in at least one field, then save your draft.',
      })
      return
    }

    const at = writeDraft(data)
    if (!at) {
      setNotice({
        type: 'error',
        title: 'Could not save the draft',
        text: 'Your browser may be blocking storage, or storage may be full or in private mode. Your entries are still on screen but will be lost if you leave this page.',
      })
      return
    }

    lastSavedJson.current = JSON.stringify(data)
    setSavedAt(at)
    setAutoSaveFailed(false)
    setRestored(false)
    setNotice({
      type: 'success',
      title: 'Draft saved',
      text:
        'Your draft has been saved on this device. It has not been submitted to any government office.' +
        (isOffline
          ? ' You are offline, and that is fine: saving works without an internet connection.'
          : ''),
    })
  }

  // Simulated submission. Nothing is sent anywhere.
  const handleDemoSubmit = () => {
    setShowAllErrors(true)

    const firstInvalid = FIELD_ORDER.find((name) => errors[name])
    if (firstInvalid) {
      setNotice({
        type: 'error',
        title: 'Please check the highlighted fields',
        text: `${Object.keys(errors).length} field(s) need attention before the simulated submission can run. You can still save your draft as it is.`,
      })
      document.getElementById(`apply-${firstInvalid}`)?.focus()
      return
    }

    if (isOffline) {
      setNotice({
        type: 'info',
        title: 'Simulated action: you are offline',
        text: 'A real submission would need an internet connection. This is only a simulation, so nothing was sent in any case. Your draft stays on this device.',
      })
      return
    }

    setNotice({
      type: 'info',
      title: 'Simulated action only',
      text: 'Your details look complete, but nothing was sent and no application was created. No government office has received anything. Your draft stays on this device.',
    })
  }

  const handleClearDraft = () => {
    const removed = removeDraft()
    lastSavedJson.current = JSON.stringify(EMPTY_FORM)

    setData(EMPTY_FORM)
    setTouched({})
    setShowAllErrors(false)
    setSavedAt(null)
    setRestored(false)
    setAutoSaveFailed(false)
    setConfirmClear(false)
    setNotice(
      removed
        ? {
            type: 'success',
            title: 'Draft cleared',
            text: 'The saved draft was removed from this device and the form has been reset.',
          }
        : {
            type: 'error',
            title: 'Form reset, draft may remain',
            text: 'The form was reset, but your browser did not allow the saved draft to be removed. Try clearing site data in your browser settings.',
          },
    )
  }

  const canClear = Boolean(savedAt) || !isFormEmpty(data)
  const NoticeIcon = notice ? NOTICE_ICON[notice.type] : null

  return (
    <DashboardLayout title="Apply for a Service">
      {/* Intro */}
      <section className="apply-intro">
        <span className="apply-intro__icon">
          <FilePlus size={26} />
        </span>
        <div>
          <h2 className="apply-intro__title">Apply for a service</h2>
          <p className="apply-intro__text">
            Prepare your Income Certificate application. You can save a draft and
            come back to it later.
          </p>
        </div>
      </section>

      {/* Prototype notice */}
      <p className="apply-banner">
        <Info size={16} />
        <span>
          <strong>Prototype:</strong> this form is not connected to any government
          portal. Nothing you enter is sent to any office, and no application is
          officially submitted.
        </span>
      </p>

      {/* Online / offline status */}
      <section
        className={`apply-net ${isOffline ? 'is-offline' : 'is-online'}`}
        aria-label="Connection status"
      >
        <span className="apply-net__icon">
          {isOffline ? <WifiOff size={22} /> : <Wifi size={22} />}
        </span>
        <div className="apply-net__body" role="status" aria-live="polite">
          <p className="apply-net__title">
            {isOffline ? 'You are offline' : 'You are online'}
            {simulateOffline ? ' (simulated)' : ''}
          </p>
          <p className="apply-net__text">
            {isOffline
              ? 'You can still fill in the form and save your draft. Saving works without an internet connection because the draft is kept on this device. Nothing is sent to any office.'
              : 'Your draft is saved on this device whether or not you are connected. This prototype never sends it anywhere.'}
          </p>
          {simulateOffline && !browserOnline === false && (
            <p className="apply-net__text">
              This is a demo switch. Your real internet connection is unchanged.
            </p>
          )}
        </div>
        <label className="apply-net__toggle">
          <input
            type="checkbox"
            checked={simulateOffline}
            onChange={(e) => setSimulateOffline(e.target.checked)}
          />
          Demo: simulate offline
        </label>
      </section>

      {/* Service + checklist */}
      <div className="apply-top">
        <section className="apply-card" aria-labelledby="apply-service-title">
          <h2 id="apply-service-title" className="apply-card__title">
            Select a service
          </h2>
          <div className="apply-service">
            <span className="apply-service__icon">
              <FileText size={24} />
            </span>
            <div>
              <div className="apply-service__head">
                <h3>Income Certificate</h3>
                <span className="apply-service__tag">Selected</span>
              </div>
              <p>
                An Income Certificate states the yearly income of a person or
                family. It is commonly needed for things like scholarships, fee
                concessions and welfare scheme applications.
              </p>
              <p className="apply-service__note">
                Eligibility and rules are set by the Government of Odisha and are
                not checked by this prototype. More services may be added later.
              </p>
            </div>
          </div>
        </section>

        <section className="apply-card" aria-labelledby="apply-checklist-title">
          <h2 id="apply-checklist-title" className="apply-card__title apply-card__title--icon">
            <ListChecks size={20} />
            Document checklist
          </h2>
          <ul className="apply-checklist">
            {CHECKLIST.map((item) => (
              <li key={item.title}>
                <span className="apply-checklist__box" aria-hidden="true" />
                <div>
                  <p className="apply-checklist__title">{item.title}</p>
                  <p className="apply-checklist__text">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="apply-caution">
            <AlertTriangle size={16} />
            <span>
              Prototype checklist items. They must be verified against official
              requirements before any real deployment. Document upload is not
              part of this prototype.
            </span>
          </p>
        </section>
      </div>

      {/* Progress */}
      <section className="apply-progress" aria-label="Form progress">
        <div className="apply-progress__top">
          <p className="apply-progress__label">Form progress</p>
          <p className="apply-progress__count">
            {doneFields} of {totalFields} fields complete
          </p>
        </div>
        <div
          className="apply-progress__bar"
          role="progressbar"
          aria-label="Form completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span className="apply-progress__fill" style={{ width: `${percent}%` }} />
        </div>
        <ol className="apply-steps">
          {SECTIONS.map((section, index) => {
            const done = section.fields.filter((name) => !errors[name]).length
            const complete = done === section.fields.length
            return (
              <li
                key={section.id}
                className={`apply-step ${complete ? 'is-complete' : ''}`}
              >
                <span className="apply-step__mark">
                  {complete ? <CheckCircle2 size={18} /> : index + 1}
                </span>
                <span className="apply-step__text">
                  {section.title}
                  <small>
                    {done}/{section.fields.length}
                  </small>
                </span>
              </li>
            )
          })}
        </ol>
      </section>

      {/* Form */}
      <section className="apply-card apply-formcard" aria-labelledby="apply-form-title">
        <h2 id="apply-form-title" className="apply-card__title">
          Income Certificate application
        </h2>

        {restored && (
          <div className="apply-restored" role="status">
            <Info size={18} />
            <p>
              <strong>Draft restored.</strong>{' '}
              {savedAt
                ? `We found a draft saved on this device on ${formatSavedAt(savedAt)}.`
                : 'We found a draft saved on this device.'}{' '}
              You can continue where you left off.
            </p>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setRestored(false)}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <p className="apply-privacy">
          <Info size={14} />
          <span>
            Fields marked * are required to complete the form. We only ask what
            this sample form needs: no Aadhaar number, bank details or passwords.
            Drafts are kept in your browser’s local storage on this device. This is
            not encrypted, so avoid using a shared or public computer, or clear the
            draft when you finish.
          </span>
        </p>

        <form className="apply-form" onSubmit={handleSaveDraft} noValidate>
          {/* Applicant details */}
          <section className="apply-section" aria-labelledby="apply-sec-personal">
            <h3 id="apply-sec-personal">Applicant details</h3>
            <div className="apply-grid">
              <Field {...fieldMeta('fullName')} label="Applicant’s full name">
                <input type="text" autoComplete="name" maxLength={80} {...inputProps('fullName')} />
              </Field>

              <Field {...fieldMeta('guardianName')} label="Father’s / Mother’s name">
                <input type="text" autoComplete="off" maxLength={80} {...inputProps('guardianName')} />
              </Field>

              <Field {...fieldMeta('dob')} label="Date of birth">
                <input type="date" max={todayISO()} autoComplete="bday" {...inputProps('dob')} />
              </Field>

              <Field {...fieldMeta('mobile')} label="Mobile number">
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="10-digit number"
                  {...inputProps('mobile')}
                />
              </Field>
            </div>
          </section>

          {/* Location */}
          <section className="apply-section" aria-labelledby="apply-sec-location">
            <h3 id="apply-sec-location">Location and address</h3>
            <div className="apply-grid">
              <Field {...fieldMeta('district')} label="District">
                <select {...inputProps('district')}>
                  <option value="">Select district</option>
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </Field>

              <Field {...fieldMeta('tahasil')} label="Tahasil">
                <input type="text" autoComplete="off" maxLength={60} {...inputProps('tahasil')} />
              </Field>

              <Field {...fieldMeta('village')} label="Village / Ward">
                <input type="text" autoComplete="off" maxLength={60} {...inputProps('village')} />
              </Field>

              <Field {...fieldMeta('address')} label="Address" full>
                <textarea
                  rows={3}
                  maxLength={300}
                  autoComplete="street-address"
                  {...inputProps('address')}
                />
              </Field>
            </div>
          </section>

          {/* Certificate details */}
          <section className="apply-section" aria-labelledby="apply-sec-certificate">
            <h3 id="apply-sec-certificate">Certificate details</h3>
            <div className="apply-grid">
              <Field {...fieldMeta('purpose')} label="Purpose of certificate">
                <select {...inputProps('purpose')}>
                  <option value="">Select purpose</option>
                  {PURPOSES.map((purpose) => (
                    <option key={purpose} value={purpose}>
                      {purpose}
                    </option>
                  ))}
                </select>
              </Field>

              {/* type="text" + inputMode avoids the quirks of type="number" */}
              <Field {...fieldMeta('annualIncome')} label="Annual family income (₹)">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 120000"
                  {...inputProps('annualIncome')}
                />
              </Field>
            </div>
          </section>

          {/* Messages */}
          {notice && (
            <div
              className={`apply-notice apply-notice--${notice.type}`}
              role={notice.type === 'error' ? 'alert' : 'status'}
            >
              <NoticeIcon size={22} className="apply-notice__icon" />
              <div className="apply-notice__body">
                <p className="apply-notice__title">{notice.title}</p>
                <p className="apply-notice__text">{notice.text}</p>
              </div>
              <button
                type="button"
                className="apply-notice__close"
                aria-label="Dismiss message"
                onClick={() => setNotice(null)}
              >
                <X size={18} />
              </button>
            </div>
          )}

          {confirmClear && (
            <div className="apply-confirm" role="alert">
              <p>
                <strong>Clear your saved draft?</strong> This removes the draft from
                this device and empties the form. It cannot be undone.
              </p>
              <div className="apply-confirm__actions">
                <button
                  type="button"
                  className="apply-btn apply-btn--danger apply-btn--sm"
                  onClick={handleClearDraft}
                >
                  Yes, clear draft
                </button>
                <button
                  type="button"
                  className="apply-btn apply-btn--outline apply-btn--sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Keep draft
                </button>
              </div>
            </div>
          )}

          {/* Draft status */}
          <p className="apply-status">
            <Clock size={15} />
            {savedAt
              ? `Last saved on this device: ${formatSavedAt(savedAt)}.`
              : 'No draft saved yet.'}{' '}
            Changes are saved automatically a moment after you stop typing.
          </p>
          {autoSaveFailed && (
            <p className="apply-status apply-status--error" role="alert">
              <AlertTriangle size={15} />
              Automatic saving failed. Your browser may be blocking storage.
            </p>
          )}

          {/* Actions */}
          <div className="apply-actions">
            <button type="submit" className="apply-btn apply-btn--primary">
              <Save size={18} />
              Save Draft
            </button>

            <button
              type="button"
              className="apply-btn apply-btn--outline"
              onClick={handleDemoSubmit}
            >
              <Send size={18} />
              Simulate submission (demo)
            </button>

            <button
              type="button"
              className="apply-btn apply-btn--danger-outline"
              onClick={() => setConfirmClear(true)}
              disabled={!canClear}
            >
              <Trash2 size={18} />
              Clear draft
            </button>
          </div>
          <p className="apply-simnote">
            “Simulate submission” is a demo action only. It checks that the form is
            complete but sends nothing, and no government submission occurs.
          </p>
        </form>
      </section>
    </DashboardLayout>
  )
}

export default ApplyService