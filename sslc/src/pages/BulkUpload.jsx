import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useToast } from '../components/Toast.jsx';
import { Button, PageHead } from '../components/UI.jsx';
import { api } from '../lib/api.js';

export default function BulkUpload() {
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const download = async () => {
    setBusy('template');
    try {
      const url = URL.createObjectURL(await api.file('/admin/questions/template'));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'sslc-questions-template.xlsx' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      toast(e.message, 'bad');
    }
    setBusy('');
  };

  const upload = async (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    setBusy('upload');
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      setResult({ name: file.name, ...(await api.upload('/admin/questions/bulk', form)) });
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  };

  return (
    <>
      <PageHead title="Bulk upload" text="Add up to 2,000 questions at a time from Excel" />
      <div className="card step">
        <h2>1. Download the Excel template</h2>
        <p>It has the correct columns, a help sheet, and the list of your subjects and topics.</p>
        <Button tone="soft" icon="download" busy={busy === 'template'} onClick={download}>Download template</Button>
      </div>
      <div className="card step">
        <h2>2. Fill it in and upload</h2>
        <p>Questions are saved as drafts unless you write &quot;published&quot; in the Status column. If a question is already in the app, only its new years are added.</p>
        <input ref={input} type="file" accept=".xlsx" hidden onChange={upload} />
        <Button icon="upload" busy={busy === 'upload'} onClick={() => input.current.click()}>Upload Excel file</Button>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      {result && (
        <div className="card step" role="status">
          <h2>{`Result of ${result.name}`}</h2>
          <ul className="result">
            <li><strong>{result.added}</strong> added</li>
            <li><strong>{result.merged}</strong> already there, new years added</li>
            <li><strong>{result.same}</strong> already there, no change</li>
            <li className={result.failed.length ? 'error' : ''}><strong>{result.failed.length}</strong> not added</li>
          </ul>
          {result.failed.length > 0 && (
            <>
              <p>Correct these rows in Excel and upload the file again. Questions that are already added will not be added twice.</p>
              <table className="failed">
                <thead><tr><th>Excel row</th><th>Problem</th></tr></thead>
                <tbody>{result.failed.map((f) => <tr key={f.row}><td>{f.row}</td><td>{f.message}</td></tr>)}</tbody>
              </table>
            </>
          )}
          <Link to="/questions">See questions</Link>
        </div>
      )}
    </>
  );
}
