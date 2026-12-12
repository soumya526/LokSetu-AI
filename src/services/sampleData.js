// Fictional sample data for the LokSetu AI prototype.
// No real government API is used and none of these records are real.

export const currentUser = {
  name: 'Anita Behera',
  email: 'anita.behera@example.com',
  phone: '+91 98XXXXXX21',
}

// Ordered stages an application moves through
export const STATUS_STEPS = [
  'Submitted',
  'Documents Verified',
  'Under Review',
  'Issued',
]

const DAY_MS = 24 * 60 * 60 * 1000

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

const addDays = (date, days) => {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export const formatDate = (date) =>
  date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

// slaDays = configured expected processing time for that service (sample values)
const RAW_APPLICATIONS = [
  {
    id: 'ODI-INC-2026-004821',
    service: 'Income Certificate',
    status: 'Under Review',
    office: 'Cuttack Sadar Tahasil',
    submittedDaysAgo: 22,
    slaDays: 15,
  },
  {
    id: 'ODI-CST-2026-001377',
    service: 'Caste Certificate',
    status: 'Under Review',
    office: 'Cuttack Sadar Tahasil',
    submittedDaysAgo: 6,
    slaDays: 20,
  },
  {
    id: 'ODI-RES-2026-003092',
    service: 'Residential Certificate',
    status: 'Issued',
    office: 'Cuttack Sadar Tahasil',
    submittedDaysAgo: 40,
    slaDays: 15,
  },
  {
    id: 'ODI-INC-2026-005140',
    service: 'Income Certificate',
    status: 'Submitted',
    office: 'Cuttack Sadar Tahasil',
    submittedDaysAgo: 3,
    slaDays: 15,
  },
  {
    id: 'ODI-BCC-2026-000918',
    service: 'Birth Certificate Correction',
    status: 'Documents Verified',
    office: 'Municipal Registrar Office',
    submittedDaysAgo: 30,
    slaDays: 21,
  },
  {
    id: 'ODI-RCN-2026-002265',
    service: 'Ration Card Update',
    status: 'Issued',
    office: 'Civil Supplies Office',
    submittedDaysAgo: 55,
    slaDays: 30,
  },
]

function buildApplication(raw) {
  const today = startOfToday()
  const submittedOn = addDays(today, -raw.submittedDaysAgo)
  const expectedOn = addDays(submittedOn, raw.slaDays)
  const isCompleted = raw.status === 'Issued'
  const daysPastDeadline = Math.round((today - expectedOn) / DAY_MS)
  const isDelayed = !isCompleted && daysPastDeadline > 0

  return {
    ...raw,
    submittedOn,
    expectedOn,
    isCompleted,
    isDelayed,
    delayDays: isDelayed ? daysPastDeadline : 0,
    daysLeft: !isCompleted && !isDelayed ? -daysPastDeadline : 0,
  }
}

// Newest submission first
export const sampleApplications = RAW_APPLICATIONS.map(buildApplication).sort(
  (a, b) => b.submittedOn - a.submittedOn,
)

/**
 * Completed = certificate issued
 * Delayed   = not issued AND past its expected completion date
 * Pending   = not issued AND still within its deadline
 * (so total = pending + completed + delayed)
 */
export function getStats(applications) {
  const completed = applications.filter((a) => a.isCompleted).length
  const delayed = applications.filter((a) => a.isDelayed).length
  return {
    total: applications.length,
    completed,
    delayed,
    pending: applications.length - completed - delayed,
  }
}