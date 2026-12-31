import { useState } from 'react';
import { Empty, Loader, PageHead, Pager, SearchBox } from '../components/UI.jsx';
import { query } from '../lib/api.js';
import { dateText, mediumLabel } from '../lib/labels.js';
import { useLoad } from '../lib/useLoad.js';

export default function Students() {
  const [filter, setFilter] = useState({ q: '', page: 1 });
  const state = useLoad(`/admin/students${query({ ...filter, limit: 50 })}`);
  return (
    <>
      <PageHead title="Students" text="Students who made an account" />
      <div className="filters"><SearchBox label="Search name, number or email" value={filter.q} onSearch={(q) => setFilter({ q, page: 1 })} /></div>
      <Loader state={state}>
        {({ items, ...pages }) => (items.length ? (
          <>
            <div className="card table">
              <table>
                <thead><tr><th>Name</th><th>Mobile or email</th><th>Medium</th><th>Joined</th></tr></thead>
                <tbody>
                  {items.map((s) => (
                    <tr key={s.id}>
                      <td className="wide"><strong>{s.name}</strong></td>
                      <td data-label="Contact">{s.contact}</td>
                      <td data-label="Medium">{mediumLabel(s.medium)}</td>
                      <td data-label="Joined">{dateText(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager {...pages} onPage={(page) => setFilter({ ...filter, page })} />
          </>
        ) : <Empty title="No students found" text={filter.q ? 'Try another word.' : 'Students show here after they sign up in the app.'} />)}
      </Loader>
    </>
  );
}
