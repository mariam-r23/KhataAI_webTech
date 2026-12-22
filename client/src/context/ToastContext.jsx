import { createContext, useCallback, useContext, useState } from 'react';
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((message, variant = 'success') => {
    const id = crypto.randomUUID();
    setToasts((t) => [...t, { id, message, variant }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {' '}
      {children}{' '}
      <div className="toast-stack" aria-live="polite">
        {' '}
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item toast-item--${t.variant}`} role="status">
            {t.message}
          </div>
        ))}{' '}
      </div>{' '}
    </ToastContext.Provider>
  );
}
