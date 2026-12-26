import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import './SiteInfoPage.css';

const SUPPORT_URL = 'https://github.com/manyaagarwal-02/Hire_Mind/issues';

const pages = {
  '/privacy': {
    title: 'Privacy Policy',
    eyebrow: 'Privacy',
    introduction: 'A plain-language overview of how InterviewNest handles information in the current application.',
    sections: [
      {
        title: 'Account and interview information',
        body: 'InterviewNest processes account details, interview answers, reports, and recruiter assignments to provide account, practice, and interview features.',
      },
      {
        title: 'AI features',
        body: 'Messages and interview answers submitted for AI feedback are sent to the InterviewNest backend and may be processed by the AI provider configured by the service operator. Avoid submitting sensitive personal information.',
      },
      {
        title: 'Browser storage and session cookies',
        body: 'Assistant chat history is stored in this browser until it is cleared. Authentication uses a seven-day HttpOnly, SameSite=Lax cookie; the Secure flag is enabled in production.',
      },
      {
        title: 'Camera and microphone',
        body: 'Live interview features request camera or microphone access only when you use them and grant browser permission. Live media uses browser real-time connections and may use configured TURN services.',
      },
      {
        title: 'Details requiring publication',
        body: 'The service operator must publish approved information about data retention, provider terms, privacy requests, jurisdiction, and the responsible privacy contact before public launch.',
      },
    ],
  },
  '/terms': {
    title: 'Terms',
    eyebrow: 'Terms of use',
    introduction: 'A product-use summary for InterviewNest. These terms are a draft and are not a substitute for the operator-approved agreement.',
    sections: [
      {
        title: 'Use of the service',
        body: 'Use InterviewNest only for lawful interview practice, interview coordination, and recruitment activities. Keep your account credentials private and use only the role and access assigned to you.',
      },
      {
        title: 'AI feedback',
        body: 'AI-generated questions and feedback can be incomplete or inaccurate. They are advisory and must not replace human judgment; recruiters remain responsible for hiring decisions.',
      },
      {
        title: 'Availability and permissions',
        body: 'Some features depend on browser permissions, network connectivity, and external AI, email, avatar, or real-time communication providers.',
      },
      {
        title: 'Before public launch',
        body: 'The service operator must approve the complete agreement, including eligibility, acceptable-use rules, liability terms, governing law, and contact details.',
      },
    ],
  },
  '/support': {
    title: 'Support',
    eyebrow: 'Help',
    introduction: 'Report an InterviewNest issue through the project’s public GitHub issue tracker.',
    sections: [
      {
        title: 'Report a problem',
        body: 'Describe what happened, the page you were using, and steps to reproduce it. Do not include passwords, session tokens, private interview answers, or other sensitive personal information in a public issue.',
      },
    ],
    action: {
      href: SUPPORT_URL,
      label: 'Open InterviewNest support issues',
    },
  },
};

function SiteInfoPage() {
  const { pathname } = useLocation();
  const page = pages[pathname];

  if (!page) return null;

  return (
    <div className="site-info-page">
      <header className="site-info-header">
        <Link className="site-info-logo" to="/" aria-label="InterviewNest home">
          <span className="site-info-logo-icon" aria-hidden="true"><Sparkles size={18} /></span>
          <span>InterviewNest</span>
        </Link>
        <Link className="site-info-home-link" to="/">Back to InterviewNest</Link>
      </header>

      <main className="site-info-main" aria-labelledby="site-info-title">
        <span className="site-info-eyebrow">{page.eyebrow}</span>
        <h1 id="site-info-title">{page.title}</h1>
        <p className="site-info-intro">{page.introduction}</p>

        {page.sections && (
          <div className="site-info-sections">
            {page.sections.map((section) => (
              <section key={section.title}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
        )}

        {page.action && (
          <a
            className="site-info-action"
            href={page.action.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {page.action.label}
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        )}

        {pathname !== '/support' && (
          <p className="site-info-review-note" role="note">
            Draft for service-owner review. Final approved legal text and contact details are required before public launch.
          </p>
        )}
      </main>

      <footer className="site-info-footer">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/support">Support</Link>
        <p>© 2026 Er. Pankaj Kumar 😊</p>
      </footer>
    </div>
  );
}

export default SiteInfoPage;
