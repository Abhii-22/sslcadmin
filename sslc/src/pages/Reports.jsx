import { useState } from 'react';
import { Link } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Badge, Button, Empty, Loader, PageHead, Pager } from '../components/UI.jsx';
import { api, query } from '../lib/api.js';
import { dateText } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

const tabs = { open: 'Open', fixed: 'Fixed', ignored: 'Ignored' };

export default function Reports() {
  const toast = useToast();
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const state = useLoad(`/admin/reports${query({ status, page, limit: 25 })}`);

  const change = async (report, next) => {
    try {
      await api.patch(`/admin/reports/${report.id}`, { status: next });
      toast(next === 'open' ? 'Opened again' : `Marked as ${next}`);
      if (state.data.items.length === 1 && page > 1) setPage(page - 1);
      else state.reload();
    } catch (e) {
      toast(e.message, 'bad');
    }
  };

  return (
    <>
      <PageHead title="Reports" text="Mistakes reported by students" />
      <div className="tabs">
        {Object.entries(tabs).map(([value, label]) => (
          <button type="button" key={value} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label}</button>
        ))}
      </div>
      <Loader state={state}>
        {({ items, ...pages }) => (items.length ? (
          <>
            {items.map((r) => (
              <div className="card report" key={r.id}>
                <div>
                  <Badge tone="orange">{r.reason}</Badge>
                  <h2>{r.question ? <Link to={`/questions/${r.question.id ?? r.question._id}`}>{r.question.q}</Link> : 'This question was deleted'}</h2>
                  {r.note && <p>{r.note}</p>}
                  <small>{`${dateText(r.createdAt)}, ${r.user ? `${r.user.name} (${r.user.contact})` : 'without login'}`}</small>
                </div>
                <span className="row-actions">
                  {r.status === 'open' ? (
                    <>
                      <Button tone="soft" onClick={() => change(r, 'fixed')}>Mark as fixed</Button>
                      <Button tone="plain" onClick={() => change(r, 'ignored')}>Ignore</Button>
                    </>
                  ) : <Button tone="plain" onClick={() => change(r, 'open')}>Open again</Button>}
                </span>
              </div>
            ))}
            <Pager {...pages} onPage={setPage} />
          </>
        ) : <Empty title={`No ${tabs[status].toLowerCase()} reports`} />)}
      </Loader>
    </>
  );
}
