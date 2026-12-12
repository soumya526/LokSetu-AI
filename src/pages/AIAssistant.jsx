import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bot,
  User,
  Send,
  Trash2,
  Info,
  AlertTriangle,
  Clock,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  ArrowRight,
} from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { sampleApplications, formatDate } from '../services/sampleData.js'
import {
  evaluateApplication,
  getNextAction,
  ACCOUNTABILITY_STATUS,
} from '../services/accountabilityEngine.js'
import './AIAssistant.css'

/* ========================================================================
   CONTENT
   ======================================================================== */

const SUGGESTIONS = [
  'How can I apply for an Income Certificate?',
  'What documents do I need?',
  'How can I check my application status?',
  'Why is my application delayed?',
  'How can I raise a grievance?',
  'Can I save my application offline?',
]

const VERIFY_NOTE =
  'The document list is an illustrative prototype checklist. Requirements must be verified against official Government of Odisha sources before you apply for real.'

const DEMO_NOTE =
  'Sample data only. Deadlines are illustrative demo values, not official timelines. This assistant cannot see any real government record.'

// Same illustrative items as the Apply for a Service page.
const CHECKLIST = [
  ['Identity proof', 'A valid photo identity document of the applicant.'],
  ['Address proof', 'A document that shows the applicant’s current address.'],
  ['Income proof', 'A document or declaration that supports the stated family income.'],
  ['Passport-size photograph', 'A recent photograph of the applicant.'],
]

const PURPOSES = [
  'Scholarships or education',
  'Fee concessions',
  'Government welfare schemes',
  'Bank loans',
  'Other cases where proof of family income is needed',
]

const STATUS_ICON = {
  [ACCOUNTABILITY_STATUS.OVERDUE]: AlertTriangle,
  [ACCOUNTABILITY_STATUS.ON_TRACK]: Clock,
  [ACCOUNTABILITY_STATUS.COMPLETED]: CheckCircle2,
  [ACCOUNTABILITY_STATUS.UNKNOWN]: HelpCircle,
}

/* ========================================================================
   SMALL HELPERS
   ======================================================================== */

const pluralDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

// formatDate() would print "Invalid Date" for a bad value, so guard it.
function safeDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime())
    ? formatDate(value)
    : 'Not available'
}

// A reply is built from "blocks" (paragraphs, lists, cards, notes) plus
// optional links (navigation buttons) and chips (follow-up questions).
const p = (text) => ({ type: 'p', text })
const ul = (items) => ({ type: 'ul', items })
const ol = (items) => ({ type: 'ol', items })
const note = (text) => ({ type: 'note', text })
const card = (data) => ({ type: 'card', data })
const reply = (blocks, extras = {}) => ({
  blocks,
  links: [],
  chips: [],
  ...extras,
})

let messageCounter = 0
function makeMessage(role, body) {
  messageCounter += 1
  return { id: messageCounter, role, body, createdAt: Date.now() }
}

const sampleIds = () => sampleApplications.map((app) => app.id)

/* ========================================================================
   RESPONSE ENGINE (local, rule-based; no AI service is called)
   ======================================================================== */

/* ----- Application card + lookup ----- */

function buildCard(app, evaluation, next) {
  return {
    id: app.id,
    service: app.service,
    stage: app.status,
    expectedOn: safeDate(evaluation.expectedOn),
    statusKey: evaluation.status,
    statusLabel: evaluation.label,
    timing: evaluation.message,
    actionTitle: next.title,
    actionText: next.description,
  }
}

// Reusable explanation blocks for delayed applications.
const delayMeaningBlocks = () => [
  p(
    'An overdue flag only means that the expected completion date used in this prototype has passed. It does not prove corruption or misconduct, and it does not tell us why the application is still open.',
  ),
  p('Ordinary reasons for a delay can include:'),
  ul([
    'Missing or unclear documents that need to be corrected',
    'A verification step or site visit that is still pending',
    'Officer workload, holidays or staff changes',
    'A request for clarification that has not been answered yet',
  ]),
]

const delayStepsBlocks = () => [
  p('Reasonable next steps:'),
  ol([
    'Open the application details and check its current stage.',
    'Confirm that your documents are complete and that any request for clarification has been answered.',
    'Ask the handling office for a status update through its official channels.',
    'If there is still no update, raise a grievance. Keep it factual: include the application ID, the dates and what you are asking for.',
  ]),
]

