import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Button, Empty, Field, IconButton, Loader, PageHead } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { useLoad } from '../lib/useLoad.js';

const blank = { name: '', native: '', symbol: '', tone: 'orange', order: 0, chapters: [] };

export default function SubjectEdit() {
  const { id } = useParams();
  const state = useLoad(id ? '/subjects' : null);
  if (!id) return <Form subject={blank} />;
  return (
    <Loader state={state}>
      {({ items }) => {
        const subject = items.find((s) => s.id === id);
        return subject ? <Form key={id} subject={subject} /> : <Empty title="Subject not found" />;
      }}
    </Loader>
  );
}

function Form({ subject }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isNew = !subject.id;
  const nextKey = useRef(1);
  const key = () => `n${nextKey.current++}`;
  const [form, setForm] = useState(() => ({ ...subject, order: String(subject.order) }));
  // "old" values are needed to rename a topic in its questions too
  const [chapters, setChapters] = useState(() => subject.chapters.map((c, i) => ({
    key: `c${i}`, no: String(c.no), oldNo: c.no, name: c.name, topics: c.topics.map((t, j) => ({ key: `t${j}`, name: t, old: t })),
  })));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const change = (k, values) => setChapters((list) => list.map((c) => (c.key === k ? { ...c, ...values } : c)));
  const errors = error?.errors ?? {};

  const addChapter = () => {
    const no = Math.max(0, ...chapters.map((c) => Number(c.no) || 0)) + 1;
    setChapters([...chapters, { key: key(), no: String(no), name: '', topics: [{ key: key(), name: '' }] }]);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = {
        name: form.name,
        native: form.native,
        symbol: form.symbol,
        tone: form.tone,
        order: Number(form.order) || 0,
        chapters: chapters.map((c) => ({ no: Number(c.no), name: c.name, topics: c.topics.map((t) => t.name.trim()).filter(Boolean) })),
      };
      if (isNew) {
        await api.post('/admin/subjects', body);
      } else {
        // First rename the topics, so their questions move with them
        for (const c of chapters) {
          for (const t of c.topics) {
            const to = t.name.trim();
            if (t.old && to && to !== t.old) {
              await api.post(`/admin/subjects/${subject.id}/rename-topic`, { chapter: c.oldNo, from: t.old, to });
              // Remember it, in case a later step fails and Save is pressed again
              setChapters((all) => all.map((x) => (x.key !== c.key ? x : { ...x, topics: x.topics.map((y) => (y.key === t.key ? { ...y, old: to } : y)) })));
            }
          }
        }
        await api.put(`/admin/subjects/${subject.id}`, body);
      }
      toast('Subject saved');
      navigate('/subjects');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <PageHead title={isNew ? 'Add subject' : `Edit ${subject.name}`}>
        <Button tone="plain" onClick={() => navigate('/subjects')}>Cancel</Button>
        <Button type="submit" busy={busy}>Save subject</Button>
      </PageHead>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <div className="card grid-3">
        <Field label="Name in English" name="name" value={form.name} onChange={set} error={errors.name} placeholder="Science" />
        <Field label="Name in Kannada" name="native" value={form.native} onChange={set} error={errors.native} placeholder="ವಿಜ್ಞಾನ" />
        <Field label="Symbol" name="symbol" value={form.symbol} onChange={set} error={errors.symbol} maxLength={6} placeholder="H₂O" hint="Shown on the Home card, up to 6 letters" />
        <Field label="Card colour" name="tone" value={form.tone} onChange={set} options={[{ value: 'orange', label: 'Orange' }, { value: 'blue', label: 'Sky blue' }]} />
        <Field label="Position" name="order" type="number" value={form.order} onChange={set} hint="1 comes first" />
      </div>

      <h2 className="section">Chapters and topics</h2>
      {chapters.map((c, i) => (
        <div className="card chapter" key={c.key}>
          <div className="chapter-top">
            <Field label="No." type="number" min="1" value={c.no} onChange={(e) => change(c.key, { no: e.target.value })} error={errors[`chapters.${i}.no`]} />
            <Field label="Chapter name" value={c.name} onChange={(e) => change(c.key, { name: e.target.value })} error={errors[`chapters.${i}.name`]} />
            <IconButton icon="trash" label={`Remove chapter ${c.no}`} danger onClick={() => setChapters(chapters.filter((x) => x.key !== c.key))} />
          </div>
          <div className="topics">
            {c.topics.map((t, j) => (
              <span className="topic" key={t.key}>
                <input
                  aria-label={`Chapter ${c.no}, topic ${j + 1}`}
                  placeholder="Topic name"
                  value={t.name}
                  onChange={(e) => change(c.key, { topics: c.topics.map((x) => (x.key === t.key ? { ...x, name: e.target.value } : x)) })}
                />
                <IconButton icon="close" label="Remove topic" onClick={() => change(c.key, { topics: c.topics.filter((x) => x.key !== t.key) })} />
              </span>
            ))}
            <Button tone="soft" icon="plus" onClick={() => change(c.key, { topics: [...c.topics, { key: key(), name: '' }] })}>Topic</Button>
          </div>
        </div>
      ))}
      <Button tone="soft" icon="plus" onClick={addChapter}>Add chapter</Button>
    </form>
  );
}
