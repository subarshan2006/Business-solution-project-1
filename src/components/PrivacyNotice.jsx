import { Link } from 'react-router-dom'

function PrivacyNotice({ context = 'enquiry' }) {
  const isStudentRecord = context === 'student-record'

  return (
    <p className="privacy-notice" role="note">
      <ion-icon name="shield-checkmark-outline" aria-hidden="true"></ion-icon>
      <span>
        {isStudentRecord ? (
          <>
            Student records are provided solely for authorized students and parents/guardians. By
            accessing a record, you acknowledge our{' '}
          </>
        ) : (
          <>
            By submitting an enquiry or enrollment request, you acknowledge that Nxt Step Tutoring
            processes parent/guardian and student contact details solely to respond and coordinate
            tutoring, with parental consent required for minors. Please review our{' '}
          </>
        )}
        <Link
          to="/privacy-policy"
          className="privacy-notice-link"
          onClick={() => window.scrollTo(0, 0)}
        >
          Privacy Policy
        </Link>
        ,{' '}
        <Link
          to="/child-safety-policy"
          className="privacy-notice-link"
          onClick={() => window.scrollTo(0, 0)}
        >
          Child Privacy &amp; Safety Policy
        </Link>
        , and{' '}
        <Link
          to="/terms-and-conditions"
          className="privacy-notice-link"
          onClick={() => window.scrollTo(0, 0)}
        >
          Terms &amp; Conditions
        </Link>
        .
      </span>
    </p>
  )
}

export default PrivacyNotice
