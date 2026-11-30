import React from 'react';
import { ArrowUpRight, Scale, ShieldCheck, Zap } from 'lucide-react';
import { Tooltip } from './Tooltip';
import { TOOLTIPS, SERIES_COLORS } from '../constants';
import { KeywordMetric } from '../types';

interface ComparisonCardsProps {
  items: KeywordMetric[];
  onSelect?: (keyword: KeywordMetric) => void;
  showScore?: boolean;
}

const trendLabel = (trend: KeywordMetric['trend']): string =>
  trend === 'Queda'
    ? 'Em queda'
    : trend === 'Estável'
      ? 'Estável'
      : trend === 'Foguete'
        ? 'Foguete'
        : 'Em alta';

/**
 * Visão compacta da comparação entre palavras: uma linha por palavra, com a
 * mesma cor da linha correspondente no gráfico. Mostra interesse relativo
 * (normalização conjunta do Trends — o pico maior fica com a barra mais alta),
 * crescimento e score.
 */
export const ComparisonCards: React.FC<ComparisonCardsProps> = ({
  items,
  onSelect,
  showScore = true,
}) => {
  const maxInterest = Math.max(1, ...items.map((item) => item.relativeInterest));
  const bestScore = Math.max(...items.map((item) => item.score));

  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <Scale size={15} className="text-violet-500 shrink-0" />
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
            Comparação
          </h3>
          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
            {items.length} palavras
          </span>
        </div>
        <Tooltip content={TOOLTIPS.relativeInterest} />
      </div>

      <div className="space-y-2.5">
        {items.map((item, index) => {
          const color = SERIES_COLORS[index % SERIES_COLORS.length];
          const width = Math.round((item.relativeInterest / maxInterest) * 100);

          return (
            <div
              key={`${item.keyword}-${index}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelect?.(item)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect?.(item);
                }
              }}
              className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/40 hover:border-emerald-500/50 hover:bg-emerald-500/5 focus:outline-none focus:ring-1 focus:ring-emerald-500/60 transition-all duration-150 p-2.5 group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {item.keyword}
                  </span>
                </div>
                <ArrowUpRight
                  size={13}
                  className="text-slate-400 group-hover:text-emerald-500 shrink-0"
                />
              </div>

              {/* Barra de interesse relativo (escala conjunta da comparação) */}
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${width}%`, backgroundColor: color }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                    <Zap size={11} className="text-slate-500 dark:text-slate-400" />
                    Interesse {item.relativeInterest}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                      item.trend === 'Queda'
                        ? 'text-rose-600 dark:text-rose-400'
                        : item.trend === 'Estável'
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <ArrowUpRight size={11} />
                    {trendLabel(item.trend)} {item.growth > 0 ? '+' : ''}
                    {item.growth}%
                  </span>
                </div>

                {showScore && (
                  <Tooltip content={TOOLTIPS.score}>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                        item.score === bestScore
                          ? 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                          : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                      }`}
                    >
                      <ShieldCheck size={11} />
                      {item.score}
                    </span>
                  </Tooltip>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2.5 leading-snug">
        O interesse relativo usa o pico conjunto das palavras comparadas — a
        mesma escala do gráfico. Clique numa palavra para ver o detalhe.
      </p>
    </div>
  );
};
