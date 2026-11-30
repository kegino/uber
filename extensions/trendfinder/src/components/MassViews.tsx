import React, { useEffect, useState } from 'react';
import {
  Loader2,
  Wand2,
  Layers,
  Download,
  RotateCcw,
  ChevronRight,
  X,
  Search,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { KeywordMetric } from '../types';
import { ExpandPoolProgress, MassFetchProgress } from '../lib/trends';

const WAIT_LABEL: Record<string, string> = {
  gap: 'Pausa de segurança',
  cooldown: 'Pausa entre lotes',
  quota: 'Cota do Google esgotada — aguardando',
};

const useCountdown = (endsAt?: number): number => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [endsAt]);

  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
};

const WaitBadge: React.FC<{ endsAt?: number; type?: string }> = ({ endsAt, type }) => {
  const seconds = useCountdown(endsAt);
  const label = WAIT_LABEL[type ?? 'gap'] ?? WAIT_LABEL.gap;

  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
      <Loader2 size={11} className="animate-spin shrink-0" />
      {label} ({seconds}s)
    </span>
  );
};

interface MassRunningProps {
  mode: 'discover' | 'analyze';
  expandProgress?: ExpandPoolProgress;
  fetchProgress?: MassFetchProgress;
  onCancel: () => void;
}

