import React, { useState } from 'react';

interface SkillTagBoxInputProps {
  id: string;
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  onSaveSuggestion?: (addedSkills: string[]) => void;
  onDeleteSuggestion?: (skill: string) => void;
  placeholder?: string;
  tone?: 'needed' | 'learned';
}

function mergeSkills(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map((s) => s.toLowerCase()));
  const next = [...existing];
  incoming.forEach((raw) => {
    const clean = raw.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      next.push(clean);
    }
  });
  return next;
}

export function SkillTagBoxInput({
  id,
  label,
  value,
  onChange,
  suggestions = [],
  onSaveSuggestion,
  onDeleteSuggestion,
  placeholder = 'Type a skill and press Enter or comma...',
  tone = 'needed',
}: SkillTagBoxInputProps) {
  const [draft, setDraft] = useState('');

  const commitDraft = (rawText: string) => {
    const parts = rawText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      onChange(mergeSkills(value, parts));
      onSaveSuggestion?.(parts);
    }
    setDraft('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    if (nextVal.includes(',')) {
      const segments = nextVal.split(',');
      const trailing = segments.pop() ?? '';
      const completed = segments.map((s) => s.trim()).filter(Boolean);
      if (completed.length > 0) {
        onChange(mergeSkills(value, completed));
        onSaveSuggestion?.(completed);
      }
      setDraft(trailing);
      return;
    }
    setDraft(nextVal);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (draft.trim()) {
        commitDraft(draft);
      }
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const handleRemove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const toggleSuggestion = (skill: string) => {
    const exists = value.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) {
      onChange(value.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    } else {
      onChange([...value, skill]);
    }
  };

  const chipClass =
    tone === 'learned'
      ? 'bg-tertiary text-on-tertiary border-tertiary'
      : 'bg-primary text-on-primary border-primary';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-label text-label-sm text-on-surface">
          {label}
        </label>
        <span className="font-label text-[11px] text-on-surface-variant tabular-nums">
          {value.length} added
        </span>
      </div>

      {value.length > 0 && (
        <div
          className="flex flex-wrap gap-1.5 p-2 rounded border border-outline-variant bg-surface-card"
          aria-label={`${label} selected boxes`}
        >
          {value.map((skill, idx) => (
            <span
              key={`${id}-tag-${skill}`}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded border font-label text-label-sm ${chipClass}`}
            >
              <span>{skill}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${skill}`}
                className="inline-flex items-center justify-center rounded-full opacity-80 hover:opacity-100 focus:outline-none"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  close
                </span>
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (draft.trim()) {
              commitDraft(draft);
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded border border-outline-variant bg-surface-card text-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
        />
        <button
          type="button"
          onClick={() => commitDraft(draft)}
          disabled={!draft.trim()}
          className="px-3 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:bg-tertiary-container hover:border-secondary disabled:opacity-45 font-label text-label-sm whitespace-nowrap transition-colors"
        >
          + Add
        </button>
      </div>

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="font-label text-[11px] text-on-surface-variant">
            Saved {label}:
          </span>
          {suggestions.map((s) => {
            const active = value.some((item) => item.toLowerCase() === s.toLowerCase());
            return (
              <span
                key={`${id}-sug-${s}`}
                className={`inline-flex items-center rounded border font-label text-[11px] overflow-hidden transition-colors ${
                  active
                    ? 'bg-secondary text-on-secondary border-secondary'
                    : 'bg-surface-card border-outline-variant text-on-surface'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleSuggestion(s)}
                  className={`px-2 py-0.5 transition-colors ${
                    active ? 'hover:bg-secondary/90' : 'hover:bg-tertiary-container'
                  }`}
                >
                  {active ? `✓ ${s}` : `+ ${s}`}
                </button>
                {onDeleteSuggestion && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSuggestion(s);
                      if (active) {
                        onChange(value.filter((item) => item.toLowerCase() !== s.toLowerCase()));
                      }
                    }}
                    aria-label={`Delete ${s} from saved ${label}`}
                    title={`Delete "${s}"`}
                    className={`inline-flex items-center justify-center px-1.5 py-0.5 border-l transition-colors ${
                      active
                        ? 'border-on-secondary/25 hover:bg-error hover:text-on-error'
                        : 'border-outline-variant text-on-surface-variant hover:bg-error/15 hover:text-error'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </span>
            );
          })}
        </div>
      ) : (
        <span className="font-label text-[11px] text-on-surface-variant">
          Skills you type above are saved here for {label}.
        </span>
      )}
    </div>
  );
}
