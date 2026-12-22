import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/format.js';
const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/customers', label: 'Customers', icon: 'users' },
  { to: '/reminders', label: 'Reminders', icon: 'bell' },
  { to: '/stock', label: 'Stock alerts', icon: 'box' },
  { to: '/trust', label: 'Trust score', icon: 'shield' },
];
export function Brand({ light }) {
  return (
    <div className={`brand ${light ? 'brand--light' : ''}`}>
      {' '}
      <span className="brand__mark">
        <Icon name="book" size={20} />
      </span>{' '}
      <span className="brand__name">
        Khata<b>AI</b>
      </span>{' '}
    </div>
  );
}
export default function Layout() {
  const { user, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  return (
    <div className="app-shell">
      {' '}
      {/* Desktop sidebar (hidden below lg) */}{' '}
      <aside className="sidebar d-none d-lg-flex">
        {' '}
        <Brand light />{' '}
        <NavLink
          to="/add"
          className="btn btn-gold w-100 mt-4 mb-3 d-flex align-items-center justify-content-center gap-2"
        >
          {' '}
          <Icon name="plus" size={18} /> Add entry{' '}
        </NavLink>{' '}
        <nav aria-label="Main" className="sidebar__nav">
          {' '}
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="sidebar__link">
              {' '}
              <Icon name={n.icon} /> {n.label}{' '}
            </NavLink>
          ))}{' '}
        </nav>{' '}
        <div className="sidebar__user">
          {' '}
          <span className="avatar avatar--sm">{initials(user.name)}</span>{' '}
          <div className="min-w-0">
            {' '}
            <div className="sidebar__user-name text-truncate">{user.shop_name}</div>{' '}
            <div className="sidebar__user-sub text-truncate">{user.name}</div>{' '}
          </div>{' '}
          <button className="icon-btn icon-btn--light" onClick={logout} aria-label="Log out" title="Log out">
            {' '}
            <Icon name="logout" size={18} />{' '}
          </button>{' '}
        </div>{' '}
      </aside>{' '}
      {/* Mobile top bar */}{' '}
      <header className="mobile-top d-lg-none">
        {' '}
        <Brand /> <span className="avatar avatar--sm">{initials(user.name)}</span>{' '}
      </header>{' '}
      <main className="main" key={location.pathname}>
        {' '}
        <Outlet />{' '}
      </main>{' '}
      {/* Mobile bottom navigation */}{' '}
      <nav className="bottom-nav d-lg-none" aria-label="Main">
        {' '}
        <NavLink to="/" end className="bottom-nav__item">
          <Icon name="home" />
          <span>Home</span>
        </NavLink>{' '}
        <NavLink to="/customers" className="bottom-nav__item">
          <Icon name="users" />
          <span>Customers</span>
        </NavLink>{' '}
        <NavLink to="/add" className="bottom-nav__fab" aria-label="Add entry">
          <Icon name="plus" size={26} strokeWidth={2.2} />
        </NavLink>{' '}
        <NavLink to="/reminders" className="bottom-nav__item">
          <Icon name="bell" />
          <span>Reminders</span>
        </NavLink>{' '}
        <button className="bottom-nav__item" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}>
          {' '}
          <Icon name="more" />
          <span>More</span>{' '}
        </button>{' '}
      </nav>{' '}
      {moreOpen && (
        <>
          {' '}
          <div className="sheet-backdrop d-lg-none" onClick={() => setMoreOpen(false)} />{' '}
          <div className="sheet d-lg-none" role="menu">
            {' '}
            <NavLink to="/stock" onClick={() => setMoreOpen(false)} className="sheet__item">
              <Icon name="box" /> Stock alerts
            </NavLink>{' '}
            <NavLink to="/trust" onClick={() => setMoreOpen(false)} className="sheet__item">
              <Icon name="shield" /> Trust score
            </NavLink>{' '}
            <button className="sheet__item" onClick={logout}>
              <Icon name="logout" /> Log out ({user.name})
            </button>{' '}
          </div>{' '}
        </>
      )}{' '}
    </div>
  );
}
