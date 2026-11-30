import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRIES } from '../constants';

interface CountrySelectProps {
  value: string;
  onChange: (code: string) => void;
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const TYPE_TIMEOUT_MS = 60_000;

export const CountrySelect: React.FC<CountrySelectProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const selected = COUNTRIES.find((c) => c.code === value) ?? COUNTRIES[0];

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) => normalize(c.name).startsWith(q) || normalize(c.code).startsWith(q),
    );
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery('');
    setHighlight(0);
    clearTimeout(timerRef.current);
  };

  const commit = (code: string) => {
    onChange(code);
    close();
  };

  const armTypeTimer = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setQuery(''), TYPE_TIMEOUT_MS);
  };

  useEffect(() => {
    if (!open) return;
    const onOutsideDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('mousedown', onOutsideDown);
    return () => document.removeEventListener('mousedown', onOutsideDown);
  }, [open]);

  useEffect(() => {
    if (open) popupRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setHighlight((h) => Math.min(h, Math.max(filtered.length - 1, 0)));
  }, [filtered]);

  useEffect(() => {
    const el = popupRef.current?.querySelector<HTMLElement>(`[data-idx="${highlight}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
      armTypeTimer();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
      armTypeTimer();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const item = filtered[highlight];
      if (item) commit(item.code);
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      setQuery((q) => q.slice(0, -1));
      armTypeTimer();
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      setQuery((q) => q + event.key);
      setHighlight(0);
      armTypeTimer();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        className="w-full text-left text-[11px] font-medium py-1.5 pl-2 pr-6 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer truncate"
      >
        {selected.flag} {selected.name}
      </button>
      <span className="absolute inset-y-0 right-0 flex items-center pr-2 text-slate-600 dark:text-slate-300 text-[10px] pointer-events-none">
        ▼
      </span>

      {open && (
        <div
          ref={popupRef}
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-lg focus:outline-none"
        >
          {query && (
            <div className="px-2.5 pt-1.5 pb-0.5 text-[10px] text-slate-600 dark:text-slate-300 font-medium border-b border-slate-100 dark:border-slate-800">
              Filtrando:{' '}
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {query}
              </span>{' '}
              — {filtered.length} resultado(s)
            </div>
          )}

          {filtered.length === 0 && (
            <div className="px-2.5 py-2 text-[11px] text-slate-600 dark:text-slate-300">
              Nenhum país encontrado
            </div>
          )}

          {filtered.map((c, idx) => (
            <button
              key={c.code}
              type="button"
              data-idx={idx}
              onClick={() => commit(c.code)}
              onMouseEnter={() => setHighlight(idx)}
              className={`w-full text-left px-2.5 py-1.5 text-[11px] font-medium cursor-pointer flex items-center justify-between gap-2 ${
                idx === highlight
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate">
                {c.flag} {c.name}
              </span>
              {c.code === value && <span className="text-emerald-600 shrink-0">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
