import { config } from '../config.js';
const MS_DAY = 86_400_000;
/** "YYYY-MM-DD" of a timestamp in the shop's local timezone (default PKT, UTC+5). */ export function dayKey(
  isoOrDate
) {
  const ms = new Date(isoOrDate).getTime() + config.tzOffsetMinutes * 60_000;
  return new Date(ms).toISOString().slice(0, 10);
}
export const todayKey = () => dayKey(new Date());
/** Last `n` day keys ending today, oldest first. */ export function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(Date.now() - i * MS_DAY));
  return out;
}
export const daysBetween = (a, b = new Date()) =>
  Math.max(0, Math.floor((new Date(b).getTime() - new Date(a).getTime()) / MS_DAY));
