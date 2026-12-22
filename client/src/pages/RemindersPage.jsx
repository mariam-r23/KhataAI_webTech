import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { timeAgo } from '../utils/format.js';
import Icon from '../components/Icon.jsx';
import Money from '../components/Money.jsx';
import { Avatar, Badge, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
const LANGS = [
  ['roman', 'Roman Urdu'],
  ['english', 'English'],
  ['urdu', 'اردو'],
];
export default function RemindersPage() {
  const toast = useToast();
  const [lang, setLang] = useState('roman');
  const { data, error, loading, reload } = useFetch(() => api.reminders(lang), [lang]);
  const [edited, setEdited] = useState({}); // customer_id -> edited message text
  if (loading && !data) return <Spinner label="Checking who owes…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const messageOf = (r) => edited[`${lang}-${r.customer_id}`] ?? r.message;
  async function copy(r) {
    await navigator.clipboard?.writeText(messageOf(r));
    toast('Message copied');
  }
  async function send(r) {
    const text = messageOf(r); // Re-build the WhatsApp link from the (possibly edited) message.
    const url = r.whatsapp_url.split('?text=')[0] + `?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
    await api.logReminder(r.customer_id, text).catch(() => {});
    toast(`Opened WhatsApp for ${r.customer_name}`);
    reload();
  }
  return (
    <>
      {' '}
      <PageHeader
        title="Udhaar reminders"
        subtitle="Polite messages for customers who still owe you"
        actions={
          <div className="seg" role="group" aria-label="Message language">
            {' '}
            {LANGS.map(([k, label]) => (
              <button
                key={k}
                className={`seg__btn ${lang === k ? 'is-active' : ''}`}
                onClick={() => setLang(k)}
              >
                {label}
              </button>
            ))}{' '}
          </div>
        }
      />{' '}
      {data.reminders.length === 0 ? (
        <EmptyState icon="check" title="Nobody owes you anything">
          All balances are settled. Nice work!
        </EmptyState>
      ) : (
        <div className="row g-3">
          {' '}
          {data.reminders.map((r) => (
            <div className="col-12 col-xl-6" key={r.customer_id}>
              {' '}
              <article className="card-panel h-100">
                {' '}
                <div className="d-flex align-items-center gap-3 mb-3">
                  {' '}
                  <Avatar name={r.customer_name} />{' '}
                  <div className="flex-grow-1 min-w-0">
                    {' '}
                    <Link
                      to={`/customers/${r.customer_id}`}
                      className="fw-semibold text-reset text-decoration-none"
                    >
                      {r.customer_name}
                    </Link>{' '}
                    <div className="small text-secondary">
                      {' '}
                      {r.days_since_payment === 0
                        ? 'Active today'
                        : `${r.days_since_payment} days since last payment`}{' '}
                      {r.last_reminded_at && <> · reminded {timeAgo(r.last_reminded_at)}</>}{' '}
                    </div>{' '}
                  </div>{' '}
                  <Money value={r.outstanding} className="fs-5" />{' '}
                </div>{' '}
                {r.days_since_payment >= 30 && <Badge tone="due">Overdue 30+ days</Badge>}{' '}
                <label htmlFor={`msg-${r.customer_id}`} className="form-label mt-2">
                  Message (you can edit it)
                </label>{' '}
                <textarea
                  id={`msg-${r.customer_id}`}
                  rows={3}
                  className={`form-control ${lang === 'urdu' ? 'urdu' : ''}`}
                  dir={lang === 'urdu' ? 'rtl' : 'ltr'}
                  value={messageOf(r)}
                  onChange={(e) => setEdited({ ...edited, [`${lang}-${r.customer_id}`]: e.target.value })}
                />{' '}
                <div className="d-flex flex-wrap gap-2 mt-3">
                  {' '}
                  {r.whatsapp_url ? (
                    <button
                      className="btn btn-whatsapp d-inline-flex align-items-center gap-2"
                      onClick={() => send(r)}
                    >
                      <Icon name="message" size={18} /> Send on WhatsApp
                    </button>
                  ) : (
                    <Link
                      to={`/customers/${r.customer_id}`}
                      className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                    >
                      <Icon name="phone" size={18} /> Add phone to send
                    </Link>
                  )}{' '}
                  <button
                    className="btn btn-light d-inline-flex align-items-center gap-2"
                    onClick={() => copy(r)}
                  >
                    <Icon name="copy" size={18} /> Copy
                  </button>{' '}
                </div>{' '}
              </article>{' '}
            </div>
          ))}{' '}
        </div>
      )}{' '}
    </>
  );
}
