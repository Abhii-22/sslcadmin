import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import AnswerEditor from '../components/AnswerEditor.jsx';
import ImageInput from '../components/ImageInput.jsx';
import { useToast } from '../components/Toast.jsx';
import { Button, Empty, Field, Loader, PageHead } from '../components/UI.jsx';
import YearsInput from '../components/YearsInput.jsx';
import { api } from '../lib/api.js';
import { mediums } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

// Between the form and the shape used by the backend
const toParts = (blocks) => blocks.map((b, i) => {
  const [kind] = Object.keys(b);
  return { id: `p${i}`, kind, value: kind === 'points' ? b.points.join('\n') : b[kind] };
});
const toBlocks = (parts) => parts
  .filter((p) => p.value.trim())
  .map((p) => ({ [p.kind]: p.kind === 'points' ? p.value.split('\n').map((x) => x.trim()).filter(Boolean) : p.value.trim() }));

const blank = {
  subject: '', chapter: '', topic: '', medium: 'kn', marks: '', q: '', image: null, choice: false,
  options: ['', '', '', ''], correct: '', parts: [{ id: 'first', kind: 'text', value: '' }], years: [], important: false, status: 'draft',
};
const fromQuestion = (x) => ({
  ...x,
  chapter: String(x.chapter),
  marks: String(x.marks),
  choice: !!x.options,
  options: [0, 1, 2, 3].map((i) => x.options?.[i] ?? ''),
  correct: x.correct == null ? '' : String(x.correct),
  parts: toParts(x.a),
});

export default function QuestionEdit() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const kind = id ? '' : params.get('for'); // 'repeated' or 'important' when opened from those pages
  // After "Publish and add another", a fresh form opens with the same place filled in
  const [next, setNext] = useState({ round: 0, place: {} });
  const subjects = useLoad('/subjects');
  const question = useLoad(id ? `/admin/questions/${id}` : null);
  return (
    <Loader state={subjects}>
      {({ items }) => {
        if (!items.length) return <Empty title="Add a subject first" text="A question needs a subject, chapter and topic."><Link to="/subjects/new">Add subject</Link></Empty>;
        if (!id) return <Form key={next.round} subjects={items} kind={kind} start={{ ...blank, important: kind === 'important', ...next.place }} onNext={(place) => setNext({ round: next.round + 1, place })} />;
        return (
          <Loader state={question}>
            {({ item }) => (item.id === id ? <Form key={id} id={id} subjects={items} start={fromQuestion(item)} /> : <p className="loading">Loading…</p>)}
          </Loader>
        );
      }}
    </Loader>
  );
}

const titles = { repeated: 'Add repeated question', important: 'Add important question' };

