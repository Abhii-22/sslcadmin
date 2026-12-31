import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Badge, Button, Confirm, Empty, Field, IconButton, Loader, Modal, PageHead, Pager } from '../components/UI.jsx';
import { api, fileUrl, query } from '../lib/api.js';
import { mediumLabel, mediums, paperTypeLabel, paperTypes, statuses } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

// Previous year and preparatory papers have separate pages and forms
const pages = {
  previous: { title: 'Previous year papers', text: 'Question papers of past SSLC exams, with answers', add: 'Add previous year paper', edit: 'Edit previous year paper', exam: 'Exam 1' },
  preparatory: { title: 'Preparatory papers', text: 'Preparatory exam papers, with answers', add: 'Add preparatory paper', edit: 'Edit preparatory paper', exam: 'Preparatory 1' },
};

// Without "type" it shows both kinds. The Dashboard opens it like this.
export default function Papers({ type }) {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(params);
  const subjects = useLoad('/subjects');
  const state = useLoad(`/admin/papers${query({ sort: 'new', ...f, ...(type && { type }), limit: 25 })}`);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const list = subjects.data?.items ?? [];
  const options = list.map((s) => ({ value: s.id, label: s.name }));
  const name = (id) => list.find((s) => s.id === id)?.name ?? id;

  const set = (values) => setParams((old) => {
    const next = { ...Object.fromEntries(old), page: '', ...values };
    return Object.entries(next).filter(([, v]) => v !== '');
  }, { replace: true });
  const pick = (key) => ({ value: f[key] ?? '', onChange: (e) => set({ [key]: e.target.value }) });

  const publish = async (p) => {
    const status = p.status === 'published' ? 'draft' : 'published';
    try {
      await api.patch(`/admin/papers/${p.id}`, { status });
      toast(status === 'published' ? 'Published' : 'Hidden from students');
      state.reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  };

  return (
    <>
      <PageHead title={type ? pages[type].title : 'All papers'} text={type ? pages[type].text : 'Previous year and preparatory papers'}>
        {(type ? [type] : Object.keys(pages)).map((t) => (
          <Button key={t} icon="plus" disabled={!list.length} onClick={() => setEditing({ type: t })}>{pages[t].add}</Button>
        ))}
      </PageHead>
      <div className="filters">
        {!type && <Field label="Type" empty="All" {...pick('type')} options={paperTypes} />}
        <Field label="Subject" empty="All" {...pick('subject')} options={options} />
        <Field label="Medium" empty="All" {...pick('medium')} options={mediums} />
        <Field label="Status" empty="All" {...pick('status')} options={statuses} />
      </div>
      <Loader state={state}>
        {({ items, ...paging }) => (items.length ? (
          <>
            <div className="card table">
              <table>
                <thead><tr><th>Paper</th>{!type && <th>Type</th>}<th>Medium</th><th>Files</th><th>Status</th><th><span className="hidden">Actions</span></th></tr></thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td className="wide"><strong>{`${name(p.subject)}, ${p.year}`}</strong><small>{p.exam}</small></td>
                      {!type && <td data-label="Type">{paperTypeLabel(p.type)}</td>}
                      <td data-label="Medium">{mediumLabel(p.medium)}</td>
                      <td data-label="Files">
                        <span className="files">
                          {p.questionPdf ? <a href={fileUrl(p.questionPdf)} target="_blank" rel="noreferrer">Questions</a> : <span>No question PDF</span>}
                          {p.answerPdf ? <a href={fileUrl(p.answerPdf)} target="_blank" rel="noreferrer">Answers</a> : <span>No answer PDF</span>}
                        </span>
                      </td>
                      <td data-label="Status"><Badge tone={p.status === 'published' ? 'green' : 'grey'}>{p.status === 'published' ? 'Published' : 'Draft'}</Badge></td>
                      <td>
                        <span className="row-actions">
                          <Button tone="soft" onClick={() => publish(p)}>{p.status === 'published' ? 'Unpublish' : 'Publish'}</Button>
                          <IconButton icon="edit" label="Edit paper" onClick={() => setEditing(p)} />
                          <IconButton icon="trash" label="Delete paper" danger onClick={() => setRemoving(p)} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager {...paging} onPage={(page) => set({ page: String(page) })} />
          </>
        ) : <Empty title="No papers found" text={list.length ? 'Add a paper, or change the filters.' : 'Add a subject first, then add its papers.'} />)}
      </Loader>
      {editing && (
        <PaperForm
          paper={editing}
          subjects={options}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast('Paper saved'); state.reload(); }}
        />
      )}
      {removing && (
        <Confirm
          title="Delete this paper?"
          text={`${name(removing.subject)}, ${removing.exam}, ${removing.year} and its PDF files will be deleted. You cannot undo this.`}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.remove(`/admin/papers/${removing.id}`);
            toast('Paper deleted');
            state.reload();
          }}
        />
      )}
    </>
  );
}

function PaperForm({ paper, subjects, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    type: paper.type,
    subject: paper.subject ?? '',
    medium: paper.medium ?? 'kn',
    year: String(paper.year ?? new Date().getFullYear()),
    exam: paper.exam ?? pages[paper.type].exam,
    status: paper.status ?? 'draft',
  }));
  const [files, setFiles] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const errors = error?.errors ?? {};
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const setFile = (e) => setFiles({ ...files, [e.target.name]: e.target.files[0] });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData();
    for (const [k, v] of Object.entries(form)) data.append(k, v);
    for (const [k, v] of Object.entries(files)) if (v) data.append(k, v);
    try {
      await api.upload(paper.id ? `/admin/papers/${paper.id}` : '/admin/papers', data, paper.id ? 'PATCH' : 'POST');
      onSaved();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Modal title={paper.id ? pages[paper.type].edit : pages[paper.type].add} onClose={onClose}>
      <form onSubmit={save} noValidate>
        {error && <p className="alert" role="alert">{error.message}</p>}
        <div className="grid-2">
          <Field label="Subject" name="subject" empty="Choose" value={form.subject} onChange={set} error={errors.subject} options={subjects} />
          <Field label="Exam name" name="exam" value={form.exam} onChange={set} error={errors.exam} />
          <Field label="Year" name="year" type="number" value={form.year} onChange={set} error={errors.year} />
          <Field label="Medium" name="medium" value={form.medium} onChange={set} options={mediums} />
          <Field label="Status" name="status" value={form.status} onChange={set} options={statuses} />
          <Field label="Question paper PDF" name="questionPdf" type="file" accept="application/pdf" onChange={setFile} error={errors.questionPdf} hint={paper.questionPdf ? 'Already uploaded. Choose a file only to replace it.' : 'Up to 25 MB'} />
          <Field label="Answer PDF" name="answerPdf" type="file" accept="application/pdf" onChange={setFile} hint={paper.answerPdf ? 'Already uploaded. Choose a file only to replace it.' : 'Up to 25 MB'} />
        </div>
        <div className="form-end">
          <Button tone="plain" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>Save paper</Button>
        </div>
      </form>
    </Modal>
  );
}