function applicationResponse(app) {
  const evaluation = evaluateApplication(app)
  const next = getNextAction(app)
  const cardData = buildCard(app, evaluation, next)

  let intro
  switch (evaluation.status) {
    case ACCOUNTABILITY_STATUS.OVERDUE:
      intro = `I found ${app.id} in the sample data. It is ${pluralDays(
        evaluation.daysOverdue,
      )} past its expected completion date of ${safeDate(evaluation.expectedOn)}.`
      break
    case ACCOUNTABILITY_STATUS.ON_TRACK:
      intro = `I found ${app.id} in the sample data. It is within its expected timeline.`
      break
    case ACCOUNTABILITY_STATUS.COMPLETED:
      intro = `I found ${app.id} in the sample data. This application has been completed.`
      break
    default:
      intro = `I found ${app.id} in the sample data, but its expected date is missing or invalid, so I cannot compare it with a deadline.`
  }

  const blocks = [p(intro), card(cardData)]
  const isOverdue = evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE
  if (isOverdue) blocks.push(...delayMeaningBlocks())
  blocks.push(note(DEMO_NOTE))

  // Links come from the engine's recommended actions.
  const links = next.actions.map((action) => ({
    label: action.label,
    to: action.to,
    primary: action.to === '/grievances',
  }))
  if (isOverdue && !links.some((link) => link.to === '/grievances')) {
    links.push({ label: 'Raise a grievance', to: '/grievances', primary: true })
  }
  if (links.length === 0) {
    links.push({ label: 'View all applications', to: '/applications' })
  }

  return reply(blocks, { links })
}

function notFoundResponse(token) {
  return reply(
    [
      p(`I could not find an application matching “${token}”.`),
      p(
        'This is a fictional prototype. It only contains made-up sample applications, so a real application ID, including one you may have received from a government office, will not be found here. LokSetu AI does not access real government records.',
      ),
      p('Please check the ID, or try one of the sample IDs below.'),
    ],
    { chips: sampleIds() },
  )
}

function statusHelpResponse() {
  return reply(
    [
      p(
        'I can look up an application by its ID. Type an ID such as ODI-INC-2026-004821, or tap one of the sample IDs below.',
      ),
      p(
        'I only search the fictional sample applications in this prototype. I do not access any real government record.',
      ),
    ],
    {
      chips: sampleIds(),
      links: [{ label: 'Open My Applications', to: '/applications' }],
    },
  )
}

/* ----- Delay ----- */

function delayOverviewResponse() {
  const overdue = sampleApplications
    .map((app) => ({ app, evaluation: evaluateApplication(app) }))
    .filter(
      ({ evaluation }) => evaluation.status === ACCOUNTABILITY_STATUS.OVERDUE,
    )
    .sort((a, b) => b.evaluation.daysOverdue - a.evaluation.daysOverdue)

  const how =
    'In LokSetu AI, an application is flagged as overdue when it has not been issued and today is later than its expected completion date.'

  if (overdue.length === 0) {
    return reply(
      [
        p(how),
        p(
          'Right now none of the sample applications is past its expected completion date, so nothing is flagged.',
        ),
        note(DEMO_NOTE),
      ],
      { links: [{ label: 'Open My Applications', to: '/applications' }] },
    )
  }

  const blocks = [
    p(how),
    p(
      overdue.length === 1
        ? 'In the sample data, 1 application is currently past its expected date:'
        : `In the sample data, ${overdue.length} applications are currently past their expected dates:`,
    ),
  ]

  overdue.forEach(({ app, evaluation }) => {
    blocks.push(card(buildCard(app, evaluation, getNextAction(app))))
  })

  blocks.push(...delayMeaningBlocks(), ...delayStepsBlocks(), note(DEMO_NOTE))

  return reply(blocks, {
    links: [
      { label: 'Open My Applications', to: '/applications' },
      { label: 'Raise a grievance', to: '/grievances', primary: true },
    ],
  })
}

function misconductResponse() {
  return reply(
    [
      p(
        'I am sorry you are worried about this. I cannot judge whether anyone has acted improperly. LokSetu AI only compares an application with its expected date, and an overdue flag does not show misconduct.',
      ),
      p(
        'If you believe you were asked for an improper payment or treated unfairly, please use the official complaint channels of the relevant department. I do not have verified contact details for them, so please confirm them from official sources.',
      ),
      p(
        'For a delay or a missing update, you can record a factual grievance in LokSetu AI. In this prototype it is stored only in your browser.',
      ),
    ],
    { links: [{ label: 'Go to Grievances', to: '/grievances', primary: true }] },
  )
}

