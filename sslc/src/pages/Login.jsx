import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import { Button, Field } from '../components/UI.jsx';
import { api, session } from '../lib/api.js';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ contact: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await api.post('/auth/admin/login', form);
      session.set(data);
      onLogin(data.user);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit} noValidate>
        <Logo />
        <h1>Log in</h1>
        <Field label="Email or mobile number" name="contact" autoComplete="username" autoFocus value={form.contact} onChange={set} error={error?.errors.contact} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={set} error={error?.errors.password} />
        {error && !Object.keys(error.errors).length && <p className="error" role="alert">{error.message}</p>}
        <Button type="submit" busy={busy}>Log in</Button>
      </form>
    </div>
  );
}
