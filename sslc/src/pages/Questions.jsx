import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Badge, Button, Confirm, Empty, Field, IconButton, Loader, PageHead, Pager, SearchBox } from '../components/UI.jsx';
import { api, query } from '../lib/api.js';
import { mediumLabel, mediums, statuses } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

// "kind" makes a separate page for one section of the student app
const pages = {
  all: { title: 'All questions', text: 'Students see only published questions', add: 'Add question', to: '/questions/new', sort: 'new', fixed: {}, empty: 'Add a question, or upload many from Excel.' },
  repeated: { title: 'Most repeated questions', text: 'Questions asked in two or more years, highest count first', add: 'Add repeated question', to: '/questions/new?for=repeated', sort: 'asked', fixed: { repeated: 'true' }, empty: 'Add a question and choose the years it was asked.' },
  important: { title: 'Important questions', text: 'Shown by chapter and topic in the student app', add: 'Add important question', to: '/questions/new?for=important', sort: 'new', fixed: { important: 'true' }, empty: 'Add one here, or tap the star on any question.' },
};

export default function Questions({ kind = 'all' }) {
  const page = pages[kind];
  const navigate = useNavigate();
  const toast = useToast();
  // Filters are kept in the address, so Back brings them again
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(params);
  const subjects = useLoad('/subjects');
  const state = useLoad(`/admin/questions${query({ sort: page.sort, ...f, ...page.fixed, limit: 25 })}`);
  const [removing, setRemoving] = useState(null);

  const set = (values) => setParams((old) => {
    const next = { ...Object.fromEntries(old), page: '', ...values };
    return Object.entries(next).filter(([, v]) => v !== '');
  }, { replace: true });
  const pick = (name) => ({ value: f[name] ?? '', onChange: (e) => set({ [name]: e.target.value }) });

  const list = subjects.data?.items ?? [];
  const subject = list.find((s) => s.id === f.subject);

  const change = async (question, values, message) => {
    try {
      await api.patch(`/admin/questions/${question.id}`, values);
      toast(message);
      state.reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  };

  return (
    <>
      <PageHead title={page.title} text={page.text}>
        <Button tone="plain" icon="upload" onClick={() => navigate('/bulk')}>Bulk upload</Button>
        <Button icon="plus" onClick={() => navigate(page.to)}>{page.add}</Button>
      </PageHead>
      <div className="filters">
        <SearchBox label="Search questions" value={f.q ?? ''} onSearch={(q) => set({ q })} />
        <Field label="Subject" empty="All" value={f.subject ?? ''} onChange={(e) => set({ subject: e.target.value, chapter: '' })} options={list.map((s) => ({ value: s.id, label: s.name }))} />
        {subject && <Field label="Chapter" empty="All" {...pick('chapter')} options={subject.chapters.map((c) => ({ value: c.no, label: `${c.no}. ${c.name}` }))} />}
        <Field label="Medium" empty="All" {...pick('medium')} options={mediums} />
        <Field label="Status" empty="All" {...pick('status')} options={statuses} />
        {kind === 'all' && <Field label="Type" empty="All" value={f.repeated ? 'repeated' : f.important ? 'important' : ''} onChange={(e) => set({ repeated: e.target.value === 'repeated' ? 'true' : '', important: e.target.value === 'important' ? 'true' : '' })} options={[{ value: 'repeated', label: 'Repeated' }, { value: 'important', label: 'Important' }]} />}
        <Field label="Order" value={f.sort ?? page.sort} onChange={(e) => set({ sort: e.target.value })} options={[{ value: 'new', label: 'Newest added' }, { value: 'asked', label: 'Most asked' }, { value: 'chapter', label: 'Chapter' }]} />
      </div>
      <Loader state={state}>
        {({ items, ...paging }) => (items.length ? (
          <>
            <div className="card table">
              <table>
                <thead><tr><th>Question</th><th>Chapter and topic</th><th>Marks</th><th>Asked</th><th>Status</th><th><span className="hidden">Actions</span></th></tr></thead>
                <tbody>
                  {items.map((q) => (
                    <tr key={q.id}>
                      <td className="wide"><Link to={`/questions/${q.id}`}>{q.q}</Link><small>{mediumLabel(q.medium)}</small></td>
                      <td data-label="Topic">{`${list.find((s) => s.id === q.subject)?.name ?? q.subject}, ${q.chapter}`}<small>{q.topic}</small></td>
                      <td data-label="Marks">{q.marks}</td>
                      <td data-label="Asked"><span>{q.askedCount}</span><small>{q.years.join(', ')}</small></td>
                      <td data-label="Status"><Badge tone={q.status === 'published' ? 'green' : 'grey'}>{q.status === 'published' ? 'Published' : 'Draft'}</Badge></td>
                      <td>
                        <span className="row-actions">
                          <Button tone="soft" onClick={() => (q.status === 'published' ? change(q, { status: 'draft' }, 'Hidden from students') : change(q, { status: 'published' }, 'Published'))}>
                            {q.status === 'published' ? 'Unpublish' : 'Publish'}
                          </Button>
                          <IconButton icon="star" filled={q.important} aria-pressed={q.important} label={q.important ? 'Remove from important' : 'Mark as important'} onClick={() => change(q, { important: !q.important }, q.important ? 'Removed from important' : 'Marked as important')} />
                          <IconButton icon="trash" label="Delete question" danger onClick={() => setRemoving(q)} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager {...paging} onPage={(next) => { set({ page: String(next) }); window.scrollTo(0, 0); }} />
          </>
        ) : <Empty title="No questions found" text={params.size ? 'Change the filters or the search word.' : page.empty} />)}
      </Loader>
      {removing && (
        <Confirm
          title="Delete this question?"
          text={`"${removing.q.slice(0, 160)}" will also be removed from students' saved lists. You cannot undo this.`}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.remove(`/admin/questions/${removing.id}`);
            toast('Question deleted');
            state.reload();
          }}
        />
      )}
    </>
  );
}
