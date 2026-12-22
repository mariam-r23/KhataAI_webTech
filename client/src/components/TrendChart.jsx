import { rs, shortDate } from '../utils/format.js';
/** Hand-made SVG bar chart: udhaar given vs payments received per day. No chart library needed. */ export default function TrendChart({
  series,
}) {
  const W = 560,
    H = 200,
    padL = 8,
    padB = 26,
    padT = 12;
  const max = Math.max(1, ...series.flatMap((d) => [d.credit, d.payment]));
  const slot = (W - padL) / series.length;
  const bar = Math.min(22, slot / 3);
  const y = (v) => padT + (H - padB - padT) * (1 - v / max);
  return (
    <figure className="m-0">
      {' '}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart"
        role="img"
        aria-label={`Udhaar given and payments received over the last ${series.length} days`}
      >
        {' '}
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1={padL} x2={W} y1={y(max * f)} y2={y(max * f)} className="chart__grid" />
        ))}{' '}
        {series.map((d, i) => {
          const cx = padL + slot * i + slot / 2;
          return (
            <g key={d.date}>
              {' '}
              <title>{`${shortDate(d.date)}: given ${rs(d.credit)}, received ${rs(d.payment)}`}</title>{' '}
              <rect
                x={cx - bar - 2}
                width={bar}
                y={y(d.credit)}
                height={H - padB - y(d.credit)}
                rx="3"
                className="chart__credit"
              />{' '}
              <rect
                x={cx + 2}
                width={bar}
                y={y(d.payment)}
                height={H - padB - y(d.payment)}
                rx="3"
                className="chart__payment"
              />{' '}
              <text x={cx} y={H - 8} textAnchor="middle" className="chart__label">
                {shortDate(d.date)}
              </text>{' '}
            </g>
          );
        })}{' '}
      </svg>{' '}
      <figcaption className="chart__legend">
        {' '}
        <span>
          <i className="dot dot--credit" /> Udhaar given
        </span>{' '}
        <span>
          <i className="dot dot--payment" /> Payments received
        </span>{' '}
      </figcaption>{' '}
    </figure>
  );
}
