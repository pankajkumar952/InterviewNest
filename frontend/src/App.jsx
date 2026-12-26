import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AUTH_CHANGED_EVENT, getSession } from './api/api';

const AssistantChat = lazy(() => import('./components/AssistantChat'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const RecruiterDashboard = lazy(() => import('./pages/RecruiterDashboard'));
const CandidateDashboard = lazy(() => import('./pages/CandidateDashboard'));
const VideoCall = lazy(() => import('./pages/VideoCall'));
const ARIASetup = lazy(() => import('./pages/ARIASetup'));
const ARIAInterview = lazy(() => import('./pages/ARIAInterview'));
const StudyMaterial = lazy(() => import('./pages/StudyMaterial'));
const Mentorship = lazy(() => import('./pages/Mentorship'));
const InterviewRoadmap = lazy(() => import('./pages/InterviewRoadmap'));
const SiteInfoPage = lazy(() => import('./pages/SiteInfoPage'));

const pageMetadata = {
  '/': {
    title: 'InterviewNest | AI Interview Practice',
    description: 'Practice interviews, get answer-focused AI feedback, and collaborate through live video rooms with InterviewNest.',
    index: true,
  },
  '/support': {
    title: 'Support | InterviewNest',
    description: 'Find help and contact InterviewNest support for interview practice, live sessions, and account questions.',
    index: true,
  },
  '/privacy': {
    title: 'Privacy Policy | InterviewNest',
    description: 'Review InterviewNest privacy information.',
    index: false,
  },
  '/terms': {
    title: 'Terms of Service | InterviewNest',
    description: 'Review the InterviewNest terms of service.',
    index: false,
  },
  '/login': {
    title: 'Sign In | InterviewNest',
    description: 'Sign in to your InterviewNest account.',
    index: false,
  },
  '/signup': {
    title: 'Create Account | InterviewNest',
    description: 'Create an InterviewNest account to practice and manage interviews.',
    index: false,
  },
};

const privatePageMetadata = {
  '/dashboard': 'Dashboard',
  '/candidate-dashboard': 'Candidate Dashboard',
  '/recruiter-dashboard': 'Recruiter Dashboard',
  '/room/': 'Live Interview Room',
  '/aria-setup': 'AI Interview Setup',
  '/aria-interview': 'AI Interview',
  '/study-material': 'Study Materials',
  '/mentorship': 'Mentorship',
  '/interview-roadmap': 'Interview Roadmap',
};

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function PageMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const metadata = pageMetadata[pathname];
    const privateRoute = Object.keys(privatePageMetadata).find((route) =>
      route.endsWith('/') ? pathname.startsWith(route) : pathname === route
    );
    const title = metadata?.title || (privateRoute
      ? `${privatePageMetadata[privateRoute]} | InterviewNest`
      : 'Page Not Found | InterviewNest');
    const description = metadata?.description || (
      privateRoute
        ? 'Manage your InterviewNest interview practice and sessions.'
        : 'The requested InterviewNest page could not be found.'
    );
    const indexable = Boolean(metadata?.index);
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '');
    const canonicalUrl = new URL(pathname, `${siteUrl}/`).href;
    const socialImage = new URL('/interviewnest-social.svg', `${siteUrl}/`).href;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', indexable ? 'index, follow' : 'noindex, nofollow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'InterviewNest');
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', socialImage);
    setMeta('property', 'og:image:alt', 'InterviewNest interview practice platform');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', socialImage);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [pathname]);

  return null;
}

const AuthLoading = () => <div role="status" aria-live="polite">Checking your session…</div>;

const SessionError = ({ onRetry }) => (
  <div className="app-session-error" role="alert" aria-live="assertive">
    <span>We couldn’t verify your session. Check your connection and try again.</span>
    <button type="button" onClick={onRetry}>Retry</button>
  </div>
);

const ProtectedRoute = ({ children, user, loading, error, onRetry }) => {
  if (loading) return <AuthLoading />;
  if (error) return <div role="status">Sign-in status is unavailable. <button type="button" onClick={onRetry}>Retry</button></div>;
  return user ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children, user, loading }) => {
  if (loading) return <AuthLoading />;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

function App() {
  const [session, setSession] = useState({ user: null, loading: true, error: false });
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const updateFromStorage = () => {
      try {
        setSession({
          user: JSON.parse(localStorage.getItem('user') || 'null'),
          loading: false,
          error: false,
        });
      } catch {
        localStorage.removeItem('user');
        setSession({ user: null, loading: false, error: false });
      }
    };
    const loadSession = async () => {
      setSession((current) => ({ ...current, loading: true, error: false }));
      try {
        const response = await getSession();
        if (!active) return;
        const user = response.data.user || null;
        if (user) {
          localStorage.setItem('user', JSON.stringify(user));
        } else {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
        setSession({ user, loading: false, error: false });
      } catch (error) {
        if (!active) return;
        console.error('Unable to verify the InterviewNest session:', error);
        setSession({ user: null, loading: false, error: true });
      }
    };
    window.addEventListener(AUTH_CHANGED_EVENT, updateFromStorage);
    loadSession();
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, updateFromStorage);
    };
  }, [sessionAttempt]);

  const retrySession = () => setSessionAttempt((attempt) => attempt + 1);
  const protectedProps = {
    user: session.user,
    loading: session.loading,
    error: session.error,
    onRetry: retrySession,
  };

  return (
    <Router>
      <PageMetadata />
      {session.error && <SessionError onRetry={retrySession} />}
      <Suspense fallback={null}>
        <AssistantChat />
      </Suspense>
      <Suspense fallback={<div role="status" aria-live="polite">Loading page…</div>}>
        <Routes>
          <Route path="/" element={<PublicRoute user={session.user} loading={session.loading}><LandingPage /></PublicRoute>} />
          <Route path="/login" element={<PublicRoute user={session.user} loading={session.loading}><Login /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute user={session.user} loading={session.loading}><Signup /></PublicRoute>} />
          <Route path="/privacy" element={<SiteInfoPage />} />
          <Route path="/terms" element={<SiteInfoPage />} />
          <Route path="/support" element={<SiteInfoPage />} />

          <Route path="/dashboard" element={<ProtectedRoute {...protectedProps}><Dashboard /></ProtectedRoute>} />
          <Route path="/recruiter-dashboard" element={<ProtectedRoute {...protectedProps}><RecruiterDashboard /></ProtectedRoute>} />
          <Route path="/candidate-dashboard" element={<ProtectedRoute {...protectedProps}><CandidateDashboard /></ProtectedRoute>} />
          <Route path="/room/:roomId" element={<ProtectedRoute {...protectedProps}><VideoCall /></ProtectedRoute>} />
          <Route path="/aria-setup" element={<ProtectedRoute {...protectedProps}><ARIASetup /></ProtectedRoute>} />
          <Route path="/aria-interview" element={<ProtectedRoute {...protectedProps}><ARIAInterview /></ProtectedRoute>} />
          <Route path="/study-material" element={<ProtectedRoute {...protectedProps}><StudyMaterial /></ProtectedRoute>} />
          <Route path="/mentorship" element={<ProtectedRoute {...protectedProps}><Mentorship /></ProtectedRoute>} />
          <Route path="/interview-roadmap" element={<ProtectedRoute {...protectedProps}><InterviewRoadmap /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
