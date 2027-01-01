import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sprout, Menu, X, LogOut, LayoutDashboard, ShoppingBag, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <Sprout size={19} />
          </span>
          <span>
            AgriConnect <span className="brand-sub">Lite</span>
          </span>
        </Link>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className={`nav-collapse ${menuOpen ? 'open' : ''}`}>
          <nav className="nav-links" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Store size={15} /> Marketplace
              </span>
            </NavLink>

            {user?.role === 'buyer' && (
              <NavLink
                to="/my-orders"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <ShoppingBag size={15} /> My Orders
                </span>
              </NavLink>
            )}

            {user?.role === 'farmer' && (
              <NavLink
                to="/farmer/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <LayoutDashboard size={15} /> Farmer Dashboard
                </span>
              </NavLink>
            )}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <div className="user-pill" title={`${user.name} (${user.email})`}>
                  <span className="user-avatar" aria-hidden="true">
                    {getInitials(user.name)}
                  </span>
                  <span style={{ fontWeight: 600 }}>{user.name.split(' ')[0]}</span>
                  <span className="nav-role-tag">{user.role}</span>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={15} /> Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm" onClick={closeMenu}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