export const MassRunning: React.FC<MassRunningProps> = ({
  mode,
  expandProgress,
  fetchProgress,
  onCancel,
}) => {
  const isDiscover = mode === 'discover';
  const done = isDiscover ? (expandProgress?.found ?? 1) : (fetchProgress?.done ?? 0);
  const total = isDiscover ? (expandProgress?.target ?? 1) : (fetchProgress?.total ?? 0);
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const current = isDiscover
    ? expandProgress?.currentSeed
    : fetchProgress?.current;
  const wait = isDiscover ? expandProgress?.wait : fetchProgress?.wait;

  return (
    <div className="space-y-3 animate-in fade-in duration-200">
      <div className="p-3 rounded-xl border border-teal-500/20 bg-teal-500/5 dark:bg-teal-500/10 flex items-center gap-2.5">
        <Loader2 size={16} className="text-teal-600 dark:text-teal-400 animate-spin shrink-0" />
        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold text-slate-900 dark:text-white block">
            {isDiscover
              ? `Expandindo sugestões... ${done}/${total}`
              : `Analisando em massa... ${done}/${total}`}
          </span>
          <span className="text-[10px] text-slate-600 dark:text-slate-300 block truncate">
            {wait ? (
              <WaitBadge endsAt={wait.endsAt} type={wait.type} />
            ) : current ? (
              `Atual: ${current}`
            ) : isDiscover ? (
              'Buscando relacionadas + autocomplete do Google'
            ) : (
              'Preparando coleta de séries'
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          title="Cancelar"
        >
          <X size={14} />
        </button>
      </div>

      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1">
            <Wand2 size={11} className="text-teal-500" />
            {isDiscover ? 'Palavras na planilha' : 'Progresso da coleta'}
          </span>
          <span className="text-slate-900 dark:text-white">{percent}%</span>
        </div>
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-600 dark:text-slate-300">
          {isDiscover
            ? `Cada palavra vira semente da próxima rodada (sem repetir) · já expandidas: ${
                expandProgress?.expanded ?? 0
              }`
            : 'Ritmo humanizado: pausas variadas de 2,5–25s e descanso de 60–120s a cada 25–40 requests.'}
        </p>
      </div>
    </div>
  );
};

interface MassResultsProps {
  items: KeywordMetric[];
  seed: string;
  periodLabel: string;
  notice?: string | null;
  remaining?: number;
  showScore?: boolean;
  onSelect: (item: KeywordMetric) => void;
  onReset: () => void;
  onContinue?: () => void;
}

const escapeCsv = (value: string | number) => {
  const text = String(value);
  return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const MassResults: React.FC<MassResultsProps> = ({
  items,
  seed,
  periodLabel,
  notice,
  remaining = 0,
  showScore = true,
  onSelect,
  onReset,
  onContinue,
}) => {
  const [filter, setFilter] = useState('');
  const normalizedFilter = filter.trim().toLowerCase();
  const visible = normalizedFilter
    ? items.filter((item) => item.keyword.toLowerCase().includes(normalizedFilter))
    : items;

  const handleExport = () => {
    const header = [
      'posicao',
      'keyword',
      'interesse_relativo',
      'crescimento_pct',
      'tendencia',
      'consistencia',
      'score',
    ];
    const rows = visible.map((item, index) =>
      [
        index + 1,
        item.keyword,
        item.relativeInterest,
        item.growth,
        item.trend,
        item.consistency,
        item.score,
      ]
        .map(escapeCsv)
        .join(';'),
    );
    const csv = [header.join(';'), ...rows].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `trendfinder-massa-${seed.toLowerCase().replace(/\s+/g, '-')}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3.5 animate-in fade-in duration-200">
      <div className="rounded-xl border p-3.5 bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Layers size={15} className="text-teal-600 dark:text-teal-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Análise em massa
              </h2>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                &ldquo;{seed}&rdquo; · {items.length} keywords · {periodLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              title="Exportar CSV"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Download size={12} />
              CSV
            </button>
            <button
              type="button"
              onClick={onReset}
              title="Nova busca"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              Nova
            </button>
          </div>
        </div>

        <div className="mt-2.5 relative">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={`Filtrar entre ${items.length} keywords...`}
            className="w-full pl-7 pr-2 py-1.5 rounded-lg border text-[11px] font-medium bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
      </div>

      {notice && (
        <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-2">
          <AlertTriangle
            size={14}
            className="text-amber-500 dark:text-amber-400 shrink-0"
          />
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 flex-1">
            {notice}
          </span>
          {remaining > 0 && onContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-white bg-amber-600 hover:bg-amber-500 transition-colors cursor-pointer shrink-0"
            >
              <Play size={11} />
              Continuar ({remaining})
            </button>
          )}
        </div>
      )}

      <div className="rounded-xl border p-3.5 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
        {visible.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-300 text-center py-6">
            Nenhuma keyword corresponde a &ldquo;{filter.trim()}&rdquo;.
          </p>
        ) : (
          <div className="space-y-1.5">
            {visible.map((item, index) => {
              const rankFormatted = String(index + 1).padStart(2, '0');
              const isTop = index === 0;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="w-full group flex items-center justify-between p-2 rounded-lg border text-left transition-all duration-150 bg-slate-50/50 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 border-slate-200/60 dark:border-slate-800/70 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`text-[11px] font-mono font-bold w-5 text-center shrink-0 ${
                        isTop
                          ? 'text-amber-500 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {rankFormatted}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {item.keyword}
                        </span>
                        <span className="text-[9px] px-1 py-0.2 rounded font-bold uppercase tracking-wider bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 shrink-0">
                          {item.trend}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {showScore && (
                          <>
                            <div className="w-14 bg-slate-200 dark:bg-slate-700/60 h-1 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full"
                                style={{ width: `${item.score}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                              Score{' '}
                              <strong className="text-slate-700 dark:text-slate-300">
                                {item.score}
                              </strong>
                              <span className="mx-1 opacity-50">·</span>
                            </span>
                          </>
                        )}
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                          Interesse{' '}
                          <strong className="text-slate-700 dark:text-slate-300">
                            {item.relativeInterest}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        item.growth >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500 dark:text-rose-400'
                      }`}
                    >
                      {item.growth >= 0 ? `↑ +${item.growth}%` : `↓ ${item.growth}%`}
                    </span>
                    <ChevronRight
                      size={14}
                      className="text-slate-600 dark:text-slate-300 group-hover:translate-x-0.5 transition-transform"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
