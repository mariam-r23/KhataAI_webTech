import { rs } from './format.js';

/** "Zeeshan is now Rs 300 over their Rs 1,000 udhaar limit" */
export const limitMessage = (w) => `${w.customer_name} is now ${rs(w.over_by)} over their ${rs(w.limit)} udhaar limit`;