/* ----- Grievance ----- */

function grievanceResponse() {
  return reply(
    [
      p(
        'If an application is delayed or you have not received an update, you can raise a grievance from the Grievances page:',
      ),
      ol([
        'Open the Grievances page.',
        'Select the application. Its ID and service name appear automatically.',
        'Choose a reason: Application delayed, No status update, Documents issue or Other.',
        'Describe the problem. You can use “Generate Grievance Draft” to start from a fixed template filled with your application details. It is a template, not AI.',
        'Submit it. A grievance ID appears and the grievance is added to your history.',
      ]),
      p(
        'Tip: keep it factual. Include the application ID, the dates and what you are asking for.',
      ),
      note(
        'In this prototype a grievance is stored only in your browser. It is not sent to any government office, so it is not an official complaint. For a real grievance, use the official channels of the relevant department.',
      ),
    ],
    {
      links: [{ label: 'Go to Grievances', to: '/grievances', primary: true }],
      chips: ['Why is my application delayed?'],
    },
  )
}

/* ----- Offline ----- */

function offlineResponse() {
  return reply(
    [
      p(
        'Yes, you can save your Income Certificate application as a draft on your own device. Here is what that means:',
      ),
      ul([
        'Drafts are saved in your browser. Saving works without an internet connection while the page is already open.',
        'The form also saves automatically a moment after you stop typing.',
        'A saved draft is not a submitted application. Nothing is sent to any government office.',
        'Reopening the whole application while offline is not currently supported. If you close or refresh the page without a connection, it may not load. Your draft stays in the browser and comes back when you open the page again with a connection.',
      ]),
      note(
        'Drafts are kept in your browser’s local storage, which is not encrypted. Avoid shared or public computers, or clear the draft when you finish.',
      ),
    ],
    {
      links: [{ label: 'Open Apply for a Service', to: '/apply', primary: true }],
      chips: ['How can I apply for an Income Certificate?'],
    },
  )
}

/* ----- Documents and service ----- */

function documentsResponse() {
  return reply(
    [
      p('These are the illustrative documents on the LokSetu AI checklist:'),
      ul(CHECKLIST.map(([title, text]) => `${title}: ${text}`)),
      note(VERIFY_NOTE),
      p(
        'Document upload is not part of this prototype. The checklist is only a reminder of what to keep ready.',
      ),
    ],
    {
      links: [{ label: 'Open Apply for a Service', to: '/apply', primary: true }],
      chips: ['How can I apply for an Income Certificate?'],
    },
  )
}

function serviceInfoResponse() {
  return reply(
    [
      p(
        'An Income Certificate is a document that states the yearly income of a person or family. It is issued by the relevant government office, not by LokSetu AI.',
      ),
      p('It is commonly asked for when applying for:'),
      ul(PURPOSES),
      p('Which one applies to you depends on the scheme or institution asking for it.'),
      p('To prepare an application through LokSetu AI:'),
      ol([
        'Open Apply for a Service and check that Income Certificate is selected.',
        'Keep your documents ready, using the illustrative checklist.',
        'Fill in the form: applicant details, location and address, and certificate details. You can save a draft at any time.',
        'Review each field. In this prototype the final button is only a simulation: nothing is sent to any government office.',
      ]),
      note(VERIFY_NOTE),
      note(
        'LokSetu AI is a prototype. It does not submit applications to any government office.',
      ),
    ],
    {
      links: [{ label: 'Open Apply for a Service', to: '/apply', primary: true }],
      chips: ['What documents do I need?', 'Can I save my application offline?'],
    },
  )
}

function otherServiceResponse() {
  const others = [
    ...new Set(
      sampleApplications
        .filter((app) => app.service !== 'Income Certificate')
        .map((app) => app.service),
    ),
  ]
  const blocks = [
    p('The application form in LokSetu AI currently supports only the Income Certificate.'),
  ]
  if (others.length > 0) {
    blocks.push(
      p(
        `The tracking demo also contains fictional sample applications for: ${others.join(
          ', ',
        )}. You can look those up by typing their ID.`,
      ),
    )
  }
  return reply(blocks, {
    chips: sampleApplications
      .filter((app) => app.service !== 'Income Certificate')
      .map((app) => app.id),
    links: [{ label: 'Open My Applications', to: '/applications' }],
  })
}

