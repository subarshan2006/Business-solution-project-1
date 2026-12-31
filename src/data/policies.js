export const POLICY_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/refund-policy', label: 'Cancellation & Refund' },
  { to: '/cookie-policy', label: 'Cookie Policy' },
  { to: '/child-safety-policy', label: 'Child Privacy & Safety' },
  { to: '/grievance-policy', label: 'Grievance & Contact' },
]

export const POLICY_META = {
  businessName: 'Nxt Step Tutoring',
  operatorName: 'Kavitha JR (Online Math Tutor)',
  website: 'https://nxtsteptutoring.com',
  email: 'kavitha.nextsteptutoring@gmail.com',
  whatsappDisplay: '+91 86109 33559',
  whatsappUrl: 'https://wa.me/918610933559',
  effectiveDate: 'December 25, 2026',
  lastUpdated: 'December 31, 2026',
}

export const POLICIES = {
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    subtitle:
      'How Nxt Step Tutoring collects, uses, stores, and safeguards personal information in line with Indian privacy law, including the Digital Personal Data Protection Act, 2023 (DPDP Act, 2023) and its phased implementation rules.',
    icon: 'shield-checkmark-outline',
    sections: [
      {
        heading: '1. Scope & Data Fiduciary Details',
        paragraphs: [
          'This Privacy Policy applies to the Nxt Step Tutoring website (https://nxtsteptutoring.com) and our online mathematics tutoring services operated by Kavitha JR. Where applicable under India’s Digital Personal Data Protection Act, 2023 ("DPDP Act, 2023") and its phased implementation rules, Nxt Step Tutoring acts as the Data Fiduciary in respect of personal data collected directly through our website, enquiries, enrollment forms, and tutoring communications.',
          'We serve students across multiple regions (including the United States, Canada, the United Kingdom, and international curricula) across EST, CST, PST, and global time zones. For any privacy questions, you may reach us at kavitha.nextsteptutoring@gmail.com.',
        ],
      },
      {
        heading: '2. Personal Information Collected',
        paragraphs: [
          'We collect only the information reasonably necessary to respond to enquiries, onboard students, conduct one-on-one online tutoring sessions, share academic records, and manage end-of-month billing:',
        ],
        bullets: [
          'Parent / Guardian & Enquiry Details: Name, email address, WhatsApp or phone number, time zone, and message details submitted via email, WhatsApp, or our external Google Forms enrollment/availability form.',
          'Student Information (Provided by Parent/Guardian or Adult Learner): Student name or identifier, grade level, curriculum (e.g., US, Canadian, UK, or IB), learning goals, and academic progress/homework notes.',
          'Student Record Lookup: On the Student Record page (/studentrecords), authorized users enter an assigned student identifier (slug) to view a published academic record document.',
          'Tutor & Admin Portal Information: Authorized tutors and administrators sign in via Google Sign-In on /tutor-portal (/tutor-login), which accesses their verified Google name, email address, and profile photo. Tutors submit completed session report details (date, student name, session number, subject, session type, ratings, homework status, and remarks). Authorized administrators connecting Google Classroom can view active classrooms, upload session PDFs, and compose session updates (session number, topics, remarks, and recipient email addresses).',
          'Technical & Browser Storage Data: Browser theme preference ("dark" or "light") stored in localStorage, transient redirect path handling for single-page navigation, temporary Google Sign-In/OAuth session tokens in sessionStorage, and locally saved Google Classroom session update drafts, PDFs, and delivery history in browser IndexedDB (with localStorage metadata fallback).',
        ],
      },
      {
        heading: '3. Purpose of Collecting & Using Personal Information',
        paragraphs: [
          'Personal information is collected and processed strictly for specified, lawful purposes:',
        ],
        bullets: [
          'Responding to parent, guardian, or student enquiries and scheduling introductory trial sessions.',
          'Delivering personalized one-on-one online math tutoring aligned with the student’s curriculum and grade level.',
          'Maintaining and sharing class notes, homework corrections, and progress updates with parents/guardians.',
          'Calculating and communicating end-of-month session totals and fees strictly for classes attended.',
          'Complying with applicable Indian laws, responding to grievances or rights requests, and preventing misuse of student record links.',
        ],
      },
      {
        heading: '4. Data Storage, Protection & Retention',
        paragraphs: [
          'Our website is a static single-page web application hosted on GitHub Pages over HTTPS. Enquiry and enrollment submissions sent via Google Forms, Email, WhatsApp, or Google Docs (for student records) are stored within those respective third-party service accounts.',
          'In the Tutor & Admin Portal (/tutor-portal), Google Sign-In session info and Google Classroom OAuth access tokens are stored strictly client-side in your browser’s sessionStorage and are cleared upon logout, disconnection, or expiry. Admin session update drafts, attached PDF files, and saved/submitted update history are stored locally in your browser’s IndexedDB (with localStorage metadata fallback) and are not persisted on a custom backend server. When submitted by an admin, PDFs are uploaded to the connected Google Drive folder ("Nxt Step Tutoring - Session PDFs"), announcements are posted to the selected Google Classroom, and emails are sent through the connected Gmail account.',
          'Student records displayed via /studentrecords are accessed through non-listed student identifiers rather than a public directory, and source student mapping files in the repository are encrypted at rest during source storage.',
        ],
        callout: {
          title: 'Retention & Security Details Pending Confirmation',
          items: [
            'Specific data retention periods (how long parent/student contact records, Google Form responses, and Google Docs student records are retained after tutoring ends) are not automated on this site and are pending formal confirmation by Nxt Step Tutoring.',
            'Specific internal access-control, device-security, and backup procedures beyond standard HTTPS hosting and third-party provider safeguards are pending confirmation.',
            'Legal entity registration type and physical correspondence address (if applicable) are pending confirmation.',
          ],
        },
      },
      {
        heading: '5. Third-Party Services & Data Sharing',
        paragraphs: [
          'Nxt Step Tutoring does not sell, rent, or trade personal data. We rely on the following third-party platforms solely to operate our website and deliver tutoring:',
        ],
        bullets: [
          'Google Forms: Used for the "Enroll now" and "Check Availability" registration/enquiry links.',
          'Google Docs: Used to host embedded student homework/progress records on /studentrecords.',
          'Google Identity Services, Google Classroom, Google Drive & Gmail APIs: Used on /tutor-portal for authorized Google Sign-In, listing active classrooms, reading classroom roster email suggestions, uploading session PDFs via drive.file, publishing classroom announcements, and sending session update emails to designated recipients.',
          'FormSubmit: Used by authorized tutors on /tutor-portal to deliver completed session report submissions to kavitha.nextsteptutoring@gmail.com.',
          'Video Conferencing Platforms: Zoom, Google Meet, or Microsoft Teams (selected per family preference) for live 1-on-1 sessions.',
          'Communication Channels: Gmail/Email and WhatsApp (+91 86109 33559) for enquiries, scheduling, and parent updates.',
          'Web Infrastructure & Assets: GitHub Pages (hosting), Google Fonts (Poppins typography), and unpkg CDN (Ionicons UI icons).',
          'External Partner Referral: Our Contact page links to Jivanaut Test Prep (jivanauttestprep.com) for families seeking Life Sciences tutoring. Clicking external links takes you to independent websites governed by their own privacy policies.',
        ],
      },
      {
        heading: '6. Google OAuth Connection & Google API Services',
        paragraphs: [
          'Nxt Step Tutoring uses Google Identity Services and Google OAuth 2.0 on /tutor-portal (/tutor-login) to authenticate authorized tutors and allow authorized administrators to connect Google Classroom, Google Drive, and Gmail directly from their browser. Our access to and use of Google user data is strictly governed by this section and the Google API Services User Data Policy (https://developers.google.com/terms/api-data-user-data-policy), including its Limited Use requirements.',
        ],
        bullets: [
          'Google Data Accessed: Limited strictly to the OAuth scopes explicitly approved on the Google consent screen: basic Google account identity (openid, email, profile — name, verified email address, and profile image) for portal access; and for authorized administrators connecting Google Classroom: active Google Classrooms (classroom.courses.readonly), enrolled student names and emails for recipient suggestions (classroom.rosters.readonly, classroom.profile.emails), publishing session update announcements (classroom.announcements), uploading session PDF files into a dedicated "Nxt Step Tutoring - Session PDFs" Drive folder (drive.file), and sending session update emails with attached PDFs to specified parent/student email addresses (gmail.send).',
          'Purpose & Limited Use Commitment: Google user data is used exclusively to operate user-facing tutoring and classroom administration workflows (verifying authorized tutor/admin access, displaying classrooms, attaching session PDFs to classroom announcements, and emailing session updates to designated recipients). We do not use Google user data for targeted advertising, marketing profiling, selling or transferring data to data brokers, or training generalized artificial intelligence or machine learning models.',
          'No Unauthorized Human Access or Sharing: We do not share Google user data with third parties except as strictly necessary to execute the user-initiated Classroom announcement, Google Drive PDF attachment, or Gmail email delivery, comply with applicable law, or protect against security/abuse incidents. Human access to Google user data is prohibited unless explicit affirmative consent is granted, it is necessary for security or abuse investigation, or it is required by law.',
          'Storage & Security: All Google API requests occur directly between your browser and Google’s servers over encrypted HTTPS/TLS. OAuth access tokens are stored solely in temporary browser sessionStorage (never persisted on an external server database) and are cleared upon logout, disconnection, or token expiry. Locally saved classroom drafts and PDFs reside in your browser’s IndexedDB until you delete them.',
          'Revoking Google OAuth Access & Data Deletion: You may disconnect Google Classroom inside the Admin Portal at any time, revoke app permissions in your Google Account security settings (https://myaccount.google.com/permissions), delete saved drafts/history directly within the portal, or email kavitha.nextsteptutoring@gmail.com to request assistance with data deletion.',
        ],
      },
      {
        heading: '7. LinkedIn API Integration & Embedded LinkedIn Posts',
        paragraphs: [
          'Where Nxt Step Tutoring integrates the LinkedIn API or embeds official LinkedIn posts to display public Company Page updates on https://nxtsteptutoring.com, we adhere to applicable LinkedIn API Terms of Use and the following principles:',
        ],
        bullets: [
          'Current Status: As of the Effective Date, live LinkedIn API integration and embedded LinkedIn post feeds are not active in the website codebase (the LinkedIn icon currently uses a placeholder link).',
          'Types of LinkedIn Data Accessed (When Enabled): Limited strictly to public Nxt Step Tutoring Company Page posts, post text, media links, publication timestamps, and any public page metadata permitted under the authorized LinkedIn API scopes. We do not access private LinkedIn member profiles, private messages, or unrelated personal connections of website visitors.',
          'Purpose & Collection Frequency: Used solely to showcase public educational announcements and tutoring updates from our official Company Page. Exact API polling/refresh frequency and temporary server/cache storage periods will be configured within LinkedIn API Terms of Use limits and confirmed prior to activation.',
          'OAuth Authorization & Consent Withdrawal: Any LinkedIn API access relies on explicit OAuth 2.0 authorization granted by the Nxt Step Tutoring Company Page administrator. Consent may be withdrawn at any time by revoking app access in LinkedIn Account Settings ("Permitted Services") or by emailing kavitha.nextsteptutoring@gmail.com.',
          'LinkedIn Data Deletion Requests: Upon OAuth consent withdrawal or upon receiving a valid deletion request at kavitha.nextsteptutoring@gmail.com, cached LinkedIn Company Page content and associated tokens will be deleted from our systems.',
        ],
        callout: {
          title: 'LinkedIn Configuration Pending Confirmation',
          items: [
            'Official LinkedIn Company Page URL, approved LinkedIn Developer App scopes, sync/collection interval, and cache retention duration will be confirmed and documented here before LinkedIn API integration is enabled.',
          ],
        },
      },
      {
        heading: '8. Children’s Privacy & Parental Consent',
        paragraphs: [
          'Because Nxt Step Tutoring provides online mathematics tutoring to elementary, middle, and high school students (including minors under 18), enrollment, scheduling, and billing communications are conducted with parents or legal guardians.',
          'In accordance with Section 9 of the DPDP Act, 2023 and its phased implementation rules, we require verifiable consent from a parent or lawful guardian before collecting or processing personal data of a child. We do not undertake tracking, behavioral monitoring, or targeted advertising directed at children.',
        ],
      },
      {
        heading: '9. Your Privacy Rights & Data Requests',
        paragraphs: [
          'Under the DPDP Act, 2023 (and applicable consumer protection principles), parents/guardians and eligible users ("Data Principals") have the right to:',
        ],
        bullets: [
          'Access Information: Request confirmation of whether we process your personal data and a summary of such data and processing activities.',
          'Correction & Updating: Request correction of inaccurate or incomplete personal data, or updating of student/contact details.',
          'Erasure / Deletion: Request deletion of personal data that is no longer necessary for the purpose collected, unless retention is required by law.',
          'Withdraw Consent: Withdraw previously given consent at any time (noting that withdrawing consent for essential communication/tutoring data may prevent continuation of sessions).',
          'Grievance Redressal & Nomination: Raise complaints with us directly or nominate another individual to exercise rights on your behalf in accordance with DPDP rules.',
        ],
      },
      {
        heading: '10. Policy Updates & Contact Information',
        paragraphs: [
          'We may update this Privacy Policy from time to time to reflect changes in our tutoring practices, third-party integrations (such as Google OAuth or LinkedIn API activation), or phased notifications under Indian law. The "Last Updated" date at the top of this page indicates the latest revision.',
          'To submit any privacy enquiry, consent withdrawal, or data access/correction/deletion request, email kavitha.nextsteptutoring@gmail.com or review our Grievance and Contact Policy.',
        ],
      },
    ],
  },

  'terms-and-conditions': {
    slug: 'terms-and-conditions',
    title: 'Terms and Conditions',
    subtitle:
      'Terms governing access to https://nxtsteptutoring.com and participation in online mathematics tutoring services provided by Nxt Step Tutoring.',
    icon: 'document-text-outline',
    sections: [
      {
        heading: '1. Acceptance & Website Usage',
        paragraphs: [
          'By accessing or using https://nxtsteptutoring.com ("Website"), you agree to comply with these Terms and Conditions. Public informational and legal pages on the Website are accessible without login, while the Tutor & Admin Portal (/tutor-portal and /tutor-login) is restricted exclusively to pre-authorized tutor and administrator Google accounts.',
          'You agree not to misuse the Website, attempt unauthorized access to private student records (/studentrecords/:slug) or restricted portal routes, scrape content, or interfere with Website availability.',
        ],
      },
      {
        heading: '2. Eligibility to Use Tutoring Services',
        paragraphs: [
          'Tutoring services are intended for school students (elementary through high school) and eligible learners seeking mathematics support across US, Canadian, UK, or international/IB curricula.',
          'Where a student is a minor under applicable law (including under 18 years of age in India), enrollment, scheduling consent, and payment arrangements must be agreed to by a parent or legal guardian.',
        ],
      },
      {
        heading: '3. Tutoring Service Terms',
        paragraphs: [
          'Nxt Step Tutoring provides personalized, one-on-one online mathematics tutoring conducted by Kavitha JR. Sessions cover concept building, homework assistance, exam preparation, and optional early-morning exam revision sessions booked separately as needed.',
          'Live sessions are conducted online via Zoom, Google Meet, or Microsoft Teams across EST, CST, PST, and other mutually agreed time zones. An introductory or trial session may be arranged to assess fit and learning goals.',
        ],
      },
      {
        heading: '4. Student, Parent & Tutor Responsibilities',
        bullets: [
          'Parent / Guardian Responsibilities: Provide accurate contact and curriculum information during enrollment, ensure minor students have a quiet environment and parental oversight as appropriate, communicate schedule changes promptly, and review progress updates.',
          'Student Responsibilities: Attend sessions on time, participate respectfully, bring relevant schoolwork/questions, and maintain academic honesty (tutoring supports genuine understanding rather than completing graded tests on a student’s behalf).',
          'Tutor Responsibilities: Deliver patient, structured 1-on-1 instruction tailored to the student’s curriculum and pace, update student records after sessions, and maintain regular communication with parents.',
          'Technical Requirements: Both parties require a reliable internet connection and compatible device to join Zoom, Google Meet, or Microsoft Teams.',
        ],
      },
      {
        heading: '5. Class Scheduling & Attendance',
        paragraphs: [
          'Session timings are scheduled flexibly based on mutual availability across EST, CST, PST, and global time zones. Changes to scheduled times or requests for extra exam revision sessions are coordinated directly via email (kavitha.nextsteptutoring@gmail.com) or WhatsApp (+91 86109 33559).',
        ],
      },
      {
        heading: '6. Payment Conditions (Existing Practices)',
        paragraphs: [
          'Nxt Step Tutoring follows a transparent "No Advance Payment" practice, prioritizing classes over upfront fees:',
        ],
        bullets: [
          'No Advance Payment: Families pay at the end of the month strictly for the tutoring sessions actually attended.',
          'No Extra Fees: There is no admission fee, no pre-cancellation fee, and no post-cancellation fee.',
          'Pricing Disclosure: Session rates are shared directly upon enquiry via email or WhatsApp prior to starting regular classes.',
        ],
        callout: {
          title: 'Payment & Legal Details Pending Confirmation',
          items: [
            'Accepted payment methods/gateways, billing currencies, monthly invoice issuance dates, and payment due-date windows are communicated directly to families and are pending formal confirmation for inclusion here.',
            'Minimum advance notice expectations for rescheduling (if any) are pending confirmation.',
            'Business legal registration details and formal governing jurisdiction city/state in India are pending confirmation.',
          ],
        },
      },
      {
        heading: '7. Intellectual Property Rights',
        paragraphs: [
          'All original text, branding ("Nxt Step Tutoring"), lesson notes, worksheets, homework correction samples, and Website layout materials are the intellectual property of Nxt Step Tutoring / Kavitha JR unless otherwise credited. Materials shared with a student are for personal educational use only and may not be republished, sold, or redistributed commercially without prior written permission.',
        ],
      },
      {
        heading: '8. Google OAuth Connection, Tutor Portal & Connected Google Services',
        paragraphs: [
          'When you sign in to the Tutor & Admin Portal (/tutor-portal) or connect a Google account with Nxt Step Tutoring via Google OAuth 2.0, the following terms apply in addition to the rest of these Terms and Conditions:',
        ],
        bullets: [
          'Authorized Roles & Scope Consent: Standard tutor login is restricted to pre-authorized tutor Google accounts for submitting completed session reports. One-step Admin Google Classroom login is restricted to pre-authorized administrator accounts and requests only the OAuth scopes displayed on the Google consent screen (basic profile identity, Google Classroom courses, rosters, and announcements, Google Drive drive.file PDF storage, and Gmail gmail.send delivery).',
          'Permitted Use & Google Limited Use Compliance: Access to Google data is used solely to support authorized tutoring and classroom administration workflows—authenticating authorized users, displaying active classrooms, uploading session PDFs to Google Drive, publishing classroom announcements, and emailing session updates to designated parent or student recipients—and strictly complies with our Privacy Policy and the Google API Services User Data Policy (Limited Use requirements).',
          'Local Browser Drafts & Administrator Responsibility: Session update drafts, PDFs, and delivery history saved in the Admin Portal are stored locally in your browser (IndexedDB / sessionStorage). Authorized administrators are responsible for verifying recipient email addresses, classroom selections, and uploaded PDF content prior to publishing announcements or sending emails.',
          'Prohibited Conduct: You must not misuse the Google OAuth connection, attempt unauthorized access to another user’s classrooms or student records, circumvent security or API rate limits, or use connected Google services for unlawful, spam, or unauthorized automated activities.',
          'Independent Service & Google Terms: Nxt Step Tutoring is independent of Google LLC. Your use of Google services remains subject to Google’s Terms of Service and Privacy Policy, and Nxt Step Tutoring is not responsible for Google outages, API changes, or Google Workspace policy restrictions.',
          'Disconnection & Termination: You may disconnect Google Classroom inside the portal, log out to clear session tokens, or revoke Google OAuth access at any time via your Google Account permissions (https://myaccount.google.com/permissions) or by emailing kavitha.nextsteptutoring@gmail.com. We may suspend or revoke portal access immediately if we detect misuse, security risks, or non-compliance with these Terms.',
        ],
      },
      {
        heading: '9. Third-Party Links & Partner Recommendations',
        paragraphs: [
          'Our Website includes links to third-party platforms (such as Google Forms, Google Docs, WhatsApp, and our recommended Life Sciences partner, Jivanaut Test Prep). Nxt Step Tutoring is not responsible for the content, availability, services, or privacy practices of external websites.',
        ],
      },
      {
        heading: '10. Limitation of Liability & Disclaimer',
        paragraphs: [
          'While Nxt Step Tutoring is dedicated to building strong mathematical understanding and confidence, specific academic grades or standardized exam scores depend on multiple factors, including student effort and school assessment criteria, and cannot be legally guaranteed.',
          'To the maximum extent permitted by applicable Indian law, Nxt Step Tutoring shall not be liable for indirect or consequential damages, or for session disruptions caused by third-party video conferencing outages, third-party API/OAuth service disruptions, internet failures, or events beyond reasonable control.',
        ],
      },
    ],
  },

  'refund-policy': {
    slug: 'refund-policy',
    title: 'Cancellation and Refund Policy',
    subtitle:
      'Clear explanation of our No Advance Payment model, class cancellations, rescheduling, and billing/refund eligibility.',
    icon: 'receipt-outline',
    sections: [
      {
        heading: '1. Existing Payment Arrangement: No Advance Payment',
        paragraphs: [
          'Unlike services that require upfront monthly packages or retainers, Nxt Step Tutoring operates on a "No Advance Payment" policy:',
        ],
        bullets: [
          'End-of-Month Billing: Payment is made at the end of the month solely for the tutoring sessions actually attended.',
          'No Admission Fee: There is no registration or admission fee to begin tutoring.',
          'No Cancellation Fees: There is no pre-cancellation fee and no post-cancellation fee for cancelled classes.',
        ],
      },
      {
        heading: '2. Class Cancellation Procedures',
        paragraphs: [
          'Parents, guardians, or adult students may cancel an upcoming session by notifying Kavitha JR directly via email (kavitha.nextsteptutoring@gmail.com) or WhatsApp (+91 86109 33559).',
          'Because payment is collected only after the month for sessions attended, cancelled classes are simply not included in your end-of-month session count.',
        ],
      },
      {
        heading: '3. Missed & Rescheduled Sessions',
        paragraphs: [
          'If a student needs to reschedule a class or misses a session, please inform us as early as possible via email or WhatsApp so we can coordinate a mutually convenient replacement slot based on availability.',
          'Consistent with our stated "No pre-cancellation fee! No post-cancellation fee!" policy, families are not charged cancellation penalties for unattended sessions.',
        ],
        callout: {
          title: 'Scheduling & Refund Timelines Pending Confirmation',
          items: [
            'Preferred advance-notice window for routine rescheduling (if any) and specific policy for repeated unnotified no-shows are pending confirmation.',
            'Exact refund processing timeframe and payment-method reversal timelines (where an overpayment or billing adjustment occurs) are pending confirmation.',
          ],
        },
      },
      {
        heading: '4. Payment & Refund Eligibility',
        paragraphs: [
          'Because tuition is billed in arrears at month-end strictly for attended sessions, prepaid tuition balances ordinarily do not exist. However, a refund or billing adjustment may be requested in situations such as:',
        ],
        bullets: [
          'Duplicate Payment: An accidental duplicate transfer for the same monthly statement.',
          'Billing Calculation Error: A discrepancy in the count of attended sessions or agreed hourly/session rate.',
          'Voluntary Advance or Overpayment: Any amount mistakenly paid in excess of attended sessions.',
        ],
      },
      {
        heading: '5. How to Request a Billing Review or Refund',
        paragraphs: [
          'To report a billing discrepancy or request a refund for an overpayment/duplicate charge, email kavitha.nextsteptutoring@gmail.com with the student’s name, billing month, and payment reference details. Approved adjustments or refunds will be coordinated directly with the parent/guardian.',
        ],
      },
    ],
  },

  'cookie-policy': {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    subtitle:
      'Information about browser storage, essential functionality, third-party services, and embedded content on https://nxtsteptutoring.com.',
    icon: 'options-outline',
    sections: [
      {
        heading: '1. What Are Cookies & Browser Storage?',
        paragraphs: [
          'Cookies are small text files placed on your browser by websites you visit. Websites also use browser storage mechanisms such as localStorage and sessionStorage to remember user preferences or handle page navigation smoothly.',
        ],
      },
      {
        heading: '2. Essential Storage & Cookies Used on This Website',
        paragraphs: [
          'The Nxt Step Tutoring website itself is a static React application and does not currently set authentication cookies or first-party marketing/tracking cookies. It uses only essential client-side browser storage:',
        ],
        table: {
          headers: ['Storage Key / Type', 'Provider', 'Purpose'],
          rows: [
            [
              'theme (localStorage)',
              'Nxt Step Tutoring (First-party)',
              'Remembers your selected Dark or Light visual theme across visits.',
            ],
            [
              'redirect (sessionStorage)',
              'Nxt Step Tutoring (First-party)',
              'Transiently supports GitHub Pages single-page route restoration when opening deep links directly.',
            ],
          ],
        },
      },
      {
        heading: '3. Analytics & Third-Party Cookies',
        paragraphs: [
          'As of the Effective Date, Nxt Step Tutoring does not embed Google Analytics, Meta Pixel, or third-party advertising trackers in this website’s codebase.',
          'However, when you use certain interactive features or external embeds on our site, third-party providers may set cookies or collect technical request data under their own policies:',
        ],
        bullets: [
          'Google Docs Embeds (/studentrecords/:slug): Viewing an embedded student record loads content from docs.google.com, which may involve Google cookies or session identifiers.',
          'Google Forms Links ("Enroll now" / "Check Availability"): Opening our enrollment form redirects to docs.google.com/forms under Google’s cookie and privacy policies.',
          'Font & Icon Delivery: Google Fonts and unpkg (Ionicons) serve typography and icons over HTTPS.',
          'External Links: Navigating to WhatsApp, Instagram, LinkedIn, or Jivanaut Test Prep subjects your visit to those third-party sites’ cookie practices.',
        ],
        callout: {
          title: 'Analytics Confirmation Pending',
          items: [
            'If Nxt Step Tutoring enables privacy-friendly or third-party website analytics in the future, this Cookie Policy will be updated with specific cookie names, providers, purposes, and consent controls prior to activation.',
          ],
        },
      },
      {
        heading: '4. Embedded Social Media Content (LinkedIn)',
        paragraphs: [
          'If Nxt Step Tutoring enables embedded LinkedIn Company Page posts or LinkedIn plugins in the future, LinkedIn may set cookies or process technical browser identifiers when embedded widgets load. Any future embedded social feed will be disclosed here and operated in compliance with LinkedIn API Terms of Use and applicable consent requirements under Indian law.',
        ],
      },
      {
        heading: '5. Managing Your Cookie & Storage Preferences',
        paragraphs: [
          'You can view, block, or delete cookies and site storage (localStorage / sessionStorage) at any time through your web browser settings (e.g., Chrome, Safari, Firefox, Edge). Clearing site storage will reset your saved dark/light theme preference to the default dark theme, without affecting your access to public pages.',
          'For questions regarding cookies or browser storage, contact kavitha.nextsteptutoring@gmail.com.',
        ],
      },
    ],
  },

  'child-safety-policy': {
    slug: 'child-safety-policy',
    title: 'Child Privacy and Safety Policy',
    subtitle:
      'Our commitment to safeguarding minor students’ privacy, parental consent, and online safety during 1-on-1 mathematics tutoring.',
    icon: 'happy-outline',
    sections: [
      {
        heading: '1. Student Information Protection',
        paragraphs: [
          'Nxt Step Tutoring works closely with school-age children and teenagers. We minimize the personal information collected about students to what is strictly required for effective math instruction (such as student first name or identifier, grade, curriculum, and classwork/homework notes).',
          'Individual student records on /studentrecords are accessible only via assigned student identifiers and are not listed in a public student directory. Source student mapping data is encrypted at rest in the project repository.',
        ],
      },
      {
        heading: '2. Parental or Guardian Consent',
        paragraphs: [
          'In line with Section 9 of India’s Digital Personal Data Protection Act, 2023 and its phased implementation rules, all tutoring arrangements for students under 18 require enrollment, scheduling, and verifiable consent from a parent or legal guardian.',
          'Parents and legal guardians may review, update, or request deletion of their child’s personal data or student record at any time by contacting kavitha.nextsteptutoring@gmail.com.',
        ],
      },
      {
        heading: '3. Safe Online Learning Practices',
        bullets: [
          'One-on-One Supervised Environment: All sessions are 1-on-1 (not open public group rooms) via Zoom, Google Meet, or Microsoft Teams.',
          'Parental Presence Encouraged: Parents and guardians are always welcome to sit near or check in on their child’s online sessions, especially for younger learners.',
          'Parent-Centered Communication: Scheduling, progress updates, and billing communications are directed through parents/guardians via email or WhatsApp.',
          'No Behavioral Tracking or Ads: We do not track children across websites, profile children for marketing, or display third-party behavioral advertising.',
        ],
      },
      {
        heading: '4. Student Photo & Video Privacy',
        paragraphs: [
          'Nxt Step Tutoring respects the visual and audio privacy of every student during live video classes. We do not publish student photos, video clips, or personally identifiable student work on social media or this website.',
          'Parent testimonials shown on the Home page display only brief attribution names and general regions as shared by parents. Any sample homework shown on the Student Record demo uses anonymized demonstration content.',
        ],
        callout: {
          title: 'Session Recording Practices Pending Confirmation',
          items: [
            'Whether live sessions are ever recorded (e.g., upon explicit parent request for revision) and how any such recordings would be stored/deleted are pending confirmation. Unless explicitly requested and consented to by a parent/guardian in writing, sessions should not be recorded by either party.',
          ],
        },
      },
      {
        heading: '5. Safety Complaint & Reporting Procedures',
        paragraphs: [
          'If a parent, guardian, or student ever experiences or notices a child safety concern, inappropriate conduct, unauthorized sharing of a student record link, or privacy issue, please report it immediately:',
        ],
        bullets: [
          'Email: kavitha.nextsteptutoring@gmail.com (Subject: "Urgent Child Safety / Privacy Report")',
          'WhatsApp / Direct Contact: +91 86109 33559',
          'Immediate Action: Upon receiving a report, we will pause affected access or links if needed, investigate promptly, and communicate directly with the parent/guardian.',
        ],
      },
    ],
  },

  'grievance-policy': {
    slug: 'grievance-policy',
    title: 'Grievance and Contact Policy',
    subtitle:
      'How parents, students, and website visitors can contact Nxt Step Tutoring, submit complaints, or request data access and deletion.',
    icon: 'chatbubbles-outline',
    sections: [
      {
        heading: '1. Contact Information',
        paragraphs: [
          'Nxt Step Tutoring welcomes questions, feedback, privacy requests, and service complaints through our direct contact channels:',
        ],
        table: {
          headers: ['Channel', 'Details', 'Primary Use'],
          rows: [
            [
              'Email',
              'kavitha.nextsteptutoring@gmail.com',
              'Privacy requests, data deletion, billing queries, formal grievances',
            ],
            [
              'WhatsApp',
              '+91 86109 33559',
              'Scheduling enquiries, class updates, urgent parent communication',
            ],
            [
              'Website',
              'https://nxtsteptutoring.com',
              'Public service information and legal policies',
            ],
          ],
        },
      },
      {
        heading: '2. Complaint Submission Process',
        paragraphs: [
          'To help us review and resolve your concern quickly, please email kavitha.nextsteptutoring@gmail.com with:',
        ],
        bullets: [
          'Your full name and role (Parent/Guardian, Student, or Website Visitor) and preferred return email/phone.',
          'Student name or Student Record identifier (if applicable).',
          'Category of concern (e.g., Tutoring Service, Scheduling/Billing, Child Safety, Website/LinkedIn Content, or Privacy/DPDP Request).',
          'A clear description of the issue, relevant dates, and any supporting screenshots or payment references.',
        ],
      },
      {
        heading: '3. Privacy & Data Deletion Requests',
        paragraphs: [
          'Under India’s Digital Personal Data Protection Act, 2023 (DPDP Act, 2023) and its phased implementation rules, you may email kavitha.nextsteptutoring@gmail.com to:',
        ],
        bullets: [
          'Request access to a summary of personal data held about you or your child.',
          'Request correction or updating of inaccurate contact or student information.',
          'Withdraw consent for future processing or request erasure/deletion of personal data and student record documents.',
          'Request revocation of a Google OAuth connection and deletion of any stored OAuth tokens or cached Google user data.',
          'Request deletion of any cached LinkedIn data or revocation of LinkedIn API consent (where applicable).',
        ],
        paragraphsAfter: [
          'For your protection and child safety, we may ask you to verify your identity (or parental/guardian authority) from the registered email address or WhatsApp number before fulfilling access or deletion requests.',
        ],
      },
      {
        heading: '4. Complaint Resolution Procedures & Statutory Context',
        paragraphs: [
          'Every complaint or privacy request is reviewed directly by Kavitha JR / the designated point of contact at Nxt Step Tutoring. We aim to resolve billing, scheduling, academic, and privacy concerns amicably, transparently, and within applicable statutory timelines notified under the DPDP Act, 2023 and Indian consumer protection laws.',
          'If a Data Principal under the DPDP Act, 2023 is not satisfied with our resolution of a personal-data grievance, they retain the right to escalate the matter to the Data Protection Board of India once operational under the phased implementation rules.',
        ],
        callout: {
          title: 'Grievance Details Pending Confirmation',
          items: [
            'Dedicated Grievance Officer / Data Protection contact designation (if different from Kavitha JR), physical correspondence address, and fixed internal acknowledgement/resolution turnaround hours/days are pending formal confirmation.',
          ],
        },
      },
    ],
  },
}
