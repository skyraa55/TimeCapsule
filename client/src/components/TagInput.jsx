import { useId, useState } from 'react';
import { X } from 'lucide-react';
import { normalizeTag } from '../utils/format';

export default function TagInput({ label = 'Tags', value, onChange, suggestions = [], error, max = 20 }) {
  const id = useId();
  const [draft, setDraft] = useState('');

  const add = (raw) => {
    const tag = normalizeTag(raw);
    if (tag && !value.includes(tag) && value.length < max) onChange([...value, tag]);
    setDraft('');
  };
  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(draft); }
    else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className={`flex flex-wrap items-center gap-1.5 rounded-xl border bg-surface px-2.5 py-2 focus-within:ring-2 ${error ? 'border-danger focus-within:ring-danger/20' : 'border-line focus-within:border-accent focus-within:ring-accent/25'}`}>
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-0.5 pl-2.5 pr-1 text-xs font-semibold text-accent-dark">
            #{tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove tag ${tag}`} className="rounded-full p-0.5 hover:bg-accent/20">
              <X aria-hidden size={12} />
            </button>
          </span>
        ))}
        <input
          id={id} list={`${id}-list`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} onBlur={() => draft && add(draft)}
          aria-invalid={error ? 'true' : undefined} aria-describedby={`${id}-hint`}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted/70"
          placeholder={value.length ? '' : 'Add a tag and press Enter'}
        />
        <datalist id={`${id}-list`}>{suggestions.filter((s) => !value.includes(s)).slice(0, 30).map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      {error ? <p id={`${id}-hint`} role="alert" className="mt-1.5 text-sm text-danger">{error}</p>
        : <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">Press Enter or comma to add. Up to {max} tags.</p>}
    </div>
  );
}