/* ----- Small talk and fallback ----- */

function greetingResponse() {
  return reply(
    [
      p('Namaskar! How can I help you today?'),
      p(
        'You can ask about Income Certificates, documents, application status, delays, grievances or saving drafts offline.',
      ),
    ],
    { chips: SUGGESTIONS.slice(0, 3) },
  )
}

function thanksResponse() {
  return reply([
    p('You are welcome! Ask me anything else about your applications, documents or grievances.'),
  ])
}

function aboutResponse() {
  return reply(
    [
      p(
        'I am a guided assistant prototype. I match your words against a small set of built-in topics: Income Certificates, documents, application status, delays, grievances and offline drafts.',
      ),
      p(
        'No AI language model or external service is connected, and I cannot access real government records. I can look up the fictional sample applications by ID.',
      ),
    ],
    { chips: SUGGESTIONS },
  )
}

function fallbackResponse() {
  const example = sampleApplications[0]?.id ?? 'ODI-INC-2026-004821'
  return reply(
    [
      p(
        'I am not sure I understood that. I am a guided assistant prototype, so I only know a few topics:',
      ),
      ul([
        'Income Certificate: what it is and how to prepare an application',
        'The illustrative document checklist',
        'Looking up a sample application by ID',
        'Why an application may be flagged as overdue',
        'Raising a grievance',
        'Saving drafts offline',
      ]),
      p(`Try one of the questions below, or type an application ID such as ${example}.`),
    ],
    { chips: SUGGESTIONS },
  )
}

function welcomeBody() {
  return reply([
    p('Namaskar! I am the LokSetu AI assistant, a guided assistant prototype.'),
    p('I can help with:'),
    ul([
      'What an Income Certificate is and how to prepare an application',
      'The illustrative document checklist',
      'Looking up a sample application by its ID',
      'Why an application may be flagged as overdue',
      'How to raise a grievance',
      'Saving application drafts offline',
    ]),
    note(
      'I am not connected to an AI language model or any government system. I answer from built-in topics and fictional sample data. Please do not type personal or sensitive details.',
    ),
  ])
}

function errorBody() {
  return reply(
    [p('Sorry, something went wrong while preparing that answer. Please try again or pick a suggested question.')],
    { chips: SUGGESTIONS },
  )
}

/* ----- Intent detection ----- */

// Each keyword is a regular-expression fragment matched at the START of a word
// (so "delay" also matches "delayed"). "late\\b" matches "late" but not "later".
const matches = (text, keywords) =>
  keywords.some((keyword) => new RegExp(`\\b${keyword}`, 'i').test(text))

// Checked from top to bottom. The first intent that matches wins, so more
// specific topics come before general ones.
const INTENTS = [
  {
    name: 'misconduct',
    keywords: ['corrupt', 'brib', 'misconduct', 'harass', 'demand(ed|ing)? money', 'asking for money', 'illegal payment'],
    respond: misconductResponse,
  },
  {
    name: 'grievance',
    keywords: ['grievance', 'complain', 'escalat', 'report (a|the|an) (problem|issue)'],
    respond: grievanceResponse,
  },
  {
    name: 'delay',
    keywords: ['delay', 'overdue', 'taking too long', 'taking so long', 'long time', 'not received', 'stuck', 'deadline', 'past (the )?expected', 'slow', 'late\\b'],
    respond: delayOverviewResponse,
  },
  {
    name: 'offline',
    keywords: ['offline', 'off-line', 'internet', 'network', 'connection', 'wi-?fi', 'draft', 'sav(e|ed|ing)\\b', 'no signal'],
    respond: offlineResponse,
  },
  {
    name: 'documents',
    keywords: ['document', 'proof', 'checklist', 'papers?\\b', 'requirement', 'required', 'photograph', 'photo\\b', 'bring'],
    respond: documentsResponse,
  },
  {
    name: 'status',
    keywords: ['status', 'track', 'where is my', 'progress', 'look ?up', 'find my application', 'check my application', 'application (id|number)', 'reference number', 'my application'],
    respond: statusHelpResponse,
  },
  {
    name: 'otherService',
    keywords: ['caste', 'ration', 'birth', 'residen'],
    respond: otherServiceResponse,
  },
  {
    name: 'service',
    keywords: ['income', 'certificate', 'apply', 'applying', 'application process', 'eligib', 'purpose', 'prepare', 'how (do|can) i (get|start)'],
    respond: serviceInfoResponse,
  },
  {
    name: 'thanks',
    keywords: ['thank', 'thx', 'dhanyabad', 'dhanyavad'],
    respond: thanksResponse,
  },
  {
    name: 'about',
    keywords: ['who are you', 'are you (an? )?(ai|bot|robot|human|real)', 'chatgpt', 'gpt', 'llm', 'language model', 'what can you do', 'help', 'how do you work'],
    respond: aboutResponse,
  },
]

