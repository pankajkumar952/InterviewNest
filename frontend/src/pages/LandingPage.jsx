import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  ChartNoAxesColumnIncreasing,
  Check,
  GraduationCap,
  Menu,
  MessageCircle,
  MonitorUp,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Video,
  X,
} from 'lucide-react';
import './LandingPage.css';

const features = [
  {
    icon: Video,
    title: 'Browser Video Interviews',
    description: 'Meet face-to-face in a live interview room with camera and microphone controls.',
  },
  {
    icon: BrainCircuit,
    title: 'AI Interview Practice',
    description: 'Practice with role-focused questions and get feedback on your answers.',
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: 'Answer-Based Reports',
    description: 'Review structured feedback and track your interview practice over time.',
  },
  {
    icon: MonitorUp,
    title: 'Screen Sharing',
    description: 'Share your screen during a live room for collaborative interviews.',
  },
  {
    icon: MessageCircle,
    title: 'Live Chat',
    description: 'Keep conversation and interview coordination together in the room.',
  },
  {
    icon: ShieldCheck,
    title: 'Human-Led Decisions',
    description: 'AI feedback supports practice; recruiters remain responsible for hiring decisions.',
  },
];

const workflows = [
  {
    badge: 'For Candidates',
    icon: GraduationCap,
    title: 'Practice with purpose',
    detail: 'English and Hindi',
    text: 'Choose a role, practice by voice or text, and review answer-based feedback.',
  },
  {
    badge: 'For Recruiters',
    icon: UsersRound,
    title: 'Keep interviews organized',
    detail: 'Schedule and review',
    text: 'Assign interviews to registered candidates and record the final HR decision.',
  },
  {
    badge: 'Live Rooms',
    icon: Video,
    title: 'Collaborate face-to-face',
    detail: 'Video, chat, and screen share',
    text: 'Bring interview participants together in a browser-based room.',
  },
];

const stats = [
  { value: '2', label: 'Practice languages' },
  { value: '3–10', label: 'Questions per practice' },
  { value: 'Human', label: 'Final hiring decisions' },
  { value: '6 weeks', label: 'Roadmap plan' },
];

function LandingPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="landing-page">
      <nav className="landing-nav" aria-label="Main navigation">
        <div className="nav-container">
          <a className="nav-logo" href="/" aria-label="InterviewNest home">
            <span className="logo-icon" aria-hidden="true"><Sparkles size={20} /></span>
            <span className="logo-text">InterviewNest</span>
          </a>
          <button
            type="button"
            className="nav-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div id="primary-navigation" className={`nav-links${menuOpen ? ' is-open' : ''}`}>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#how-it-works" onClick={closeMenu}>How It Works</a>
            <a href="#workflows" onClick={closeMenu}>Workflows</a>
            <button type="button" onClick={() => navigate('/login')} className="btn-nav-login">
              Sign In
            </button>
            <button type="button" onClick={() => navigate('/signup')} className="btn-nav-signup">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-text">
              <span className="hero-eyebrow"><Sparkles size={15} /> A clearer way to interview</span>
              <h1 className="hero-title">
                Make every interview
                <span className="gradient-text"> more meaningful.</span>
              </h1>
              <p className="hero-subtitle">
                Practice with thoughtful AI feedback, meet in live video rooms, and give every
                candidate a more focused interview experience.
              </p>
              <div className="hero-buttons">
                <button type="button" onClick={() => navigate('/signup')} className="btn-hero-primary">
                  Get Started <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => navigate('/login')} className="btn-hero-secondary">
                  Sign In
                </button>
              </div>
              <div className="hero-trust">
                <span><Check size={16} aria-hidden="true" /> English and Hindi practice</span>
                <span><Check size={16} aria-hidden="true" /> Human-led hiring decisions</span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="preview-card" aria-label="Sample AI feedback preview">
                <div className="preview-header">
                  <div className="preview-window-controls" aria-hidden="true"><i /><i /><i /></div>
                  <span>Sample practice feedback</span>
                  <span className="preview-badge">SAMPLE</span>
                </div>
                <div className="preview-content">
                  <div className="preview-title-row">
                    <div className="preview-icon"><BrainCircuit size={20} /></div>
                    <div>
                      <strong>Answer feedback</strong>
                      <span>Product Designer · Practice session</span>
                    </div>
                  </div>
                  <div className="preview-score-row">
                    <div className="preview-score">82<span>/100</span></div>
                    <div className="preview-score-copy">
                      <strong>Strong, clear example</strong>
                      <span>Sample score for illustration</span>
                    </div>
                  </div>
                  <div className="preview-divider" />
                  <div className="preview-insight">
                    <span className="insight-icon"><Check size={15} /></span>
                    <p><strong>What worked</strong> You explained your approach and kept the answer focused.</p>
                  </div>
                  <div className="preview-insight preview-insight-muted">
                    <span className="insight-icon"><ArrowRight size={15} /></span>
                    <p><strong>Try next</strong> Add a measurable result to make the impact clearer.</p>
                  </div>
                  <div className="preview-wave" aria-hidden="true">
                    {Array.from({ length: 32 }, (_, index) => (
                      <i key={index} style={{ '--bar-height': `${12 + ((index * 19) % 29)}px` }} />
                    ))}
                  </div>
                  <span className="preview-wave-label">Practice response · sample visualization</span>
                </div>
              </div>
              <div className="preview-floating-tag"><Video size={16} /> Interview practice, your pace</div>
            </div>
          </div>
        </section>

        <section className="stats-section" aria-label="InterviewNest product details">
          <div className="stats-container">
            {stats.map((stat) => (
              <div key={stat.label} className="stat-item">
                <div className="stat-number">{stat.value}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="features-section">
          <div className="section-header">
            <span className="section-kicker">Built for better conversations</span>
            <h2 className="section-title">Everything you need to show up prepared</h2>
            <p className="section-subtitle">
              Thoughtful tools for practice, interviews, and the people behind every hiring decision.
            </p>
          </div>
          <div className="features-grid">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="feature-card">
                <div className="feature-icon"><Icon size={22} strokeWidth={1.9} aria-hidden="true" /></div>
                <h3 className="feature-title">{title}</h3>
                <p className="feature-description">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="how-it-works-section">
          <div className="section-header">
            <span className="section-kicker">Simple by design</span>
            <h2 className="section-title">From preparation to progress</h2>
            <p className="section-subtitle">A focused flow that helps people spend more time on the conversation.</p>
          </div>
          <div className="steps-container">
            {[
              ['01', 'Choose your path', 'Create an account and choose candidate practice or recruiter tools.'],
              ['02', 'Start a conversation', 'Practice with role-focused prompts or meet in a live interview room.'],
              ['03', 'Learn and decide', 'Use answer feedback to improve; recruiters make the final decision.'],
            ].map(([number, title, description]) => (
              <article key={number} className="step-item">
                <div className="step-number">{number}</div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="workflows" className="workflows-section">
          <div className="section-header">
            <span className="section-kicker">One platform, distinct journeys</span>
            <h2 className="section-title">A better experience for every role</h2>
          </div>
          <div className="workflows-grid">
            {workflows.map(({ badge, icon: Icon, title, detail, text }) => (
              <article key={badge} className="workflow-card">
                <div className="workflow-topline">
                  <span className="workflow-icon"><Icon size={20} aria-hidden="true" /></span>
                  <span className="workflow-badge">{badge}</span>
                </div>
                <h3>{title}</h3>
                <span className="workflow-detail">{detail}</span>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="cta-section">
          <div className="cta-content">
            <span className="section-kicker">Your next conversation starts here</span>
            <h2 className="cta-title">Feel ready for what comes next.</h2>
            <p className="cta-subtitle">
              Build confidence with focused practice and feedback that gives you a clear next step.
            </p>
            <div className="cta-buttons">
              <button type="button" onClick={() => navigate('/signup')} className="btn-cta-primary">
                Get Started
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <a className="footer-logo" href="/" aria-label="InterviewNest home">
              <span className="logo-icon"><Sparkles size={18} aria-hidden="true" /></span>
              <span>InterviewNest</span>
            </a>
            <p className="footer-desc">A more thoughtful way to practice and connect through interviews.</p>
          </div>
          <div className="footer-section">
            <h2>Explore</h2>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#workflows">Workflows</a>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/support">Support</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 Er. Pankaj Kumar 😊</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
