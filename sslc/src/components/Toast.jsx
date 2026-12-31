import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

// const toast = useToast(); toast('Saved'); toast(error.message, 'bad');
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [item, setItem] = useState(null);
  const timer = useRef(0);
  const show = useCallback((text, tone = 'good') => {
    clearTimeout(timer.current);
    setItem({ text, tone });
    timer.current = setTimeout(() => setItem(null), tone === 'bad' ? 7000 : 3000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="toast-area">
        {item && <div className={`toast ${item.tone}`}>{item.text}</div>}
      </div>
    </ToastContext.Provider>
  );
}
