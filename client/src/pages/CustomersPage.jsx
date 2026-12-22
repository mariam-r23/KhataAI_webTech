import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { timeAgo } from '../utils/format.js';
import Icon from '../components/Icon.jsx';
import Money from '../components/Money.jsx';
import { Avatar, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
export default function CustomersPage() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', credit_limit: '' });
  const [formError, setFormError] = useState(''); // Wait 300ms after typing stops before asking the server (avoids a request per keystroke).
  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(id);
  }, [query]);
  const { data, error, loading, reload } = useFetch(() => api.customers(debounced), [debounced]);
  async function exportCsv() {
    try {
      const blob = await api.exportLedger();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `khata-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Ledger downloaded - open it in Excel or Google Sheets');
    } catch (err) {
      toast(err.message, 'danger');
    }
  }
  async function addCustomer(e) {
    e.preventDefault();
    setFormError('');
    try {
      await api.createCustomer({ name: form.name, phone: form.phone, credit_limit: form.credit_limit });
      toast(`${form.name} added`);
      setForm({ name: '', phone: '', credit_limit: '' });
      setAdding(false);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  }
  return (
    <>
      {' '}
      <PageHeader
        title="Customers"
        subtitle="Everyone who buys on udhaar"
        actions={
          <div className="d-flex gap-2">
            <button className="btn btn-outline-secondary d-inline-flex align-items-center gap-2" onClick={exportCsv} title="Download your whole khata as a spreadsheet">
              <Icon name="download" size={18} /> <span className="d-none d-sm-inline">Export</span>
            </button>
            <button
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              onClick={() => setAdding((a) => !a)}
            >
              <Icon name={adding ? 'x' : 'plus'} size={18} /> {adding ? 'Close' : 'New customer'}
            </button>
          </div>
        }
      />{' '}
      {adding && (
        <form className="card-panel mb-3" onSubmit={addCustomer}>
          {' '}
          <div className="row g-2 align-items-end">
            {' '}
            <div className="col-12 col-md-5">
              {' '}
              <label className="form-label" htmlFor="cname">
                Name
              </label>{' '}
              <input
                id="cname"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                autoFocus
              />{' '}
            </div>{' '}
            <div className="col-12 col-md-4">
              {' '}
              <label className="form-label" htmlFor="cphone">
                WhatsApp / phone (optional)
              </label>{' '}
              <input
                id="cphone"
                className="form-control"
                inputMode="tel"
                placeholder="0300 1234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />{' '}
            </div>{' '}
            <div className="col-6 col-md-2">
              <label className="form-label" htmlFor="climit">
                Udhaar limit
              </label>{' '}
              <input
                id="climit"
                className="form-control"
                inputMode="numeric"
                placeholder="Optional"
                value={form.credit_limit}
                onChange={(e) => setForm({ ...form, credit_limit: e.target.value })}
              />
            </div>{' '}
            <div className="col-6 col-md-2">
              <button className="btn btn-primary w-100">Save</button>
            </div>{' '}
          </div>{' '}
          {formError && (
            <div className="text-danger small mt-2" role="alert">
              {formError}
            </div>
          )}{' '}
        </form>
      )}{' '}
      <div className="search mb-3">
        {' '}
        <Icon name="search" size={18} />{' '}
        <input
          className="form-control"
          type="search"
          placeholder="Search customers"
          aria-label="Search customers"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />{' '}
      </div>{' '}
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.customers.length === 0 ? (
        <EmptyState icon="users" title={debounced ? 'No matching customers' : 'No customers yet'}>
          {' '}
          {debounced
            ? 'Try a different name.'
            : 'Customers appear automatically when you save an entry, or add one above.'}{' '}
        </EmptyState>
      ) : (
        <ul className="list-clean card-panel p-0">
          {' '}
          {data.customers.map((c) => (
            <li key={c.id}>
              {' '}
              <Link to={`/customers/${c.id}`} className="list-row list-row--lg">
                {' '}
                <Avatar name={c.name} />{' '}
                <span className="list-row__main">
                  {' '}
                  <span className="fw-semibold">{c.name}</span>{' '}
                  <small className="d-block text-secondary">
                    {c.balance > 0 ? 'Owes the shop' : c.balance < 0 ? 'Advance paid' : 'Settled'} · last
                    activity {timeAgo(c.last_activity)}
                  </small>{' '}
                </span>{' '}
                <Money value={c.balance} />{' '}
              </Link>{' '}
            </li>
          ))}{' '}
        </ul>
      )}{' '}
    </>
  );
}
