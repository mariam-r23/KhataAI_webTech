import { rs } from '../utils/format.js';
/** Amount coloured by meaning: red = customer owes, green = settled/credit in shop's favour. */ export default function Money({
  value,
  signed,
  tone,
  className = '',
}) {
  const t = tone ?? (value > 0 ? 'due' : value < 0 ? 'paid' : 'zero');
  const sign = signed ? (value > 0 ? '+ ' : '− ') : '';
  return (
    <span className={`money money--${t} ${className}`}>
      {sign}
      {rs(Math.abs(value))}
    </span>
  );
}
