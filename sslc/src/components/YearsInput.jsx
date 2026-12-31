import { useState } from 'react';
import { Button } from './UI.jsx';

const thisYear = new Date().getFullYear();
const recent = Array.from({ length: 8 }, (_, i) => thisYear - i);

// Tap a year to add or remove it. The app counts "Asked 3 times" from this list.
export default function YearsInput({ value, onChange, error }) {
  const [other, setOther] = useState('');
  const toggle = (y) => onChange(value.includes(y) ? value.filter((x) => x !== y) : [...value, y]);
  const shown = [...new Set([...recent, ...value])].sort((a, b) => b - a);
  const year = Number(other);
  const ok = Number.isInteger(year) && year >= 2000 && year <= thisYear + 1;
  const add = () => {
    if (ok && !value.includes(year)) onChange([...value, year]);
    if (ok) setOther('');
  };
  return (
    <fieldset className="years">
      <legend>Years asked</legend>
      <div className="chips">
        {shown.map((y) => (
          <button type="button" key={y} aria-pressed={value.includes(y)} className="chip" onClick={() => toggle(y)}>{y}</button>
        ))}
        <input
          aria-label="Other year"
          inputMode="numeric"
          placeholder="Other year"
          value={other}
          onChange={(e) => setOther(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
        />
        <Button tone="soft" disabled={!ok} onClick={add}>Add</Button>
      </div>
      <small className={error ? 'error' : ''}>
        {error || (value.length ? `Asked ${value.length} ${value.length === 1 ? 'time' : 'times'}` : 'Tap each year this question was asked')}
      </small>
    </fieldset>
  );
}
