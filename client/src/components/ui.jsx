import Icon from './Icon.jsx';
import { initials } from '../utils/format.js';
export const PageHeader = ({ title, subtitle, actions, back }) => (
  <div className="page-header">
    {' '}
    <div className="min-w-0">
      {' '}
      {back} <h1 className="page-title">{title}</h1> {subtitle && <p className="page-sub">{subtitle}</p>}{' '}
    </div>{' '}
    {actions && <div className="page-actions">{actions}</div>}{' '}
  </div>
);
export const Spinner = ({ label = 'Loading…' }) => (
  <div className="state-box" role="status">
    {' '}
    <div className="spinner-border spinner-border-sm text-secondary" aria-hidden="true" />{' '}
    <span>{label}</span>{' '}
  </div>
);
export const EmptyState = ({ icon = 'book', title, children, action }) => (
  <div className="state-box state-box--empty">
    {' '}
    <span className="state-box__icon">
      <Icon name={icon} size={26} />
    </span>{' '}
    <strong>{title}</strong> {children && <p>{children}</p>} {action}{' '}
  </div>
);
export const ErrorState = ({ error, onRetry }) => (
  <div className="state-box state-box--error" role="alert">
    {' '}
    <strong>Something went wrong</strong> <p>{error?.message || 'Please try again.'}</p>{' '}
    {onRetry && (
      <button className="btn btn-outline-secondary btn-sm" onClick={onRetry}>
        Try again
      </button>
    )}{' '}
  </div>
);
export const Avatar = ({ name, size }) => (
  <span className={`avatar ${size === 'lg' ? 'avatar--lg' : ''}`}>{initials(name)}</span>
);
export const Badge = ({ tone = 'neutral', children }) => (
  <span className={`pill pill--${tone}`}>{children}</span>
);
export function ConfirmModal({ title, children, confirmLabel = 'Delete', onConfirm, onCancel, busy }) {
  return (
    <>
      {' '}
      <div
        className="modal d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        {' '}
        <div className="modal-dialog modal-dialog-centered">
          {' '}
          <div className="modal-content">
            {' '}
            <div className="modal-header border-0 pb-0">
              {' '}
              <h2 className="modal-title fs-5" id="confirm-title">
                {title}
              </h2>{' '}
              <button type="button" className="btn-close" aria-label="Close" onClick={onCancel} />{' '}
            </div>{' '}
            <div className="modal-body text-secondary">{children}</div>{' '}
            <div className="modal-footer border-0 pt-0">
              {' '}
              <button className="btn btn-light" onClick={onCancel}>
                Cancel
              </button>{' '}
              <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>
                {busy ? 'Please wait…' : confirmLabel}
              </button>{' '}
            </div>{' '}
          </div>{' '}
        </div>{' '}
      </div>{' '}
      <div className="modal-backdrop show" />{' '}
    </>
  );
}
