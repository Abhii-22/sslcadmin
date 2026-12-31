import { useState } from 'react';
import { useToast } from '../components/Toast.jsx';
import { Button, Confirm, Field, IconButton, Loader, PageHead } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { dateText } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

export default function Messages() {
  return (
    <>
      <PageHead title="Messages and exams" />
      <div className="two">
        <Notifications />
        <Exams />
      </div>
    </>
  );
}

function Notifications() {
  const toast = useToast();
  const state = useLoad('/notifications');
  const [form, setForm] = useState({ title: '', text: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/admin/notifications', form);
      setForm({ title: '', text: '' });
      toast('Message added');
      state.reload();
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <section className="card">
      <h2>Messages to students</h2>
      <p>Shown under the bell in the app. It does not ring the phone.</p>
      <form onSubmit={send} noValidate>
        <Field label="Title" name="title" value={form.title} onChange={set} error={error?.errors.title} placeholder="New Science paper added" />
        <Field label="Message (optional)" name="text" rows={3} value={form.text} onChange={set} error={error?.errors.text} />
        {error && !Object.keys(error.errors).length && <p className="error" role="alert">{error.message}</p>}
        <Button type="submit" busy={busy}>Add message</Button>
      </form>
      <Loader state={state}>
        {({ items }) => (
          <ul className="list">
            {items.map((n) => (
              <li key={n.id}>
                <div><strong>{n.title}</strong>{n.text && <p>{n.text}</p>}<small>{dateText(n.createdAt)}</small></div>
                <IconButton icon="trash" label={`Delete ${n.title}`} danger onClick={() => setRemoving(n)} />
              </li>
            ))}
          </ul>
        )}
      </Loader>
      {removing && (
        <Confirm title="Delete this message?" text={removing.title} onClose={() => setRemoving(null)} onConfirm={async () => { await api.remove(`/admin/notifications/${removing.id}`); state.reload(); }} />
      )}
    </section>
  );
}

const newExam = { id: null, name: '', date: '' };

function Exams() {
  const toast = useToast();
  const state = useLoad('/exams');
  const [form, setForm] = useState(newExam);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { id, ...body } = form;
    try {
      if (id) await api.put(`/admin/exams/${id}`, body);
      else await api.post('/admin/exams', body);
      setForm(newExam);
      toast('Exam date saved');
      state.reload();
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <section className="card">
      <h2>Exam dates</h2>
      <p>Used for the &quot;days to exam&quot; counter on the Home page.</p>
      <form onSubmit={save} noValidate>
        <Field label="Exam name" name="name" value={form.name} onChange={set} error={error?.errors.name} placeholder="SSLC Exam 1" />
        <Field label="First day" name="date" type="date" value={form.date} onChange={set} error={error?.errors.date} />
        {error && !Object.keys(error.errors).length && <p className="error" role="alert">{error.message}</p>}
        <div className="line">
          <Button type="submit" busy={busy}>{form.id ? 'Save changes' : 'Add exam'}</Button>
          {form.id && <Button tone="plain" onClick={() => { setForm(newExam); setError(null); }}>Cancel</Button>}
        </div>
      </form>
      <Loader state={state}>
        {({ items }) => (
          <ul className="list">
            {items.map((x) => (
              <li key={x.id}>
                <div><strong>{x.name}</strong><small>{dateText(`${x.date}T00:00:00`)}</small></div>
                <span className="row-actions">
                  <IconButton icon="edit" label={`Edit ${x.name}`} onClick={() => { setForm(x); setError(null); }} />
                  <IconButton icon="trash" label={`Delete ${x.name}`} danger onClick={() => setRemoving(x)} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Loader>
      {removing && (
        <Confirm title={`Delete ${removing.name}?`} text="It will be removed from the counter in the app." onClose={() => setRemoving(null)} onConfirm={async () => { await api.remove(`/admin/exams/${removing.id}`); if (form.id === removing.id) setForm(newExam); state.reload(); }} />
      )}
    </section>
  );
}
