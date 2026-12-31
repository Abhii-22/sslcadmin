import { useRef, useState } from 'react';
import { api, fileUrl } from '../lib/api.js';
import { Button } from './UI.jsx';

// Uploads a picture and gives back its address
export default function ImageInput({ value, onChange, label = 'Choose image' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('image', file);
      onChange((await api.upload('/admin/images', form)).url);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="image-input">
      {value && <img src={fileUrl(value)} alt="Uploaded" />}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
      <Button tone="plain" icon="image" busy={busy} onClick={() => input.current.click()}>{value ? 'Change image' : label}</Button>
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );
}