const GREETING = /^\s*(hi+|hello+|hey+|namaste|namaskar|good\s(morning|afternoon|evening))\b/i

/**
 * Looks for an application ID in the text.
 *  - { found: true, app }      an ID (or its 6-digit number) matches a sample
 *  - { found: false, token }   it looks like an ID but is not in the sample data
 *  - null                      no ID in the message
 */
function lookupApplication(text) {
  const upper = text.toUpperCase()

  const exact = sampleApplications.find((app) =>
    upper.includes(String(app.id).toUpperCase()),
  )
  if (exact) return { found: true, app: exact }

  const idLike = upper.match(/\bODI-[A-Z0-9-]{3,}/)
  if (idLike) return { found: false, token: idLike[0] }

  // A bare 6-digit number, e.g. "004821"
  const numbers = upper.match(/\b\d{6}\b/g) || []
  for (const number of numbers) {
    const hit = sampleApplications.find((app) => String(app.id).endsWith(`-${number}`))
    if (hit) return { found: true, app: hit }
  }

  return null
}

/** The whole engine: text in, structured reply out. */
function getResponse(text) {
  const lookup = lookupApplication(text)
  if (lookup?.found) return applicationResponse(lookup.app)
  if (lookup) return notFoundResponse(lookup.token)

  const intent = INTENTS.find((item) => matches(text, item.keywords))
  if (intent) return intent.respond()

  if (GREETING.test(text)) return greetingResponse()
  return fallbackResponse()
}

/* ========================================================================
   DISPLAY COMPONENTS
   ======================================================================== */

function ApplicationCard({ data }) {
  const StatusIcon = STATUS_ICON[data.statusKey] || HelpCircle

  return (
    <div className={`ai-card ai-card--${data.statusKey}`}>
      <dl className="ai-card__facts">
        <div>
          <dt>Application ID</dt>
          <dd className="ai-mono">{data.id}</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>{data.service}</dd>
        </div>
        <div>
          <dt>Current stage</dt>
          <dd>{data.stage}</dd>
        </div>
        <div>
          <dt>Expected completion</dt>
          <dd>{data.expectedOn}</dd>
        </div>
        <div>
          <dt>Accountability status</dt>
          <dd>
            <span className={`ai-flag ai-flag--${data.statusKey}`}>
              <StatusIcon size={14} />
              {data.statusLabel}
            </span>
          </dd>
        </div>
        <div>
          <dt>Timing</dt>
          <dd>{data.timing}</dd>
        </div>
      </dl>

      <div className="ai-card__action">
        <p className="ai-card__action-label">
          <Lightbulb size={15} />
          Recommended next action
        </p>
        <p className="ai-card__action-title">{data.actionTitle}</p>
        <p className="ai-card__action-text">{data.actionText}</p>
      </div>
    </div>
  )
}

function Block({ block }) {
  switch (block.type) {
    case 'p':
      return <p>{block.text}</p>
    case 'ul':
      return (
        <ul className="ai-list ai-list--ul">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol className="ai-list ai-list--ol">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      )
    case 'note':
      return (
        <p className="ai-note">
          <Info size={15} />
          <span>{block.text}</span>
        </p>
      )
    case 'card':
      return <ApplicationCard data={block.data} />
    default:
      return null
  }
}

