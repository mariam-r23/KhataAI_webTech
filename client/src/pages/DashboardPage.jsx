import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { greeting, rs, timeAgo } from '../utils/format.js';
import useSpeaker from '../hooks/useSpeaker.js';
import SpeakControls from '../components/SpeakControls.jsx';
import Icon from '../components/Icon.jsx';
import Money from '../components/Money.jsx';
import TrendChart from '../components/TrendChart.jsx';
import { Avatar, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() =>
    Promise.all([api.dashboard(), api.summary()]).then(([d, s]) => ({ d, s }))
  );
  const speaker = useSpeaker();
  const [lang, setLang] = useState('english');
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { d, s } = data;
  const summaryText = lang === 'english' ? s.text.english : lang === 'roman' ? s.text.roman_urdu : s.text.urdu;
  function listen() {
    speaker.speak(summaryText, { kind: lang, fallback: s.text.roman_urdu });
  }
  function changeLang(k) {
    speaker.stop();
    setLang(k);
  }
  const noData = d.totals.customers === 0;
  return (
    <>
      {' '}
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle={user.shop_name}
        actions={
          <Link to="/add" className="btn btn-primary d-none d-sm-inline-flex align-items-center gap-2">
            <Icon name="plus" size={18} /> Add entry
          </Link>
        }
      />{' '}
      {d.totals.open_stock_flags > 0 && (
        <Link to="/stock" className="banner banner--warn">
          {' '}
          <Icon name="box" />{' '}
          <span>
            <b>{d.totals.open_stock_flags}</b> item{d.totals.open_stock_flags > 1 ? 's are' : ' is'} running
            low. Tap to review.
          </span>{' '}
        </Link>
      )}{' '}
      {noData ? (
        <EmptyState
          icon="book"
          title="Your khata is empty"
          action={
            <Link to="/add" className="btn btn-primary mt-2">
              Add your first entry
            </Link>
          }
        >
          {' '}
          Photograph a page from your paper khata, speak an entry, or type one in.{' '}
        </EmptyState>
      ) : (
        <>
          {' '}
          <div className="row g-3 mb-3">
            {' '}
            <div className="col-12 col-lg-5">
              {' '}
              <div className="hero-card h-100">
                {' '}
                <span className="hero-card__label">Total udhaar outstanding</span>{' '}
                <span className="hero-card__value">{rs(d.totals.outstanding)}</span>{' '}
                <span className="hero-card__sub">
                  across {d.totals.customers_owing} customer{d.totals.customers_owing === 1 ? '' : 's'}
                </span>{' '}
              </div>{' '}
            </div>{' '}
            <div className="col-6 col-lg-3">
              {' '}
              <div className="stat-card h-100">
                <span className="stat-card__label">Given today</span>
                <Money value={d.today.credit} tone="due" className="stat-card__value" />
              </div>{' '}
            </div>{' '}
            <div className="col-6 col-lg-4">
              {' '}
              <div className="stat-card h-100">
                <span className="stat-card__label">Received today</span>
                <Money value={d.today.payment} tone="paid" className="stat-card__value" />
              </div>{' '}
            </div>{' '}
          </div>{' '}
          <div className="row g-3 mb-3">
            {' '}
            <div className="col-12 col-lg-7">
              {' '}
              <section className="card-panel h-100">
                {' '}
                <h2 className="card-panel__title">Last 7 days</h2> <TrendChart series={d.series} />{' '}
              </section>{' '}
            </div>{' '}
            <div className="col-12 col-lg-5">
              {' '}
              <section className="card-panel h-100">
                {' '}
                <div className="d-flex justify-content-between align-items-start gap-2">
                  {' '}
                  <h2 className="card-panel__title">Today's summary</h2>{' '}
                  <div className="seg seg--sm" role="group" aria-label="Summary language">
                    {' '}
                    <button
                      className={`seg__btn ${lang === 'english' ? 'is-active' : ''}`}
                      onClick={() => changeLang('english')}
                    >
                      EN
                    </button>{' '}
                    <button
                      className={`seg__btn ${lang === 'roman' ? 'is-active' : ''}`}
                      onClick={() => changeLang('roman')}
                    >
                      Roman
                    </button>{' '}
                    <button
                      className={`seg__btn ${lang === 'urdu' ? 'is-active' : ''}`}
                      onClick={() => changeLang('urdu')}
                      lang="ur"
                    >
                      اردو
                    </button>{' '}
                  </div>{' '}
                </div>{' '}
                <p className={`summary-text ${lang === 'urdu' ? 'urdu' : ''}`} dir={lang === 'urdu' ? 'rtl' : 'ltr'} lang={lang === 'urdu' ? 'ur' : 'en'}>
                  {summaryText}
                </p>{' '}
                <SpeakControls speaker={speaker} onListen={listen} />
              </section>{' '}
            </div>{' '}
          </div>{' '}
          {d.aging && d.totals.outstanding > 0 && (
            <section className="card-panel mb-3" aria-labelledby="aging-title">
              <div className="d-flex justify-content-between align-items-baseline flex-wrap gap-1">
                <h2 className="card-panel__title" id="aging-title">How old is your udhaar?</h2>
                <small className="text-muted">Time since each customer last paid</small>
              </div>
              <div className="aging-bar" role="img" aria-label={d.aging.map((b) => `${b.label}: ${rs(b.amount)}`).join(', ')}>
                {d.aging.filter((b) => b.amount > 0).map((b) => (
                  <div key={b.key} className={`aging-bar__seg aging-bar__seg--${b.key}`} style={{ flexGrow: b.amount }} title={`${b.label}: ${rs(b.amount)}`} />
                ))}
              </div>
              <div className="row g-2 mt-1">
                {d.aging.map((b) => (
                  <div className="col-6 col-md-3" key={b.key}>
                    <div className="aging-item">
                      <span className={`aging-dot aging-dot--${b.key}`} aria-hidden="true" />
                      <div>
                        <div className="small text-muted">{b.label}</div>
                        <div className="fw-semibold money-num">{rs(b.amount)}</div>
                        <div className="small text-muted">{b.customers} customer{b.customers === 1 ? '' : 's'}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          <div className="row g-3">
            {' '}
            <div className="col-12 col-lg-5">
              {' '}
              <section className="card-panel h-100">
                {' '}
                <h2 className="card-panel__title">Who owes the most</h2>{' '}
                {d.top_debtors.length === 0 ? (
                  <p className="text-secondary mb-0">Everyone is settled. 🎉</p>
                ) : (
                  <ul className="list-clean">
                    {' '}
                    {d.top_debtors.map((c) => (
                      <li key={c.id}>
                        {' '}
                        <Link to={`/customers/${c.id}`} className="list-row">
                          {' '}
                          <Avatar name={c.name} /> <span className="list-row__main">{c.name}</span>{' '}
                          <Money value={c.balance} />{' '}
                        </Link>{' '}
                      </li>
                    ))}{' '}
                  </ul>
                )}{' '}
              </section>{' '}
            </div>{' '}
            <div className="col-12 col-lg-7">
              {' '}
              <section className="card-panel h-100">
                {' '}
                <h2 className="card-panel__title">Recent entries</h2>{' '}
                <ul className="list-clean">
                  {' '}
                  {d.recent_transactions.map((t) => (
                    <li key={t.id} className="list-row">
                      {' '}
                      <span className={`txn-dot txn-dot--${t.type}`} aria-hidden="true" />{' '}
                      <span className="list-row__main">
                        {' '}
                        <Link
                          to={`/customers/${t.customer_id}`}
                          className="fw-semibold text-reset text-decoration-none"
                        >
                          {t.customer_name}
                        </Link>{' '}
                        <small className="d-block text-secondary">
                          {[t.item, t.source === 'manual' ? null : `via ${t.source}`, timeAgo(t.created_at)]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>{' '}
                      </span>{' '}
                      <span className={`money money--${t.type === 'credit' ? 'due' : 'paid'}`}>
                        {t.type === 'credit' ? '+' : '−'} {rs(t.amount)}
                      </span>{' '}
                    </li>
                  ))}{' '}
                </ul>{' '}
              </section>{' '}
            </div>{' '}
          </div>{' '}
        </>
      )}{' '}
    </>
  );
}
