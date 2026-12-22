import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useFetch } from '../hooks/useFetch.js';
import ScoreRing, { BAND_LABEL } from '../components/ScoreRing.jsx';
import Money from '../components/Money.jsx';
import { Avatar, Badge, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
const TONE = { low: 'due', medium: 'warn', high: 'paid', insufficient_data: 'neutral' };
export default function TrustPage() {
  const { data, error, loading, reload } = useFetch(() => api.score());
  const [openId, setOpenId] = useState(null); // which customer's factors are expanded
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <>
      {' '}
      <PageHeader
        title="Trust score"
        subtitle="Which customers pay back reliably? Built from your ledger history."
      />{' '}
      {data.customers.length === 0 ? (
        <EmptyState icon="shield" title="No customers yet">
          Record a few entries and scores will appear here.
        </EmptyState>
      ) : (
        <div className="row g-3">
          {' '}
          <div className="col-12 col-lg-4">
            {' '}
            <section className="card-panel text-center">
              {' '}
              <h2 className="card-panel__title">Your customers on average</h2>{' '}
              <div className="d-flex justify-content-center my-3">
                <ScoreRing score={data.average} band={data.band} size={150} />
              </div>{' '}
              <p className="small text-secondary mb-0">
                A simple, explainable v1 heuristic: repayment rate, outstanding ratio and payment recency. Not
                a bank-grade credit score.
              </p>{' '}
            </section>{' '}
          </div>{' '}
          <div className="col-12 col-lg-8">
            {' '}
            <section className="card-panel p-0">
              {' '}
              <ul className="list-clean">
                {' '}
                {data.customers.map((c) => (
                  <li key={c.customer_id} className="trust-row">
                    {' '}
                    <button
                      className="list-row list-row--lg w-100 text-start bg-transparent border-0"
                      aria-expanded={openId === c.customer_id}
                      onClick={() => setOpenId(openId === c.customer_id ? null : c.customer_id)}
                    >
                      {' '}
                      <Avatar name={c.name} /> <span className="list-row__main fw-semibold">{c.name}</span>{' '}
                      <Badge tone={TONE[c.band]}>
                        {c.score == null ? BAND_LABEL[c.band] : `${c.score} · ${BAND_LABEL[c.band]}`}
                      </Badge>{' '}
                    </button>{' '}
                    {openId === c.customer_id && (
                      <div className="trust-row__detail">
                        {' '}
                        {c.factors.length === 0 ? (
                          <span className="text-secondary small">{c.note}</span>
                        ) : (
                          c.factors.map((f) => (
                            <div key={f.name} className="factor">
                              <b>{f.name}</b> <span className="text-secondary small">· {f.detail}</span>
                            </div>
                          ))
                        )}{' '}
                        <div className="d-flex justify-content-between align-items-center mt-2">
                          {' '}
                          <span className="small text-secondary">
                            Current balance <Money value={c.balance} />
                          </span>{' '}
                          <Link to={`/customers/${c.customer_id}`} className="small">
                            Open customer →
                          </Link>{' '}
                        </div>{' '}
                      </div>
                    )}{' '}
                  </li>
                ))}{' '}
              </ul>{' '}
            </section>{' '}
          </div>{' '}
        </div>
      )}{' '}
    </>
  );
}
