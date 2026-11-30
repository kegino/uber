import React from 'react';
import { Clock, Search, Lightbulb, ArrowUpRight, Trash2 } from 'lucide-react';
import { COUNTRIES, PERIODS } from '../constants';
import { formatTimeAgo, HistoryEntry, HISTORY_TTL_MS } from '../lib/history';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onClear: () => void;
}

const countryLabel = (code: string): string => {
  const found = COUNTRIES.find((c) => c.code === code);
  return found ? `${found.flag} ${found.name}` : code;
};

const periodLabel = (value?: string): string | null => {
  if (!value) return null;
  return PERIODS.find((p) => p.value === value)?.label ?? value;
};

const ttlHours = Math.round(HISTORY_TTL_MS / (60 * 60 * 1000));

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  onSelect,
  onClear,
}) => {
  return (
    <div className="space-y-3 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <Clock size={15} className="text-emerald-600" />
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            Histórico
          </h3>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-[11px] text-slate-600 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Trash2 size={12} />
          Limpar
        </button>
      </div>

      {/* List */}
      <div className="space-y-1.5">
        {entries.length === 0 && (
          <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40">
            <Clock size={22} className="mx-auto mb-2 text-slate-600 dark:text-slate-300" />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Nada salvo ainda. Faça uma busca ou gere sugestões para começar.
            </p>
          </div>
        )}
        {entries.map((entry) => {
          const isSuggest = entry.type === 'suggest';
          const period = periodLabel(entry.period);
          const growth = entry.search?.metric.growth;
          const score = entry.search?.metric.score;
          const frequentCount = entry.suggest?.frequent.length ?? 0;
          const risingCount = entry.suggest?.rising.length ?? 0;

          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelect(entry)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all duration-150 bg-white/70 dark:bg-slate-900/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer group shadow-2xs"
            >
              {/* Left: icon, type badge, term, meta */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isSuggest
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                  }`}
                >
                  {isSuggest ? <Lightbulb size={13} /> : <Search size={13} />}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-wide px-1 py-0.5 rounded shrink-0 ${
                        isSuggest
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {isSuggest ? 'Sugestão' : 'Pesquisa'}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {entry.term}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                    <span className="truncate">{countryLabel(entry.country)}</span>
                    {period && (
                      <>
                        <span>•</span>
                        <span className="truncate">{period}</span>
                      </>
                    )}
                    <span>•</span>
                    <span className="shrink-0">{formatTimeAgo(entry.timestamp)}</span>
                  </div>
                </div>
              </div>

              {/* Right: metrics or counts */}
              <div className="flex items-center gap-2 shrink-0 pl-2">
                {isSuggest ? (
                  <div className="text-right">
                    <span className="text-[10px] block text-slate-600 dark:text-slate-300 font-medium">
                      {frequentCount} frequentes · {risingCount} em alta
                    </span>
                  </div>
                ) : (
                  <div className="text-right">
                    {growth !== undefined && (
                      <span
                        className={`inline-flex items-center text-xs font-bold ${
                          growth >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-500 dark:text-rose-400'
                        }`}
                      >
                        {growth >= 0 ? `+${growth}%` : `${growth}%`}
                      </span>
                    )}
                    {score !== undefined && (
                      <span className="text-[10px] block text-slate-600 dark:text-slate-300 font-medium">
                        Score {score}
                      </span>
                    )}
                  </div>
                )}
                <ArrowUpRight
                  size={14}
                  className="text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Info notice */}
      <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-600 dark:text-slate-300">
        Os resultados ficam salvos por {ttlHours} horas no seu navegador — clique
        para abrir sem buscar de novo.
      </div>
    </div>
  );
};
