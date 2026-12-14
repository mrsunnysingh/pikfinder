import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, Info, X } from '@phosphor-icons/react';

const ToastContext = createContext(() => {});

export const useToast = () => useContext(ToastContext);

function ToastIcon({ type }) {
  if (type === 'success') return <CheckCircle weight="fill" />;
  if (type === 'error') return <XCircle weight="fill" />;
  return <Info weight="fill" />;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((message, type = 'success', duration = 3200) => {
    const id = ++idRef.current;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => remove(id), duration);
  }, [remove]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span className="toast-icon"><ToastIcon type={t.type} /></span>
            <span className="toast-msg">{t.message}</span>
            <button className="toast-close" onClick={() => remove(t.id)} aria-label="Dismiss"><X /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
