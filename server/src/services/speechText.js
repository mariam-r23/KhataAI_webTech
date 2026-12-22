import { numberToRomanUrdu } from '../utils/urduNumbers.js';

/** Sentences the app reads aloud after a voice entry ("Aslam, 500 rupees, credit given. Is that correct?"). */
export function readBack(t) {
  const amount = Math.round(t.amount);
  const credit = t.type === 'credit';
  return {
    english: `${t.customer_name}, ${amount} rupees, ${credit ? 'credit given' : 'payment received'}. Is that correct?`,
    roman_urdu: `${t.customer_name}, ${numberToRomanUrdu(amount)} rupay, ${credit ? 'udhaar diya' : 'wapas mila'}. Kya yeh sahi hai?`,
    urdu: `${t.customer_name}، ${amount} روپے، ${credit ? 'ادھار دیا' : 'رقم وصول ہوئی'}۔ کیا یہ درست ہے؟`,
  };
}
