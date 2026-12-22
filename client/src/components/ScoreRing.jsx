const COLORS = {
  low: 'var(--due)',
  medium: 'var(--gold)',
  high: 'var(--paid)',
  insufficient_data: 'var(--ink-faint)',
};
export const BAND_LABEL = {
  low: 'Risky',
  medium: 'Fair',
  high: 'Reliable',
  insufficient_data: 'Not enough data',
};
export default function ScoreRing({ score, band, size = 120 }) {
  const r = 46,
    c = 2 * Math.PI * r;
  const pct = score == null ? 0 : score / 100;
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      {' '}
      <svg
        viewBox="0 0 110 110"
        width={size}
        height={size}
        role="img"
        aria-label={`Trust score ${score ?? 'not available'} out of 100`}
      >
        {' '}
        <circle cx="55" cy="55" r={r} className="score-ring__track" />{' '}
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke={COLORS[band]}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform="rotate(-90 55 55)"
        />{' '}
      </svg>{' '}
      <div className="score-ring__text">
        {' '}
        <strong>{score ?? '–'}</strong> <small>{BAND_LABEL[band]}</small>{' '}
      </div>{' '}
    </div>
  );
}
