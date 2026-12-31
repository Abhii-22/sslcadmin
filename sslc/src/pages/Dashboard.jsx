import { Link } from 'react-router';
import Icon from '../components/Icon.jsx';
import { Loader, PageHead } from '../components/UI.jsx';
import { useLoad } from '../lib/useLoad.js';

export default function Dashboard() {
  const state = useLoad('/admin/dashboard');
  const subjects = useLoad('/subjects');
  const noSubjects = subjects.data?.items.length === 0;
  return (
    <>
      <PageHead title="Dashboard" />
      {noSubjects && (
        <div className="card start">
          <h2>Start here</h2>
          <ol>
            <li><Link to="/subjects/new">Add a subject</Link> with its chapters and topics.</li>
            <li>Add <Link to="/questions/repeated">repeated questions</Link> and <Link to="/questions/important">important questions</Link>, or upload many <Link to="/bulk">from Excel</Link>.</li>
            <li>Upload <Link to="/papers/previous">previous year papers</Link> and <Link to="/papers/preparatory">preparatory papers</Link>, then add the <Link to="/messages">exam dates</Link>.</li>
          </ol>
        </div>
      )}
      <Loader state={state}>
        {(d) => {
          const cards = [
            ['/questions?status=published', 'question', d.questions, 'Published questions', 'orange'],
            ['/papers?status=published', 'paper', d.papers, 'Published papers', 'blue'],
            ['/students', 'users', d.students, 'Students', 'orange'],
            ['/questions?status=draft', 'edit', d.draftQuestions, 'Draft questions', 'blue'],
            ['/papers?status=draft', 'edit', d.draftPapers, 'Draft papers', 'orange'],
            ['/reports', 'flag', d.openReports, 'Open reports', 'blue'],
          ];
          return (
            <div className="stats">
              {cards.map(([to, icon, number, label, tone]) => (
                <Link className="card stat" to={to} key={label}>
                  <span className={`round ${tone}`}><Icon name={icon} size={24} /></span>
                  <span><strong>{number}</strong>{label}</span>
                </Link>
              ))}
            </div>
          );
        }}
      </Loader>
    </>
  );
}
