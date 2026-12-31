import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Button, Confirm, Empty, IconButton, Loader, PageHead } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { useLoad } from '../lib/useLoad.js';

export default function Subjects() {
  const state = useLoad('/subjects');
  const navigate = useNavigate();
  const toast = useToast();
  const [removing, setRemoving] = useState(null);
  return (
    <>
      <PageHead title="Subjects" text="Subjects, chapters and topics shown in the student app">
        <Button icon="plus" onClick={() => navigate('/subjects/new')}>Add subject</Button>
      </PageHead>
      <Loader state={state}>
        {({ items }) => (items.length ? (
          <div className="subject-grid">
            {items.map((s) => {
              const topics = s.chapters.reduce((n, c) => n + c.topics.length, 0);
              return (
                <div className="card subject" key={s.id}>
                  <span className={`symbol ${s.tone}`}>{s.symbol}</span>
                  <div>
                    <h2><Link to={`/subjects/${s.id}`}>{s.name}</Link></h2>
                    <p>{s.native}</p>
                    <p>{`Chapters: ${s.chapters.length}, topics: ${topics}`}</p>
                  </div>
                  <span className="row-actions">
                    <IconButton icon="edit" label={`Edit ${s.name}`} onClick={() => navigate(`/subjects/${s.id}`)} />
                    <IconButton icon="trash" label={`Delete ${s.name}`} danger onClick={() => setRemoving(s)} />
                  </span>
                </div>
              );
            })}
          </div>
        ) : <Empty title="No subjects yet" text="Add a subject first. Questions and papers need one." />)}
      </Loader>
      {removing && (
        <Confirm
          title={`Delete ${removing.name}?`}
          text="Its chapters and topics will also be deleted. You cannot undo this."
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.remove(`/admin/subjects/${removing.id}`);
            toast('Subject deleted');
            state.reload();
          }}
        />
      )}
    </>
  );
}
