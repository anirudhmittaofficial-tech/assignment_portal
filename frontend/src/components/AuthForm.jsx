import { useState } from 'react';
import { api } from '../api';

export default function AuthForm({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await api.login({ regNo, password })
          : await api.register({ name, regNo, password });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="auth-hero-inner">
          <div className="auth-hero-badge">University Academics</div>
          <h1 className="auth-hero-title">Academic Submission Portal</h1>
          <p className="auth-hero-desc">
            Access your coursework, submit assignments before deadlines, and track published
            evaluations in one unified portal.
          </p>

          <div className="auth-features">
            <div className="auth-feature">
              <div className="auth-feature-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>Submit before deadlines</div>
                <div style={{ fontSize: '0.84rem', opacity: 0.82 }}>
                  Upload PDFs or documents directly and update before due dates.
                </div>
              </div>
            </div>

            <div className="auth-feature">
              <div className="auth-feature-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>Track evaluations</div>
                <div style={{ fontSize: '0.84rem', opacity: 0.82 }}>
                  View published grades and faculty feedback in your gradebook.
                </div>
              </div>
            </div>

            <div className="auth-feature">
              <div className="auth-feature-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                  Role-based access for students and faculty
                </div>
                <div style={{ fontSize: '0.84rem', opacity: 0.82 }}>
                  Dedicated workspaces for submitting coursework and publishing marks.
                </div>
              </div>
            </div>
          </div>

          <div className="auth-hero-footer">
            &copy; {new Date().getFullYear()} Academic Submission Portal &middot; Student &amp; Faculty
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 style={{ margin: '0 0 4px', fontSize: '1.45rem' }}>
            {mode === 'login' ? 'Sign in to your account' : 'Student Registration'}
          </h2>
          <p className="muted" style={{ margin: '0 0 22px' }}>
            {mode === 'login'
              ? 'Enter your registration number and password to continue.'
              : 'Create a student account using your university registration number.'}
          </p>

          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="regNo">Registration Number</label>
              <input
                id="regNo"
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                placeholder="Enter your registration number"
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button className="btn" style={{ width: '100%', padding: '11px 16px' }} disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
