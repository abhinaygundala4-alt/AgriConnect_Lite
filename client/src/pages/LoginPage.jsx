import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      showToast(`Welcome back, ${user.name}!`);
      const redirectFrom = location.state?.from?.pathname;
      if (redirectFrom) {
        navigate(redirectFrom, { replace: true });
      } else {
        navigate(user.role === 'farmer' ? '/farmer/dashboard' : '/', { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@123');
    setError('');
  };

  return (
    <div className="container auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Welcome back</h1>
          <p className="muted text-sm">Sign in to manage listings or place direct crop orders.</p>
        </div>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}
        >
          <div className="field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            <LogIn size={17} />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <div className="text-xs muted" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
            Quick Fill Demo Accounts (after running seed)
          </div>
          <div className="demo-buttons">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('ramesh@farm.test')}
            >
              Farmer Demo
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('ananya@buyer.test')}
            >
              Buyer Demo
            </button>
          </div>
          <p className="text-xs subtle">Password: <code>Demo@123</code></p>
        </div>

        <p className="text-sm muted" style={{ textAlign: 'center' }}>
          New to AgriConnect Lite?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
