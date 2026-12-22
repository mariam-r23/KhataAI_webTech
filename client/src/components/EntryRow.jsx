import Icon from './Icon.jsx';
/** Editable draft entry used by the photo review screen and the voice confirmation card. */ export default function EntryRow({
  row,
  onChange,
  onRemove,
  customerNames = [],
  idPrefix,
}) {
  const set = (field) => (e) => onChange({ ...row, [field]: e.target.value });
  const invalid = !row.customer_name.trim() || !(Number(row.amount) > 0);
  return (
    <div className={`entry-row ${invalid ? 'entry-row--invalid' : ''}`}>
      {' '}
      <div className="entry-row__head">
        {' '}
        <div className="seg" role="group" aria-label="Entry type">
          {' '}
          <button
            type="button"
            className={`seg__btn ${row.type === 'credit' ? 'is-active is-due' : ''}`}
            onClick={() => onChange({ ...row, type: 'credit' })}
          >
            Udhaar given
          </button>{' '}
          <button
            type="button"
            className={`seg__btn ${row.type === 'payment' ? 'is-active is-paid' : ''}`}
            onClick={() => onChange({ ...row, type: 'payment' })}
          >
            Payment received
          </button>{' '}
        </div>{' '}
        {onRemove && (
          <button
            type="button"
            className="icon-btn"
            onClick={onRemove}
            aria-label="Remove this entry"
            title="Remove"
          >
            {' '}
            <Icon name="trash" size={18} />{' '}
          </button>
        )}{' '}
      </div>{' '}
      <div className="row g-2">
        {' '}
        <div className="col-12 col-md-4">
          {' '}
          <label className="form-label" htmlFor={`${idPrefix}-name`}>
            Customer
          </label>{' '}
          <input
            id={`${idPrefix}-name`}
            className="form-control"
            list={`${idPrefix}-names`}
            value={row.customer_name}
            onChange={set('customer_name')}
          />{' '}
          <datalist id={`${idPrefix}-names`}>
            {customerNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>{' '}
        </div>{' '}
        <div className="col-6 col-md-3">
          {' '}
          <label className="form-label" htmlFor={`${idPrefix}-amt`}>
            Amount (Rs)
          </label>{' '}
          <input
            id={`${idPrefix}-amt`}
            className="form-control"
            type="number"
            min="1"
            inputMode="decimal"
            value={row.amount}
            onChange={set('amount')}
          />{' '}
        </div>{' '}
        <div className="col-6 col-md-5">
          {' '}
          <label className="form-label" htmlFor={`${idPrefix}-item`}>
            Item (optional)
          </label>{' '}
          <input
            id={`${idPrefix}-item`}
            className="form-control"
            value={row.item ?? ''}
            onChange={set('item')}
          />{' '}
        </div>{' '}
      </div>{' '}
    </div>
  );
}
export const toDraft = (t) => ({
  customer_name: t.customer_name ?? '',
  amount: t.amount ?? '',
  type: t.type ?? 'credit',
  item: t.item ?? '',
});
export const draftIsValid = (r) => r.customer_name.trim() && Number(r.amount) > 0;
export const draftToPayload = (r) => ({
  customer_name: r.customer_name.trim(),
  type: r.type,
  amount: Number(r.amount),
  item: r.item?.trim() || null,
});
