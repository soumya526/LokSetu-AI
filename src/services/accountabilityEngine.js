// Application Accountability Engine
// ---------------------------------------------------------------------------
// Deterministic, rule-based logic. No AI service or network call is used.
//
// IMPORTANT CONTEXT
// - Deadlines come from each application's existing `expectedOn` date.
// - The SLA values behind those dates are ILLUSTRATIVE DEMO VALUES. They are
//   not official Government of Odisha timelines.
// - "Overdue" only means "past the expected date in this system". It does NOT
//   show negligence, wrongdoing or corruption. Delays can have many ordinary
//   causes (missing documents, workload, holidays, a pending site inspection).
//   All wording here is deliberately neutral for that reason.
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000

/** Possible classifications returned by evaluateApplication(). */
export const ACCOUNTABILITY_STATUS = Object.freeze({
  COMPLETED: 'completed',
  ON_TRACK: 'on_track',
  OVERDUE: 'overdue',
  // The expected date is missing/invalid, so on-time-ness cannot be judged.
  UNKNOWN: 'unknown',
})

// Shown to the user wherever the engine's output is displayed.
const ILLUSTRATIVE_NOTE =
  'Deadlines are illustrative demo values, not official timelines. ' +
  'Being overdue does not by itself indicate wrongdoing.'

// An on-track application due within this many days is flagged as "due soon".
const DUE_SOON_THRESHOLD_DAYS = 3

/* ------------------------------ Helpers ---------------------------------- */

/**
 * Safely converts a value to a valid Date at local midnight, or null.
 * Accepts Date objects, date strings and timestamps.
 * Rejects null, undefined, empty strings, booleans, objects and "Invalid Date".
 * Midnight normalisation means we compare whole calendar days, so the time of
 * day can never make an application look a day early or late.
 */
function toValidDate(value) {
  let date = null

  if (value instanceof Date) {
    date = new Date(value.getTime())
  } else if (typeof value === 'string' && value.trim() !== '') {
    date = new Date(value)
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    date = new Date(value)
  }

  if (!date || Number.isNaN(date.getTime())) return null

  date.setHours(0, 0, 0, 0)
  return date
}

/** Today at local midnight (or a caller-supplied date, useful for testing). */
function getToday(override) {
  return toValidDate(override) || toValidDate(new Date())
}

/**
 * Whole calendar days from `from` to `to` (positive if `to` is later).
 * Math.round absorbs the 23/25-hour days around daylight-saving changes.
 */
function diffInDays(from, to) {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS)
}

const pluralDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

/**
 * An application counts as completed if it is flagged completed OR its status
 * is "Issued". Checking both means that a stale flag can never cause an issued
 * application to be treated as overdue.
 */
function isApplicationCompleted(application) {
  if (!application || typeof application !== 'object') return false
  if (application.isCompleted === true) return true
  return String(application.status ?? '').trim().toLowerCase() === 'issued'
}

/* ----------------------- 1. evaluateApplication -------------------------- */

/**
 * Classifies one application as completed, on track, overdue or unknown.
 *
 * Rules, applied in this order:
 *  1. Issued/completed        -> "completed"  (never overdue, whatever the dates)
 *  2. Missing/invalid expectedOn -> "unknown" (we refuse to guess)
 *  3. Today is after expectedOn  -> "overdue"
 *  4. Otherwise                  -> "on_track" (the expected date itself is
 *                                   still on track; overdue starts the day after)
 *
 * This is computed fresh from `expectedOn` rather than trusting the
 * precomputed `isDelayed` / `daysLeft` fields, so the engine is the single
 * source of truth.
 *
 * @param {object} application  An application object from sampleData.js
 * @param {object} [options]
 * @param {Date|string|number} [options.today]  Override "today" (for testing)
 * @returns {{
 *   status: 'completed'|'on_track'|'overdue'|'unknown',
 *   label: string,
 *   isCompleted: boolean,
 *   isOnTrack: boolean,
 *   isOverdue: boolean,
 *   isDueSoon: boolean,
 *   hasValidDates: boolean,
 *   daysRemaining: number,
 *   daysOverdue: number,
 *   expectedOn: Date|null,
 *   message: string,
 *   note: string
 * }}
 */
export function evaluateApplication(application, options = {}) {
  const completed = isApplicationCompleted(application)
  const expectedOn = toValidDate(application?.expectedOn)
  const today = getToday(options.today)

  // Base result: every field has a safe default so callers never hit undefined.
  const result = {
    status: ACCOUNTABILITY_STATUS.UNKNOWN,
    label: 'Deadline unknown',
    isCompleted: false,
    isOnTrack: false,
    isOverdue: false,
    isDueSoon: false,
    hasValidDates: expectedOn !== null,
    daysRemaining: 0,
    daysOverdue: 0,
    expectedOn,
    message: '',
    note: ILLUSTRATIVE_NOTE,
  }

  // Rule 1: completed always wins, even if dates are missing or in the past.
  if (completed) {
    return {
      ...result,
      status: ACCOUNTABILITY_STATUS.COMPLETED,
      label: 'Completed',
      isCompleted: true,
      message: 'This application has been completed.',
    }
  }

  // Rule 2: no usable expected date -> say so honestly instead of guessing.
  if (!expectedOn) {
    return {
      ...result,
      message:
        'The expected completion date is missing or invalid, so this ' +
        'application cannot be checked against a deadline.',
    }
  }

  // Positive = days still left, negative = days past the expected date.
  const daysUntilExpected = diffInDays(today, expectedOn)

  // Rule 3: strictly after the expected date -> overdue.
  if (daysUntilExpected < 0) {
    const daysOverdue = -daysUntilExpected
    return {
      ...result,
      status: ACCOUNTABILITY_STATUS.OVERDUE,
      label: 'Overdue',
      isOverdue: true,
      daysOverdue,
      message: `This application is ${pluralDays(daysOverdue)} past its expected completion date.`,
    }
  }

  // Rule 4: on or before the expected date -> on track.
  const isDueSoon = daysUntilExpected <= DUE_SOON_THRESHOLD_DAYS
  let message
  if (daysUntilExpected === 0) {
    message = 'This application is due today.'
  } else {
    message = `${pluralDays(daysUntilExpected)} remaining until the expected completion date.`
  }

  return {
    ...result,
    status: ACCOUNTABILITY_STATUS.ON_TRACK,
    label: 'On track',
    isOnTrack: true,
    isDueSoon,
    daysRemaining: daysUntilExpected,
    message,
  }
}

