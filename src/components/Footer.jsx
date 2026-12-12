import './Footer.css'

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p>
          <strong>
            Lok<span>Setu</span> AI
          </strong>{' '}
          — Bridging citizens and public services.
        </p>
        <p className="footer__note">
          Hackathon prototype. Not an official Government of Odisha website.
        </p>
      </div>
    </footer>
  )
}

export default Footer