function Form({ id, kind, subjects, start, onNext }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(start);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState('');
  const errors = error?.errors ?? {};
  const put = (values) => setForm((old) => ({ ...old, ...values }));
  const set = (e) => put({ [e.target.name]: e.target.value });

  const subject = subjects.find((s) => s.id === form.subject);
  const chapter = subject?.chapters.find((c) => String(c.no) === form.chapter);

  const save = async (status, another) => {
    if (kind === 'repeated' && form.years.length < 2) {
      setError({ message: 'Choose two or more years for a repeated question', errors: { years: 'Choose two or more years' } });
      window.scrollTo(0, 0);
      return;
    }
    setBusy(another ? 'another' : status);
    setError(null);
    const options = form.options.map((o) => o.trim());
    while (options.length && !options.at(-1)) options.pop();
    const body = {
      subject: form.subject,
      chapter: form.chapter ? Number(form.chapter) : undefined,
      topic: form.topic,
      medium: form.medium,
      marks: form.marks ? Number(form.marks) : undefined,
      q: form.q,
      image: form.image,
      options: form.choice ? options : null,
      correct: form.choice && form.correct !== '' ? Number(form.correct) : null,
      a: toBlocks(form.parts),
      years: form.years,
      important: form.important,
      status,
    };
    try {
      if (id) await api.patch(`/admin/questions/${id}`, body);
      else await api.post('/admin/questions', body);
      toast(status === 'published' ? 'Question published' : 'Draft saved');
      if (another) {
        // Keep the place, so the next question is quicker to add
        const { subject: s, chapter: c, topic, medium, marks } = form;
        onNext({ subject: s, chapter: c, topic, medium, marks });
        window.scrollTo(0, 0);
      } else if (window.history.state?.idx > 0) navigate(-1);
      else navigate(titles[kind] ? `/questions/${kind}` : '/questions');
    } catch (err) {
      setError(err);
      setBusy('');
      window.scrollTo(0, 0);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(form.status); }} noValidate>
      <PageHead title={id ? 'Edit question' : titles[kind] ?? 'Add question'} />
      {error && (
        <p className="alert" role="alert">
          {error.message} {error.existingId && <Link to={`/questions/${error.existingId}`}>Open that question</Link>}
        </p>
      )}
      <div className="card grid-3">
        <Field label="Subject" name="subject" empty="Choose" value={form.subject} onChange={(e) => put({ subject: e.target.value, chapter: '', topic: '' })} error={errors.subject} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
        <Field label="Chapter" name="chapter" empty="Choose" disabled={!subject} value={form.chapter} onChange={(e) => put({ chapter: e.target.value, topic: '' })} error={errors.chapter} options={(subject?.chapters ?? []).map((c) => ({ value: c.no, label: `${c.no}. ${c.name}` }))} />
        <Field label="Topic" name="topic" empty="Choose" disabled={!chapter} value={form.topic} onChange={set} error={errors.topic} options={(chapter?.topics ?? []).map((t) => ({ value: t, label: t }))} hint={subject && <Link to={`/subjects/${subject.id}`}>Add a chapter or topic</Link>} />
        <Field label="Medium" name="medium" value={form.medium} onChange={set} error={errors.medium} options={mediums} />
        <Field label="Marks" name="marks" type="number" min="1" max="10" value={form.marks} onChange={set} error={errors.marks} />
      </div>

      <div className="card">
        <Field label="Question" name="q" rows={3} value={form.q} onChange={set} error={errors.q} />
        <div className="line">
          <ImageInput value={form.image} onChange={(image) => put({ image })} label="Add image to question" />
          {form.image && <Button tone="plain" onClick={() => put({ image: null })}>Remove image</Button>}
        </div>
        <label className="check"><input type="checkbox" checked={form.choice} onChange={(e) => put({ choice: e.target.checked })} /> Multiple choice question</label>
        {form.choice && (
          <fieldset className="options">
            <legend>Options. Choose the correct one.</legend>
            {form.options.map((o, i) => (
              <div className="option" key={'ABCD'[i]}>
                <label className="check"><input type="radio" name="correct" value={i} checked={form.correct === String(i)} onChange={set} />{'ABCD'[i]}</label>
                <input aria-label={`Option ${'ABCD'[i]}`} value={o} onChange={(e) => put({ options: form.options.map((x, j) => (j === i ? e.target.value : x)) })} />
              </div>
            ))}
            {Object.keys(errors).filter((k) => /^(options|correct)/.test(k)).slice(0, 1).map((k) => <small className="error" key={k}>{errors[k]}</small>)}
          </fieldset>
        )}
      </div>

      <div className="card">
        <h2>{form.choice ? 'Explanation (optional)' : 'Answer'}</h2>
        <AnswerEditor parts={form.parts} onChange={(parts) => put({ parts })} error={errors[Object.keys(errors).find((k) => k === 'a' || k.startsWith('a.'))]} />
      </div>

      <div className="card">
        <YearsInput value={form.years} onChange={(years) => put({ years })} error={errors[Object.keys(errors).find((k) => k.startsWith('years'))]} />
        {kind !== 'important' && <label className="check"><input type="checkbox" checked={form.important} onChange={(e) => put({ important: e.target.checked })} /> Important question</label>}
      </div>

      <div className="save-bar">
        <Button tone="plain" onClick={() => navigate(titles[kind] ? `/questions/${kind}` : '/questions')}>Cancel</Button>
        {!id && <Button tone="plain" busy={busy === 'another'} disabled={!!busy} onClick={() => save('published', true)}>Publish and add another</Button>}
        <Button tone="plain" busy={busy === 'draft'} disabled={!!busy} onClick={() => save('draft')}>Save as draft</Button>
        <Button busy={busy === 'published'} disabled={!!busy} onClick={() => save('published')}>{start.status === 'published' ? 'Save' : 'Publish'}</Button>
      </div>
    </form>
  );
}
