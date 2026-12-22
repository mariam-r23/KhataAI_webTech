// One small wrapper around fetch(): adds the JWT, parses JSON, and turns errors into Error objects.
const TOKEN_KEY = 'khata_token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};
async function request(path, { method = 'GET', body, form, raw } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: form ?? (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw Object.assign(new Error('Cannot reach the server. Check your connection.'), { status: 0 });
  }
  if (res.status === 401 && token && !path.startsWith('/auth/')) onUnauthorized();
  if (!res.ok) {
    let data = {};
    try {
      data = await res.json();
    } catch {
      /* not JSON */
    }
    throw Object.assign(new Error(data.error || res.statusText), {
      status: res.status,
      details: data.details,
    });
  }
  if (res.status === 204) return null;
  return raw ? res.blob() : res.json();
}
const qs = (params = {}) => {
  const s = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
  ).toString();
  return s ? `?${s}` : '';
};
export const api = {
  // auth
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  me: () => request('/auth/me'), // data
  dashboard: () => request('/dashboard'),
  summary: () => request('/summary/today'),
  score: () => request('/score'),
  customers: (q) => request(`/customers${qs({ q })}`),
  customer: (id) => request(`/customers/${id}`),
  createCustomer: (b) => request('/customers', { method: 'POST', body: b }),
  updateCustomer: (id, b) => request(`/customers/${id}`, { method: 'PATCH', body: b }),
  deleteCustomer: (id) => request(`/customers/${id}`, { method: 'DELETE' }),
  transactions: (params) => request(`/transactions${qs(params)}`),
  addTransaction: (b) => request('/transactions', { method: 'POST', body: b }),
  addBulk: (b) => request('/transactions/bulk', { method: 'POST', body: b }),
  exportLedger: () => request('/export/ledger.csv', { raw: true }),
  deleteTransaction: (id) => request(`/transactions/${id}`, { method: 'DELETE' }),
  reminders: (lang) => request(`/reminders${qs({ lang })}`),
  logReminder: (id, message) => request(`/reminders/${id}/log`, { method: 'POST', body: { message } }),
  stock: () => request('/stock'),
  addStock: (item) => request('/stock', { method: 'POST', body: { item } }),
  resolveStock: (id, resolved) => request(`/stock/${id}`, { method: 'PATCH', body: { resolved } }),
  deleteStock: (id) => request(`/stock/${id}`, { method: 'DELETE' }), // AI
  aiStatus: () => request('/ai/status'),
  aiPhoto: (file) => {
    const f = new FormData();
    f.append('file', file);
    return request('/ai/photo', { method: 'POST', form: f });
  },
  aiVoice: (file, languageMode) => {
    const f = new FormData();
    f.append('language_mode', languageMode); // text fields first so the server sees them
    f.append('file', file);
    return request('/ai/voice', { method: 'POST', form: f });
  },
  aiSpeak: (text) => request('/ai/speak', { method: 'POST', body: { text }, raw: true }),
};
