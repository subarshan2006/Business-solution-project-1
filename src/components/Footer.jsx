import { Link } from 'react-router-dom'
import { POLICY_LINKS } from '../data/policies'

function Footer({ className = 'site-footer' }) {
  return (
    <footer className={className} aria-label="Site footer">
      <nav className="footer-policy-nav" aria-label="Legal and policy links">
        <ul className="footer-policy-list">
          {POLICY_LINKS.map((item) => (
            <li key={item.to} className="footer-policy-item">
              <Link
                to={item.to}
                className="footer-policy-link"
                onClick={() => window.scrollTo(0, 0)}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="footer-actions">
        <Link
          to="/tutor-portal"
          className="footer-tutor-login-btn"
          onClick={() => window.scrollTo(0, 0)}
        >
          <ion-icon name="lock-closed-outline" aria-hidden="true"></ion-icon>
          <span>Tutor Login</span>
        </Link>
      </div>
      <p className="footer-copyright">
        © 2026 Nxt Step Tutoring (Kavitha JR — Online Math Tutor). All rights reserved.
      </p>
    </footer>
  )
}

export default Footer
