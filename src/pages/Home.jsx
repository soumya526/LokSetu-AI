import { ArrowRight, Eye, Bot, Scale, CheckCircle2, Clock, FileText } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import Button from '../components/Button.jsx'
import FeatureCard from '../components/FeatureCard.jsx'
import './Home.css'

const FEATURES = [
  {
    icon: <Eye size={26} />,
    title: 'Transparent Application Tracking',
    description:
      'Follow your Income Certificate application at every stage, from submission to issue, and see exactly which desk it is on and for how long.',
  },
  {
    icon: <Bot size={26} />,
    title: 'AI-Powered Citizen Assistance',
    description:
      'Get plain-language guidance on required documents, eligibility and next steps, so you apply correctly the first time.',
  },
  {
    icon: <Scale size={26} />,
    title: 'Accountability & Grievance Support',
    description:
      'Delays and unanswered applications are flagged against service timelines, and you can raise a grievance in a few clicks.',
  },
]

const STEPS = [
  { label: 'Application submitted', status: 'done' },
  { label: 'Documents verified', status: 'done' },
  { label: 'Under officer review', status: 'current' },
  { label: 'Certificate issued', status: 'pending' },
]

function Home() {
  return (
    <>
      <Navbar />

      <main>
        {/* ---------- Hero ---------- */}
        <section className="hero" id="about">
          <div className="container hero__inner">
            <div className="hero__content">
              <span className="hero__badge">Odisha Income Certificate · Pilot</span>
              <h1 className="hero__title">
                Public services you can <em>trace</em>, trust and hold{' '}
                <em>accountable</em>.
              </h1>
              <p className="hero__text">
                LokSetu AI is an AI-powered public service accountability platform. It
                helps citizens apply, track and get answers about government services,
                starting with Income Certificates in Odisha.
              </p>
              <div className="hero__actions">
                <Button to="/dashboard" size="lg" icon={<ArrowRight size={20} />}>
                  Get Started
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() =>
                    document
                      .getElementById('features')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  Learn more
                </Button>
              </div>
            </div>

            {/* Illustrative preview card (static sample, not real data) */}
            <aside className="hero__card" aria-label="Sample application tracker">
              <div className="hero__card-head">
                <FileText size={20} />
                <div>
                  <p className="hero__card-title">Income Certificate</p>
                  <p className="hero__card-sub">Sample application</p>
                </div>
              </div>
              <ol className="tracker">
                {STEPS.map((step) => (
                  <li key={step.label} className={`tracker__step is-${step.status}`}>
                    <span className="tracker__icon">
                      {step.status === 'done' && <CheckCircle2 size={20} />}
                      {step.status === 'current' && <Clock size={20} />}
                      {step.status === 'pending' && <span className="tracker__dot" />}
                    </span>
                    <span>{step.label}</span>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>

        {/* ---------- Benefits ---------- */}
        <section className="section" id="features">
          <div className="container">
            <div className="section__head">
              <span className="section__eyebrow">Why LokSetu AI</span>
              <h2 className="section__title">
                A bridge between citizens and the services they are owed
              </h2>
              <p className="section__lead">
                Three core capabilities designed to make public service delivery
                visible, understandable and answerable.
              </p>
            </div>

            <div className="features-grid">
              {FEATURES.map((f) => (
                <FeatureCard key={f.title} {...f} />
              ))}
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section className="section section--tint" id="how-it-works">
          <div className="container">
            <div className="section__head">
              <span className="section__eyebrow">How it works</span>
              <h2 className="section__title">From application to answer in three steps</h2>
            </div>
            <ol className="how">
              <li>
                <span className="how__num">1</span>
                <h3>Apply with guidance</h3>
                <p>Our assistant tells you exactly what is needed.</p>
              </li>
              <li>
                <span className="how__num">2</span>
                <h3>Track every stage</h3>
                <p>See status, responsible desk and time taken.</p>
              </li>
              <li>
                <span className="how__num">3</span>
                <h3>Escalate if delayed</h3>
                <p>Raise a grievance when timelines are missed.</p>
              </li>
            </ol>

            <div className="cta">
              <h2>Ready to see where your application stands?</h2>
              <Button to="/dashboard" size="lg" icon={<ArrowRight size={20} />}>
                Get Started
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}

export default Home