function AssistantContent({ body, onAsk }) {
  return (
    <>
      {body.blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}

      {body.links.length > 0 && (
        <div className="ai-links">
          {body.links.map((link) => (
            <Link
              key={link.to + link.label}
              to={link.to}
              className={`ai-link ${link.primary ? 'ai-link--primary' : 'ai-link--outline'}`}
            >
              {link.label}
              <ArrowRight size={16} />
            </Link>
          ))}
        </div>
      )}

      {body.chips.length > 0 && (
        <div className="ai-followups">
          <p className="ai-followups__label">Try asking</p>
          <div className="ai-chips">
            {body.chips.map((chip) => (
              <button
                key={chip}
                type="button"
                className="ai-chip"
                onClick={() => onAsk(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function Message({ message, onAsk }) {
  const isUser = message.role === 'user'
  const date = new Date(message.createdAt)
  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className={`ai-msg ai-msg--${message.role}`}>
      <span className="ai-msg__avatar" aria-hidden="true">
        {isUser ? <User size={18} /> : <Bot size={18} />}
      </span>
      <div className="ai-msg__main">
        <div className="ai-bubble">
          {isUser ? (
            <p>{message.body}</p>
          ) : (
            <AssistantContent body={message.body} onAsk={onAsk} />
          )}
        </div>
        <p className="ai-msg__meta">
          {isUser ? 'You' : 'LokSetu AI'} ·{' '}
          <time dateTime={date.toISOString()}>{time}</time>
        </p>
      </div>
    </div>
  )
}

/* ========================================================================
   PAGE
   ======================================================================== */

function AIAssistant() {
  const [messages, setMessages] = useState(() => [
    makeMessage('assistant', welcomeBody()),
  ])
  const [input, setInput] = useState('')
  const logRef = useRef(null)

  // Auto-scroll: bring the newest message into view, starting from its top
  // so a long answer is read from the beginning.
  useEffect(() => {
    const log = logRef.current
    const last = log?.lastElementChild
    if (!log || !last) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    log.scrollTo({
      top: Math.max(last.offsetTop - 8, 0),
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
  }, [messages])

  const send = (rawText) => {
    const text = rawText.trim()
    if (!text) return

    let body
    try {
      body = getResponse(text)
    } catch {
      body = errorBody()
    }

    setMessages((prev) => [
      ...prev,
      makeMessage('user', text),
      makeMessage('assistant', body),
    ])
    setInput('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    send(input)
  }

  const handleClear = () => {
    setMessages([makeMessage('assistant', welcomeBody())])
    setInput('')
  }

  return (
    <DashboardLayout title="AI Assistant">
      <p className="ai-banner">
        <Info size={16} />
        <span>
          <strong>Guided assistant prototype:</strong> answers come from a
          built-in set of rules and fictional sample data. No AI language model
          is connected, and this assistant cannot access any real government
          record.
        </span>
      </p>

      <section className="ai-chat" aria-label="Chat with LokSetu AI">
        <header className="ai-chat__head">
          <span className="ai-chat__avatar" aria-hidden="true">
            <Bot size={22} />
          </span>
          <div className="ai-chat__titles">
            <h2>LokSetu AI Assistant</h2>
            <p>Guided assistant · Prototype</p>
          </div>
          <button
            type="button"
            className="ai-clear"
            onClick={handleClear}
            disabled={messages.length <= 1}
          >
            <Trash2 size={16} />
            <span>Clear conversation</span>
          </button>
        </header>

        <div
          className="ai-log"
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-label="Conversation"
          tabIndex={0}
        >
          {messages.map((message) => (
            <Message key={message.id} message={message} onAsk={send} />
          ))}
        </div>

        <div className="ai-suggest">
          <p className="ai-suggest__label">Suggested questions</p>
          <div className="ai-suggest__list">
            {SUGGESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                className="ai-chip"
                onClick={() => send(question)}
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        <form className="ai-input" onSubmit={handleSubmit}>
          <label htmlFor="ai-input-field" className="ai-sr-only">
            Type your question or an application ID
          </label>
          <input
            id="ai-input-field"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or type an application ID"
            autoComplete="off"
            maxLength={300}
          />
          <button
            type="submit"
            className="ai-send"
            aria-label="Send message"
            disabled={input.trim() === ''}
          >
            <Send size={18} />
          </button>
        </form>
        <p className="ai-input__hint">
          Your messages stay in this browser tab and are not sent anywhere.
          Please do not enter personal or sensitive details.
        </p>
      </section>
    </DashboardLayout>
  )
}

export default AIAssistant