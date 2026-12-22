import { limitMessage } from '../utils/limits.js';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { rs, shortDate } from '../utils/format.js';
import Icon from '../components/Icon.jsx';
import Money from '../components/Money.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import { Avatar, ConfirmModal, EmptyState, ErrorState, Spinner } from '../components/ui.jsx';
export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => api.customer(id), [id]);
  const [entry, setEntry] = useState({ type: 'credit', amount: '', item: '' });
  const [entryError, setEntryError] = useState('');
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ name: '', phone: '', credit_limit: '' });
  const [toDelete, setToDelete] = useState(null); // { kind: 'txn' | 'customer', id }
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { customer, transactions, trust } = data;
  async function addEntry(e) {
    e.preventDefault();
    setEntryError('');
    try {
      const r = await api.addTransaction({
        customer_id: customer.id,
        type: entry.type,
        amount: entry.amount,
        item: entry.item || null,
      });
      setEntry({ ...entry, amount: '', item: '' });
      toast('Entry saved');
      if (r.warning) toast(limitMessage(r.warning), 'warning');
      reload();
    } catch (err) {
      setEntryError(err.message);
    }
  }
  async function saveEdit(e) {
    e.preventDefault();
    try {
      await api.updateCustomer(customer.id, { name: edit.name, phone: edit.phone, credit_limit: edit.credit_limit });
      setEditing(false);
      toast('Customer updated');
      reload();
    } catch (err) {
      toast(err.message, 'danger');
    }
  }
  async function confirmDelete() {
    setBusy(true);
    try {
      if (toDelete.kind === 'txn') {
        await api.deleteTransaction(toDelete.id);
        toast('Entry deleted');
        reload();
        setToDelete(null);
      } else {
        await api.deleteCustomer(customer.id);
        toast('Customer deleted');
        navigate('/customers');
      }
    } catch (err) {
      toast(err.message, 'danger');
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {' '}
      <Link to="/customers" className="back-link">
        <Icon name="back" size={16} /> All customers
      </Link>{' '}
      <section className="card-panel mb-3">
        {' '}
        <div className="d-flex flex-wrap align-items-center gap-3">
          {' '}
          <Avatar name={customer.name} size="lg" />{' '}
          <div className="flex-grow-1 min-w-0">
            {' '}
            {editing ? (
              <form onSubmit={saveEdit} className="d-flex flex-wrap gap-2">
                {' '}
                <input
                  className="form-control w-auto flex-grow-1"
                  aria-label="Name"
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                  required
                />{' '}
                <input
                  className="form-control w-auto flex-grow-1"
                  aria-label="Phone"
                  placeholder="Phone"
                  value={edit.phone}
                  onChange={(e) => setEdit({ ...edit, phone: e.target.value })}
                />{' '}
                <input
                  className="form-control w-auto flex-grow-1"
                  aria-label="Udhaar limit in rupees"
                  placeholder="Udhaar limit (Rs)"
                  inputMode="numeric"
                  value={edit.credit_limit}
                  onChange={(e) => setEdit({ ...edit, credit_limit: e.target.value })}
                />{' '}
                <button className="btn btn-primary">Save</button>{' '}
                <button type="button" className="btn btn-light" onClick={() => setEditing(false)}>
                  Cancel
                </button>{' '}
              </form>
            ) : (
              <>
                {' '}
                <h1 className="page-title mb-0">{customer.name}</h1>{' '}
                <p className="page-sub mb-0">{customer.phone || 'No phone number yet'}</p>{' '}
              </>
            )}{' '}
          </div>{' '}
          {!editing && (
            <div className="d-flex gap-1">
              {' '}
              <button
                className="icon-btn"
                aria-label="Edit customer"
                title="Edit"
                onClick={() => {
                  setEdit({ name: customer.name, phone: customer.phone || '', credit_limit: customer.credit_limit ?? '' });
                  setEditing(true);
                }}
              >
                <Icon name="pencil" size={18} />
              </button>{' '}
              <button
                className="icon-btn icon-btn--danger"
                aria-label="Delete customer"
                title="Delete customer"
                onClick={() => setToDelete({ kind: 'customer' })}
              >
                <Icon name="trash" size={18} />
              </button>{' '}
            </div>
          )}{' '}
        </div>{' '}
        <hr />{' '}
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3">
          {' '}
          <div>
            {' '}
            <span className="stat-card__label">
              {customer.balance > 0 ? 'Owes the shop' : customer.balance < 0 ? 'Advance paid' : 'All settled'}
            </span>{' '}
            <div>
              <Money value={customer.balance} className="balance-big" />
            {customer.credit_limit ? (
              <div className="limit-meter mt-2">
                <div className="d-flex justify-content-between small">
                  <span>Udhaar limit {rs(customer.credit_limit)}</span>
                  <span className={customer.balance > customer.credit_limit ? 'text-danger fw-semibold' : 'text-muted'}>
                    {customer.balance > customer.credit_limit
                      ? `Over by ${rs(customer.balance - customer.credit_limit)}`
                      : `${Math.max(0, Math.round((customer.balance / customer.credit_limit) * 100))}% used`}
                  </span>
                </div>
                <div className="limit-meter__track" role="progressbar" aria-valuemin="0" aria-valuemax="100"
                  aria-valuenow={Math.min(100, Math.round((customer.balance / customer.credit_limit) * 100))}>
                  <div
                    className={`limit-meter__bar ${customer.balance > customer.credit_limit ? 'is-over' : customer.balance / customer.credit_limit > 0.8 ? 'is-near' : ''}`}
                    style={{ width: `${Math.min(100, Math.max(0, (customer.balance / customer.credit_limit) * 100))}%` }}
                  />
                </div>
              </div>
            ) : null}
            </div>{' '}
          </div>{' '}
          {customer.balance > 0 && (
            <Link to="/reminders" className="btn btn-outline-primary d-inline-flex align-items-center gap-2">
              <Icon name="bell" size={18} /> Send reminder
            </Link>
          )}{' '}
        </div>{' '}
      </section>{' '}
      <div className="row g-3">
        {' '}
        <div className="col-12 col-lg-7">
          {' '}
          <form className="card-panel mb-3" onSubmit={addEntry}>
            {' '}
            <h2 className="card-panel__title">Quick entry</h2>{' '}
            <div className="seg mb-3" role="group" aria-label="Entry type">
              {' '}
              <button
                type="button"
                className={`seg__btn ${entry.type === 'credit' ? 'is-active is-due' : ''}`}
                onClick={() => setEntry({ ...entry, type: 'credit' })}
              >
                Udhaar given
              </button>{' '}
              <button
                type="button"
                className={`seg__btn ${entry.type === 'payment' ? 'is-active is-paid' : ''}`}
                onClick={() => setEntry({ ...entry, type: 'payment' })}
              >
                Payment received
              </button>{' '}
            </div>{' '}
            <div className="row g-2">
              {' '}
              <div className="col-5">
                <input
                  className="form-control"
                  type="number"
                  min="1"
                  inputMode="decimal"
                  placeholder="Amount"
                  aria-label="Amount in rupees"
                  value={entry.amount}
                  onChange={(e) => setEntry({ ...entry, amount: e.target.value })}
                  required
                />
              </div>{' '}
              <div className="col-7">
                <input
                  className="form-control"
                  placeholder="Item (optional)"
                  aria-label="Item"
                  value={entry.item}
                  onChange={(e) => setEntry({ ...entry, item: e.target.value })}
                />
              </div>{' '}
            </div>{' '}
            {entryError && (
              <div className="text-danger small mt-2" role="alert">
                {entryError}
              </div>
            )}{' '}
            <button className="btn btn-primary mt-3">Save entry</button>{' '}
          </form>{' '}
          <section className="card-panel">
            {' '}
            <h2 className="card-panel__title">History</h2>{' '}
            {transactions.length === 0 ? (
              <EmptyState icon="book" title="No entries yet" />
            ) : (
              <ul className="list-clean">
                {' '}
                {transactions.map((t) => (
                  <li key={t.id} className="list-row">
                    {' '}
                    <span className={`txn-dot txn-dot--${t.type}`} aria-hidden="true" />{' '}
                    <span className="list-row__main">
                      {' '}
                      <span className="fw-semibold">
                        {t.type === 'credit' ? 'Udhaar given' : 'Payment received'}
                      </span>{' '}
                      <small className="d-block text-secondary">
                        {[shortDate(t.created_at), t.item, t.source !== 'manual' && `via ${t.source}`]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>{' '}
                    </span>{' '}
                    <span className="text-end">
                      {' '}
                      <span className={`money money--${t.type === 'credit' ? 'due' : 'paid'}`}>
                        {t.type === 'credit' ? '+' : '−'} {rs(t.amount)}
                      </span>{' '}
                      <small className="d-block text-secondary">Balance {rs(t.balance_after)}</small>{' '}
                    </span>{' '}
                    <button
                      className="icon-btn icon-btn--danger"
                      aria-label="Delete this entry"
                      onClick={() => setToDelete({ kind: 'txn', id: t.id })}
                    >
                      <Icon name="trash" size={16} />
                    </button>{' '}
                  </li>
                ))}{' '}
              </ul>
            )}{' '}
          </section>{' '}
        </div>{' '}
        <div className="col-12 col-lg-5">
          {' '}
          <section className="card-panel">
            {' '}
            <h2 className="card-panel__title">Trust score</h2>{' '}
            <div className="d-flex align-items-center gap-3 mb-3">
              {' '}
              <ScoreRing score={trust.score} band={trust.band} size={96} />{' '}
              <p className="text-secondary small mb-0">
                {trust.score == null ? trust.note : 'How reliably this customer pays back udhaar.'}
              </p>{' '}
            </div>{' '}
            {trust.factors.map((f) => (
              <div key={f.name} className="factor">
                {' '}
                <div className="d-flex justify-content-between">
                  <b>{f.name}</b>
                  <span className="text-secondary small">{f.weight * 100}% weight</span>
                </div>{' '}
                <span className="text-secondary small">{f.detail}</span>{' '}
              </div>
            ))}{' '}
          </section>{' '}
        </div>{' '}
      </div>{' '}
      {toDelete && (
        <ConfirmModal
          title={toDelete.kind === 'txn' ? 'Delete this entry?' : `Delete ${customer.name}?`}
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          {' '}
          {toDelete.kind === 'txn'
            ? 'The balance will be recalculated.'
            : 'This removes the customer and all of their entries. This cannot be undone.'}{' '}
        </ConfirmModal>
      )}{' '}
    </>
  );
}
