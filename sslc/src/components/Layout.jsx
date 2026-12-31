import { NavLink, Outlet } from 'react-router';
import { session } from '../lib/api.js';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

// Each section of the student app has its own page here
const groups = [
  ['', [
    ['/', 'home', 'Dashboard'],
    ['/subjects', 'book', 'Subjects'],
  ]],
  ['Questions', [
    ['/questions/repeated', 'repeat', 'Most repeated'],
    ['/questions/important', 'star', 'Important'],
    ['/questions', 'question', 'All questions'],
    ['/bulk', 'upload', 'Bulk upload'],
  ]],
  ['Papers', [
    ['/papers/previous', 'paper', 'Previous year'],
    ['/papers/preparatory', 'edit', 'Preparatory'],
  ]],
  ['Others', [
    ['/reports', 'flag', 'Reports'],
    ['/students', 'users', 'Students'],
    ['/messages', 'bell', 'Messages, exams'],
  ]],
];
const exact = ['/', '/questions'];

export default function Layout({ user }) {
  return (
    <div className="layout">
      <aside>
        <Logo />
        <nav aria-label="Main">
          {groups.map(([title, links]) => (
            <div className="group" key={title}>
              {title && <h2>{title}</h2>}
              {links.map(([to, icon, label]) => (
                <NavLink key={to} to={to} end={exact.includes(to)}>
                  <Icon name={icon} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="who">
          <span title={user.contact}>{user.name}</span>
          <button type="button" onClick={() => session.clear()}>
            <Icon name="logout" size={18} />
            Log out
          </button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}
