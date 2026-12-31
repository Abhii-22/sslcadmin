import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export function PageHead({ title, text, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}

export function Button({ tone = 'main', icon, busy, children, className = '', ...rest }) {
  return (
    <button type="button" className={`btn ${tone} ${className}`} {...rest} disabled={busy || rest.disabled}>
      {icon && <Icon name={icon} size={18} />}
      {busy ? 'Please wait…' : children}
    </button>
  );
}

export function IconButton({ icon, label, danger, filled, ...rest }) {
  return (
    <button type="button" className={`icon-btn ${danger ? 'danger' : ''}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={19} filled={filled} />
    </button>
  );
}

// A label with an input, textarea or select. Pass "options" for a select, "rows" for a textarea.
export function Field({ label, hint, error, options, empty, rows, className = '', ...rest }) {
  const id = useId();
  const props = { id, 'aria-invalid': !!error, 'aria-describedby': hint || error ? `${id}-note` : undefined, ...rest };
  let input = <input {...props} />;
  if (rows) input = <textarea rows={rows} {...props} />;
  if (options) {
    input = (
      <select {...props}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {input}
      {(error || hint) && <small id={`${id}-note`} className={error ? 'error' : ''}>{error || hint}</small>}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="dialog-head">
        <h2>{title}</h2>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}

// Asks before deleting. onConfirm does the work; an error stays on the screen.
export function Confirm({ title, text, action = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-end">
        <Button tone="plain" onClick={onClose}>Cancel</Button>
        <Button tone="red" busy={busy} onClick={run}>{action}</Button>
      </div>
    </Modal>
  );
}

export const Badge = ({ tone = 'blue', children }) => <span className={`badge ${tone}`}>{children}</span>;

export function Empty({ title, text, children }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

// Shows "Loading" or the error until the data has arrived
export function Loader({ state, children }) {
  if (state.error && !state.loading) {
    return (
      <Empty title="Could not load" text={state.error.message}>
        <Button onClick={state.reload}>Try again</Button>
      </Empty>
    );
  }
  if (!state.data) return <p className="loading">Loading…</p>;
  return <div className={state.loading ? 'reloading' : ''}>{children(state.data)}</div>;
}

export function Pager({ page, pages, total, onPage }) {
  if (pages <= 1) return <p className="count">{`Total: ${total}`}</p>;
  return (
    <nav className="pager" aria-label="Pages">
      <Button tone="plain" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span>{`Page ${page} of ${pages}, total ${total}`}</span>
      <Button tone="plain" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}

// Waits until typing stops before searching
export function SearchBox({ value, onSearch, label }) {
  const [text, setText] = useState(value);
  const search = useRef(onSearch);
  useEffect(() => { search.current = onSearch; });
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => search.current(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text, value]);
  return (
    <div className="search">
      <Icon name="search" size={18} />
      <input type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}
