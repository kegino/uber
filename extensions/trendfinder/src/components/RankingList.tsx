import React from 'react';
import { ChevronRight, Flame } from 'lucide-react';
import { KeywordMetric } from '../types';

interface RankingListProps {
  items: KeywordMetric[];
  onSelectItem: (keyword: KeywordMetric) => void;
  title?: string;
  showScore?: boolean;
}

export const RankingList: React.FC<RankingListProps> = ({
  items,
  onSelectItem,
  title = 'Melhores oportunidades',
  showScore = true,
}) => {
  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <Flame size={15} className="text-amber-500 fill-amber-500/20 shrink-0" />
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
            {title}
          </h3>
        </div>
        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
          {showScore ? 'Ordenado por Score' : `${items.length} resultado${items.length === 1 ? '' : 's'}`}
        </span>
      </div>

      <div className="space-y-1.5">
        {items.map((item, index) => {
          const rankFormatted = String(index + 1).padStart(2, '0');
          const isTop = index === 0;

          return (
            <button
              key={item.id}
              onClick={() => onSelectItem(item)}
              className="w-full group flex items-center justify-between p-2 rounded-lg border text-left transition-all duration-150 bg-slate-50/50 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 border-slate-200/60 dark:border-slate-800/70 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
            >
              {/* Left: Rank & Keyword */}
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`text-[11px] font-mono font-bold w-5 text-center ${
                    isTop
                      ? 'text-amber-500 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {rankFormatted}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {item.keyword}
                    </span>
                    {isTop && (
                      <span className="text-[9px] px-1 py-0.2 rounded font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        Top 1
                      </span>
                    )}
                  </div>

                  {/* Micro score bar */}
                  {showScore && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className="w-14 bg-slate-200 dark:bg-slate-700/60 h-1 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                        Score <strong className="text-slate-700 dark:text-slate-300">{item.score}</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Growth & Chevron */}
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <div className="text-right">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      item.growth >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500 dark:text-rose-400'
                    }`}
                  >
                    {item.growth >= 0 ? `↑ +${item.growth}%` : `↓ ${item.growth}%`}
                  </span>
                </div>
                <ChevronRight
                  size={14}
                  className="text-slate-600 dark:text-slate-300 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform group-hover:translate-x-0.5"
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