/* ------------------------- 2. getNextAction ------------------------------ */

/**
 * Suggests a sensible next step for the person, based on evaluateApplication().
 *
 * The wording is neutral: it recommends checking details and using the
 * grievance route, but never says the delay is deliberate or improper.
 *
 * `actions` holds optional links using the app's existing routes, so a UI can
 * render buttons without any extra logic.
 *
 * @param {object} application
 * @param {object} [options]  Same options as evaluateApplication()
 * @returns {{
 *   type: 'none'|'monitor'|'review_and_grievance'|'verify_details',
 *   urgency: 'none'|'low'|'high'|'info',
 *   title: string,
 *   description: string,
 *   actions: Array<{ label: string, to: string }>
 * }}
 */
export function getNextAction(application, options = {}) {
  const evaluation = evaluateApplication(application, options)

  switch (evaluation.status) {
    case ACCOUNTABILITY_STATUS.COMPLETED:
      return {
        type: 'none',
        urgency: 'none',
        title: 'Application completed',
        description:
          'Your application has been completed. No further action is needed.',
        actions: [],
      }

    case ACCOUNTABILITY_STATUS.OVERDUE:
      return {
        type: 'review_and_grievance',
        urgency: 'high',
        title: 'Review your application and consider raising a grievance',
        description:
          `This application is ${pluralDays(evaluation.daysOverdue)} past its ` +
          'expected completion date. First review the application details and ' +
          'check that your documents are complete. If there is still no ' +
          'update, you can raise a grievance to ask for a status update. ' +
          'A delay can have ordinary causes, so keep the request factual.',
        actions: [
          { label: 'Review application', to: '/applications' },
          { label: 'Raise a grievance', to: '/grievances' },
        ],
      }

    case ACCOUNTABILITY_STATUS.ON_TRACK:
      return {
        type: 'monitor',
        urgency: 'low',
        title: 'Wait and keep monitoring',
        description: evaluation.isDueSoon
          ? `${evaluation.message} Keep an eye on the status over the next few days.`
          : `${evaluation.message} No action is needed yet. Check the status from time to time.`,
        actions: [{ label: 'Track application', to: '/applications' }],
      }

    default:
      // Unknown: missing/invalid dates (or a missing application).
      return {
        type: 'verify_details',
        urgency: 'info',
        title: 'Check the application details',
        description:
          'The expected completion date is missing or invalid, so progress ' +
          'cannot be compared with a deadline. Check the application details ' +
          'or contact the handling office for the expected date.',
        actions: [{ label: 'Review application', to: '/applications' }],
      }
  }
}

/* --------------------- 3. getAccountabilitySummary ----------------------- */

/**
 * Summarises a list of applications.
 *
 * Counting:
 *  - total      = number of items in the array
 *  - completed  = issued/completed applications
 *  - onTrack    = not completed and not past the expected date
 *  - overdue    = not completed and past the expected date
 *  - unknown    = not completed and no usable expected date (or an invalid
 *                 entry). Kept separate so we never mislabel them as on track
 *                 or overdue, and so that
 *                 total = completed + onTrack + overdue + unknown.
 *
 * overduePercentage = overdue / total * 100, rounded to one decimal place.
 * It is 0 when there are no applications (avoids dividing by zero).
 * Completed applications stay in the denominator: it is "share of all
 * applications that are currently overdue".
 *
 * @param {Array<object>} applications
 * @param {object} [options]  Same options as evaluateApplication()
 * @returns {{
 *   total: number,
 *   completed: number,
 *   onTrack: number,
 *   overdue: number,
 *   unknown: number,
 *   overduePercentage: number,
 *   note: string
 * }}
 */
export function getAccountabilitySummary(applications, options = {}) {
  // Anything that is not an array is treated as "no applications".
  const list = Array.isArray(applications) ? applications : []

  const counts = { completed: 0, onTrack: 0, overdue: 0, unknown: 0 }

  for (const application of list) {
    switch (evaluateApplication(application, options).status) {
      case ACCOUNTABILITY_STATUS.COMPLETED:
        counts.completed += 1
        break
      case ACCOUNTABILITY_STATUS.ON_TRACK:
        counts.onTrack += 1
        break
      case ACCOUNTABILITY_STATUS.OVERDUE:
        counts.overdue += 1
        break
      default:
        counts.unknown += 1
    }
  }

  const total = list.length
  const overduePercentage =
    total === 0 ? 0 : Math.round((counts.overdue / total) * 1000) / 10

  return {
    total,
    ...counts,
    overduePercentage,
    note: ILLUSTRATIVE_NOTE,
  }
}