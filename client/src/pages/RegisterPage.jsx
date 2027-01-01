import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tractor, ShoppingBasket, UserPlus } from 'lucide-react';
import { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'buyer',
    location: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        location: form.location.trim(),
      });
      showToast(`Account created! Welcome, ${user.name}.`);
      navigate(user.role === 'farmer' ? '/farmer/dashboard' : '/', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-wrapper">
      <div className="auth-card" style={{ maxWidth: '500px' }}>
        <div className="auth-header">
          <h1>Create your account</h1>
          <p className="muted text-sm">
            Choose whether you want to sell produce as a farmer or buy directly.
          </p>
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
            <label>I am joining as</label>
            <div className="role-selector" role="radiogroup" aria-label="Account role">
              <button
                type="button"
                className={`role-option ${form.role === 'buyer' ? 'selected' : ''}`}
                onClick={() => setForm((p) => ({ ...p, role: 'buyer' }))}
              >
                <span className="role-option-title">
                  <ShoppingBasket size={17} /> Buyer
                </span>
                <span className="text-xs muted">Browse &amp; order fresh produce</span>
              </button>

              <button
                type="button"
                className={`role-option ${form.role === 'farmer' ? 'selected' : ''}`}
                onClick={() => setForm((p) => ({ ...p, role: 'farmer' }))}
              >
                <span className="role-option-title">
                  <Tractor size={17} /> Farmer
                </span>
                <span className="text-xs muted">List crops &amp; manage orders</span>
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              type="text"
              className="input"
              placeholder="e.g., Ramesh Patel"
              value={form.name}
              onChange={updateField('name')}
              required
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="reg-email">Email address</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField('email')}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-location">City / District, State</label>
              <input
                id="reg-location"
                type="text"
                className="input"
                placeholder="e.g., Pune, Maharashtra"
                value={form.location}
                onChange={updateField('location')}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              className="input"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={updateField('password')}
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            <UserPlus size={17} />
            {submitting ? 'Creating account...' : `Register as ${form.role === 'farmer' ? 'Farmer' : 'Buyer'}`}
          </button>
        </form>

        <p className="text-sm muted" style={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
