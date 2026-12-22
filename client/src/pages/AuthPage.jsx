import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Brand } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
const emptyForm = { name: '', shop_name: '', email: '', password: '' };
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const useDemo = () => setForm({ ...emptyForm, email: 'demo@khata.ai', password: 'demo1234' });
  return (
    <div className="auth">
      {' '}
      <section className="auth__hero d-none d-lg-flex">
        {' '}
        <Brand light />{' '}
        <div>
          {' '}
          <h1 className="auth__headline">
            Your paper khata,
            <br />
            now in your pocket.
          </h1>{' '}
          <p className="auth__lead">
            Photograph a ledger page or just say it aloud. KhataAI writes the entry, tracks every udhaar, and
            reminds customers politely.
          </p>{' '}
          <ul className="auth__points">
            {' '}
            <li>
              <Icon name="camera" /> Photo of a khata page becomes entries
            </li>{' '}
            <li>
              <Icon name="mic" /> Speak in Urdu or English: “Aslam ko 500 ka udhaar diya”
            </li>{' '}
            <li>
              <Icon name="bell" /> One-tap WhatsApp reminders for pending udhaar
            </li>{' '}
          </ul>{' '}
        </div>{' '}
        <small className="auth__foot">Built for kiryana stores, one udhaar at a time.</small>{' '}
      </section>{' '}
      <section className="auth__panel">
        {' '}
        <div className="d-lg-none mb-4">
          <Brand />
        </div>{' '}
        <form onSubmit={submit} className="auth__form" noValidate>
          {' '}
          <h2>{isRegister ? 'Create your shop account' : 'Welcome back'}</h2>{' '}
          <p className="text-secondary mb-4">
            {isRegister ? 'Takes under a minute.' : 'Log in to open your khata.'}
          </p>{' '}
          {error && (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          )}{' '}
          {isRegister && (
            <>
              {' '}
              <div className="mb-3">
                {' '}
                <label htmlFor="name" className="form-label">
                  Your name
                </label>{' '}
                <input
                  id="name"
                  className="form-control"
                  value={form.name}
                  onChange={set('name')}
                  autoComplete="name"
                  required
                />{' '}
              </div>{' '}
              <div className="mb-3">
                {' '}
                <label htmlFor="shop" className="form-label">
                  Shop name
                </label>{' '}
                <input
                  id="shop"
                  className="form-control"
                  value={form.shop_name}
                  onChange={set('shop_name')}
                  placeholder="e.g. Ali General Store"
                  required
                />{' '}
              </div>{' '}
            </>
          )}{' '}
          <div className="mb-3">
            {' '}
            <label htmlFor="email" className="form-label">
              Email
            </label>{' '}
            <input
              id="email"
              type="email"
              className="form-control"
              value={form.email}
              onChange={set('email')}
              autoComplete="email"
              required
            />{' '}
          </div>{' '}
          <div className="mb-4">
            {' '}
            <label htmlFor="password" className="form-label">
              Password
            </label>{' '}
            <input
              id="password"
              type="password"
              className="form-control"
              value={form.password}
              onChange={set('password')}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={8}
              required
            />{' '}
            {isRegister && <div className="form-text">At least 8 characters.</div>}{' '}
          </div>{' '}
          <button className="btn btn-primary w-100 btn-lg" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>{' '}
          <p className="text-center mt-4 mb-2">
            {' '}
            {isRegister ? (
              <>
                Already have an account? <Link to="/login">Log in</Link>
              </>
            ) : (
              <>
                New here? <Link to="/register">Create an account</Link>
              </>
            )}{' '}
          </p>{' '}
          {!isRegister && (
            <button type="button" className="btn btn-link w-100 text-secondary" onClick={useDemo}>
              Fill in the demo account
            </button>
          )}{' '}
        </form>{' '}
      </section>{' '}
    </div>
  );
}
