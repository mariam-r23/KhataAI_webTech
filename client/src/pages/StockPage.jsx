import { useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { timeAgo } from '../utils/format.js';
import Icon from '../components/Icon.jsx';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
export default function StockPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => api.stock());
  const [item, setItem] = useState('');
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const open = data.flags.filter((f) => !f.resolved);
  const done = data.flags.filter((f) => f.resolved);
  async function add(e) {
    e.preventDefault();
    try {
      const { flag } = await api.addStock(item);
      toast(
        flag.duplicate ? `${flag.item} is already flagged` : `${item} flagged as low`,
        flag.duplicate ? 'warning' : 'success'
      );
      setItem('');
      reload();
    } catch (err) {
      toast(err.message, 'danger');
    }
  }
  const act = (fn) => async () => {
    try {
      await fn();
      reload();
    } catch (err) {
      toast(err.message, 'danger');
    }
  };
  return (
    <>
      {' '}
      <PageHeader
        title="Stock alerts"
        subtitle="Items to restock. Say “chini khatam ho gayi” while recording and it shows up here."
      />{' '}
      <form className="card-panel mb-3 d-flex gap-2" onSubmit={add}>
        {' '}
        <input
          className="form-control"
          placeholder="Item running low (e.g. atta)"
          aria-label="Item running low"
          value={item}
          onChange={(e) => setItem(e.target.value)}
          required
          maxLength={60}
        />{' '}
        <button className="btn btn-primary text-nowrap">Flag item</button>{' '}
      </form>{' '}
      <section className="card-panel mb-3">
        {' '}
        <h2 className="card-panel__title">To restock ({open.length})</h2>{' '}
        {open.length === 0 ? (
          <EmptyState icon="box" title="Nothing running low" />
        ) : (
          <ul className="list-clean">
            {' '}
            {open.map((f) => (
              <li key={f.id} className="list-row">
                {' '}
                <span className="list-row__main">
                  <span className="fw-semibold text-capitalize">{f.item}</span>
                  <small className="d-block text-secondary">flagged {timeAgo(f.flagged_at)}</small>
                </span>{' '}
                <button
                  className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
                  onClick={act(() => api.resolveStock(f.id, true))}
                >
                  <Icon name="check" size={16} /> Restocked
                </button>{' '}
                <button
                  className="icon-btn icon-btn--danger"
                  aria-label={`Delete ${f.item}`}
                  onClick={act(() => api.deleteStock(f.id))}
                >
                  <Icon name="trash" size={16} />
                </button>{' '}
              </li>
            ))}{' '}
          </ul>
        )}{' '}
      </section>{' '}
      {done.length > 0 && (
        <section className="card-panel">
          {' '}
          <h2 className="card-panel__title">Restocked</h2>{' '}
          <ul className="list-clean">
            {' '}
            {done.map((f) => (
              <li key={f.id} className="list-row text-secondary">
                {' '}
                <span className="list-row__main text-capitalize text-decoration-line-through">
                  {f.item}
                </span>{' '}
                <button className="btn btn-sm btn-light" onClick={act(() => api.resolveStock(f.id, false))}>
                  Undo
                </button>{' '}
              </li>
            ))}{' '}
          </ul>{' '}
        </section>
      )}{' '}
    </>
  );
}
