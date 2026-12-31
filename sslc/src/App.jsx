import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { onLogout, session } from './lib/api.js';
import BulkUpload from './pages/BulkUpload.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Messages from './pages/Messages.jsx';
import Papers from './pages/Papers.jsx';
import QuestionEdit from './pages/QuestionEdit.jsx';
import Questions from './pages/Questions.jsx';
import Reports from './pages/Reports.jsx';
import Students from './pages/Students.jsx';
import SubjectEdit from './pages/SubjectEdit.jsx';
import Subjects from './pages/Subjects.jsx';

export default function App() {
  const [user, setUser] = useState(session.user);

  // Runs when the admin logs out or the login has ended
  useEffect(() => onLogout(() => setUser(null)), []);

  if (!user) return <Login onLogin={setUser} />;

  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout user={user} />}>
          <Route index element={<Dashboard />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="subjects/new" element={<SubjectEdit key="new" />} />
          <Route path="subjects/:id" element={<SubjectEdit />} />
          <Route path="questions" element={<Questions key="all" />} />
          <Route path="questions/repeated" element={<Questions key="repeated" kind="repeated" />} />
          <Route path="questions/important" element={<Questions key="important" kind="important" />} />
          <Route path="questions/new" element={<QuestionEdit key="new" />} />
          <Route path="questions/:id" element={<QuestionEdit />} />
          <Route path="bulk" element={<BulkUpload />} />
          <Route path="papers" element={<Papers key="all" />} />
          <Route path="papers/previous" element={<Papers key="previous" type="previous" />} />
          <Route path="papers/preparatory" element={<Papers key="preparatory" type="preparatory" />} />
          <Route path="reports" element={<Reports />} />
          <Route path="students" element={<Students />} />
          <Route path="messages" element={<Messages />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
