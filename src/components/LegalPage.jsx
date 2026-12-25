import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { POLICIES, POLICY_LINKS, POLICY_META } from '../data/policies'
import Footer from './Footer'

function LegalPage({ policySlug }) {
  const policy = POLICIES[policySlug]

  useEffect(() => {
    if (policy) {
      document.title = `${policy.title} | ${POLICY_META.businessName}`
    }
    window.scrollTo(0, 0)
    return () => {
      document.title = 'Kavitha JR — Online Math Tutor | US & Canada'
    }
  }, [policy])

  if (!policy) {
    return null
  }

  return (
    <article className="legal-page active" data-page={policy.slug}>
      <br />
      <br />
      <header>
        <h2 className="h2 article-title">{policy.title}</h2>
      </header>

      <p className="page-subtitle">{policy.subtitle}</p>

      {/* Effective & Last Updated Dates + Entity Summary */}
      <section className="legal-meta-card content-card" aria-label="Policy metadata">
        <div className="legal-meta-grid">
          <div className="legal-meta-item">
            <span className="legal-meta-label">Organization</span>
            <span className="legal-meta-value">{POLICY_META.businessName}</span>
          </div>
          <div className="legal-meta-item">
            <span className="legal-meta-label">Effective Date</span>
            <span className="legal-meta-value">{POLICY_META.effectiveDate}</span>
          </div>
          <div className="legal-meta-item">
            <span className="legal-meta-label">Last Updated</span>
            <span className="legal-meta-value">{POLICY_META.lastUpdated}</span>
          </div>
          <div className="legal-meta-item">
            <span className="legal-meta-label">Contact Email</span>
            <a href={`mailto:${POLICY_META.email}`} className="legal-meta-link">
              {POLICY_META.email}
            </a>
          </div>
        </div>
      </section>

      {/* Quick switcher between all 6 legal pages */}
      <nav className="legal-switcher" aria-label="All legal policies">
        {POLICY_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`legal-switcher-pill${item.to === `/${policy.slug}` ? ' active' : ''}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Policy Sections */}
      <div className="legal-sections">
        {policy.sections.map((section) => (
          <section className="legal-section content-card" key={section.heading}>
            <h3 className="h3 legal-section-title">{section.heading}</h3>

            {section.paragraphs?.map((text, idx) => (
              <p className="legal-paragraph" key={idx}>
                {text}
              </p>
            ))}

            {section.bullets && (
              <ul className="legal-list">
                {section.bullets.map((bullet, idx) => (
                  <li className="legal-list-item" key={idx}>
                    {bullet}
                  </li>
                ))}
              </ul>
            )}

            {section.paragraphsAfter?.map((text, idx) => (
              <p className="legal-paragraph" key={`after-${idx}`}>
                {text}
              </p>
            ))}

            {section.table && (
              <div className="sessions-table-wrapper legal-table-wrapper">
                <table className="sessions-table">
                  <thead>
                    <tr>
                      {section.table.headers.map((header) => (
                        <th key={header}>{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {row.map((cell, cellIdx) => (
                          <td key={cellIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {section.callout && (
              <div className="legal-callout" role="note">
                <div className="legal-callout-header">
                  <ion-icon name="information-circle-outline" aria-hidden="true"></ion-icon>
                  <h4 className="h4 legal-callout-title">{section.callout.title}</h4>
                </div>
                <ul className="legal-callout-list">
                  {section.callout.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Contact Strip */}
      <section className="legal-contact-box content-card">
        <div className="legal-contact-info">
          <h3 className="h3">Questions or Requests?</h3>
          <p className="legal-paragraph" style={{ marginBottom: 0 }}>
            Reach out to {POLICY_META.businessName} at{' '}
            <a href={`mailto:${POLICY_META.email}`} className="legal-inline-link">
              {POLICY_META.email}
            </a>{' '}
            or on WhatsApp at{' '}
            <a
              href={POLICY_META.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="legal-inline-link"
            >
              {POLICY_META.whatsappDisplay}
            </a>
            .
          </p>
        </div>
        <Link to="/" className="hero-cta-btn secondary legal-home-btn">
          <ion-icon name="home-outline" aria-hidden="true"></ion-icon>
          <span>Back to Home</span>
        </Link>
      </section>

      <Footer />
    </article>
  )
}

export default LegalPage
