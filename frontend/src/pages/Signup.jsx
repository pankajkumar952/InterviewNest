// frontend/src/pages/Signup.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  ShieldAlert,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { setLocalUser, signup } from '../api/api';
import './Auth.css';

function Signup() {
  const [name, setName]                     = useState('');
  const [email, setEmail]                   = useState('');
  const [password, setPassword]             = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole]                     = useState('candidate');
  const [recruiterSignupCode, setRecruiterSignupCode] = useState('');
  const [error, setError]                   = useState('');
  const [loading, setLoading]               = useState(false);
  const [showPassword, setShowPassword]     = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2)             { setError('Name must be at least 2 characters'); return; }
    if (!email.match(/^\S+@\S+\.\S+$/))    { setError('Please enter a valid email address'); return; }
    if (password.length < 6)               { setError('Password must be at least 6 characters'); return; }
    if (password !== confirmPassword)      { setError('Passwords do not match'); return; }
    if (role === 'recruiter' && !recruiterSignupCode.trim()) {
      setError('Enter the recruiter invite code provided by your administrator.');
      return;
    }

    setLoading(true);
    try {
      const response = await signup({ name, email, password, role, recruiterSignupCode });
      setLocalUser(response.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left Side */}
      <div className="auth-left">
        <div className="auth-brand-content">
          <button type="button" className="brand-logo" onClick={() => navigate('/')}>
            <span className="brand-icon"><Sparkles size={20} aria-hidden="true" /></span>
            <span className="brand-name">InterviewNest</span>
          </button>
          <h1 className="auth-left-title">
            {role === 'recruiter'
              ? 'Find Top Talent with AI-Powered Interviews'
              : 'Land Your Dream Job with AI Practice'}
          </h1>
          <p className="auth-left-subtitle">
            {role === 'recruiter'
              ? 'Conduct intelligent video interviews, generate tailored questions, and make better hiring decisions faster.'
              : 'Practice with a live AI interviewer, get scored feedback, and build confidence before the real thing.'}
          </p>
          <div className="auth-features">
            {role === 'recruiter' ? (
              <>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>AI-Generated Interview Questions</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>WebRTC Video Interviews with Screen Share</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Answer Reports with Human Final Decisions</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Interview History & Analytics</span></div>
              </>
            ) : (
              <>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Live AI Interviewer (ARIA)</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Answer Feedback When AI Is Configured</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Role-Specific Questions</span></div>
                <div className="auth-feature-item"><span className="feature-check">✓</span><span>Join Recruiter Sessions</span></div>
              </>
            )}
          </div>
          <div className="auth-testimonial">
            <p className="testimonial-text">
              {role === 'recruiter'
                ? 'Recruiter accounts require an invite code. Schedule interviews for existing candidate accounts and keep final decisions with HR.'
                : 'Practice with ARIA in English or Hindi. Candidate self-checks are private and are not shared with recruiters.'}
            </p>
            <div className="testimonial-author">
              <span className="author-avatar" aria-hidden="true">
                {role === 'recruiter' ? <Building2 size={24} /> : <GraduationCap size={24} />}
              </span>
              <div>
                <div className="author-name">{role === 'recruiter' ? 'Recruiter workflow' : 'Candidate practice'}</div>
                <div className="author-role">Product information, not a user testimonial</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side — Form */}
      <div className="auth-right">
        <div className="auth-form-container">
          <div className="auth-form-header">
            <h2>Create Your Account</h2>
            <p>Get started with InterviewNest today</p>
          </div>

          {/* Role Toggle - Fixed */}
          <div className="role-toggle-wrapper">
            <div className="role-toggle">
              <button
                type="button"
                className={`role-toggle-btn ${role === 'candidate' ? 'active' : ''}`}
                onClick={() => setRole('candidate')}>
                <GraduationCap size={16} aria-hidden="true" /> I’m a Candidate
              </button>
              <button
                type="button"
                className={`role-toggle-btn ${role === 'recruiter' ? 'active' : ''}`}
                onClick={() => setRole('recruiter')}>
                <Building2 size={16} aria-hidden="true" /> I’m a Recruiter
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="alert alert-error">
                <span className="alert-icon"><ShieldAlert size={18} aria-hidden="true" /></span>
                <span>{error}</span>
              </div>
            )}

            {role === 'recruiter' && (
              <div className="form-field">
                <label htmlFor="recruiterSignupCode">Recruiter invite code</label>
                <div className="input-wrapper">
                  <span className="input-icon"><KeyRound size={17} aria-hidden="true" /></span>
                  <input
                    id="recruiterSignupCode"
                    type="password"
                    value={recruiterSignupCode}
                    onChange={event => setRecruiterSignupCode(event.target.value)}
                    required
                    disabled={loading}
                    autoComplete="off"
                  />
                </div>
                <small>Ask your InterviewNest administrator for an invite code.</small>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="name">Full Name</label>
              <div className="input-wrapper">
                <span className="input-icon"><UserRound size={17} aria-hidden="true" /></span>
                <input id="name" type="text" placeholder="John Doe"
                  value={name} onChange={(e) => setName(e.target.value)}
                  required disabled={loading} autoComplete="name" />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon"><Mail size={17} aria-hidden="true" /></span>
                <input id="email" type="email" placeholder="you@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  required disabled={loading} autoComplete="email" />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <span className="input-icon"><KeyRound size={17} aria-hidden="true" /></span>
                <input id="password" type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  required minLength="6" disabled={loading} autoComplete="new-password" />
                <button type="button" className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="input-wrapper">
                <span className="input-icon"><KeyRound size={17} aria-hidden="true" /></span>
                <input id="confirmPassword" type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  required minLength="6" disabled={loading} autoComplete="new-password" />
              </div>
            </div>

            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? (
                <><span className="spinner"></span> Creating Account...</>
              ) : (
                <>Create {role === 'recruiter' ? 'Recruiter' : 'Candidate'} Account <ArrowRight size={17} aria-hidden="true" /></>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Already have an account?{' '}
              <button onClick={() => navigate('/login')} className="link-button">Sign in</button>
            </p>
          </div>
          <div className="auth-divider"><span>or</span></div>
          <button onClick={() => navigate('/')} className="btn-back-home">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default Signup;