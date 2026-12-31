import { useRef } from 'react';
import Icon from './Icon.jsx';
import ImageInput from './ImageInput.jsx';
import { Button, IconButton } from './UI.jsx';

const kinds = { text: 'Text', formula: 'Formula', points: 'Points', image: 'Image' };

// The answer is a list of parts: { id, kind, value }
export default function AnswerEditor({ parts, onChange, error }) {
  const nextId = useRef(1);
  const change = (id, value) => onChange(parts.map((p) => (p.id === id ? { ...p, value } : p)));
  const move = (i, step) => {
    const list = [...parts];
    [list[i], list[i + step]] = [list[i + step], list[i]];
    onChange(list);
  };
  const add = (kind) => {
    onChange([...parts, { id: `new${nextId.current}`, kind, value: '' }]);
    nextId.current += 1;
  };
  return (
    <div className="answer">
      {parts.map((p, i) => (
        <div className="part" key={p.id}>
          <div className="part-head">
            <strong>{kinds[p.kind]}</strong>
            <span>
              <IconButton icon="up" label="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
              <IconButton icon="down" label="Move down" disabled={i === parts.length - 1} onClick={() => move(i, 1)} />
              <IconButton icon="trash" label={`Remove ${kinds[p.kind].toLowerCase()}`} danger onClick={() => onChange(parts.filter((x) => x.id !== p.id))} />
            </span>
          </div>
          {p.kind === 'image' && <ImageInput value={p.value} onChange={(url) => change(p.id, url)} />}
          {p.kind === 'formula' && <input aria-label="Formula" className="formula" placeholder="V = I × R" value={p.value} onChange={(e) => change(p.id, e.target.value)} />}
          {p.kind === 'text' && <textarea aria-label="Answer text" rows={4} placeholder="Type the answer" value={p.value} onChange={(e) => change(p.id, e.target.value)} />}
          {p.kind === 'points' && <textarea aria-label="Answer points" rows={5} placeholder={'One point on each line\nNext point'} value={p.value} onChange={(e) => change(p.id, e.target.value)} />}
        </div>
      ))}
      {error && <small className="error">{error}</small>}
      <div className="add-parts">
        {Object.entries(kinds).map(([kind, label]) => (
          <Button key={kind} tone="soft" onClick={() => add(kind)}><Icon name="plus" size={16} />{label}</Button>
        ))}
      </div>
    </div>
  );
}
