import React from 'react';
import { Link2, Sparkles } from 'lucide-react';

interface QueryItem {
  text: string;
  growth?: string;
  isHot?: boolean;
}

interface RelatedQueriesProps {
  queries: QueryItem[];
  /** Em comparação, indica de qual palavra vêm as consultas listadas. */
  keywordLabel?: string;
  onSelectQuery?: (query: string) => void;
}

export const RelatedQueries: React.FC<RelatedQueriesProps> = ({
  queries,
  keywordLabel,
  onSelectQuery,
}) => {
  if (queries.length === 0) return null;

  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <Link2 size={15} className="text-sky-500 shrink-0" />
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
            Pesquisas relacionadas
          </h3>
          {keywordLabel && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 truncate max-w-[110px]">
              {keywordLabel}
            </span>
          )}
        </div>
        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium shrink-0">
          Sugestões em alta
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {queries.map((q) => (
          <button
            key={q.text}
            type="button"
            onClick={() => onSelectQuery?.(q.text)}
            className="group inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150 border bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {q.isHot && (
              <Sparkles size={11} className="text-amber-500 shrink-0" />
            )}
            <span className="group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {q.text}
            </span>
            {q.growth && (
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 ml-0.5">
                {q.growth}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
