import React from 'react';
import { ArrowUpRight, BarChart3, Flame, ShieldCheck, Zap } from 'lucide-react';
import { Tooltip } from './Tooltip';
import { TOOLTIPS } from '../constants';
import { KeywordMetric } from '../types';

interface SummaryCardsProps {
  data: KeywordMetric;
  onKeywordClick?: (keyword: KeywordMetric) => void;
  showScore?: boolean;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ data, onKeywordClick, showScore = true }) => {
  return (
    <div className="space-y-2.5">
      {/* Header bar of the searched keyword */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-slate-600 dark:text-slate-300">
            Palavra Analisada
          </span>
          <button
            onClick={() => onKeywordClick?.(data)}
            className="text-base font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1 group"
          >
            "{data.keyword}"
            <ArrowUpRight
              size={13}
              className="text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              data.trend === 'Queda'
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                : data.trend === 'Estável'
                  ? 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {data.trend === 'Queda'
              ? 'Em queda'
              : data.trend === 'Estável'
                ? 'Estável'
                : 'Em Alta'}
          </span>
        </div>
      </div>

      {/* Grid of 4 compact indicator cards */}
      <div className="grid grid-cols-2 gap-2">
        {/* Card 1: Interesse Relativo */}
        <div className="rounded-xl p-3 border transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700/80">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 mb-1">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <BarChart3 size={13} className="text-sky-500" />
              Interesse relativo
            </span>
            <Tooltip content={TOOLTIPS.relativeInterest} />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {data.relativeInterest}
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">/ 100</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-sky-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${data.relativeInterest}%` }}
            />
          </div>
        </div>

        {/* Card 2: Tendência */}
        <div className="rounded-xl p-3 border transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700/80">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 mb-1">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <Flame size={13} className="text-amber-500" />
              Tendência
            </span>
            <Tooltip content="Indica o momentum da curva de busca nos últimos meses." />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className={`font-bold text-sm ${
                data.trend === 'Queda'
                  ? 'text-rose-500'
                  : data.trend === 'Estável'
                    ? 'text-slate-600 dark:text-slate-300'
                    : 'text-emerald-600'
              }`}
            >
              {data.trend === 'Queda' ? '↓' : data.trend === 'Estável' ? '→' : '↑'}
            </span>
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {data.trend}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-2">
            <span
              className={`text-[10px] font-medium ${
                data.trend === 'Queda'
                  ? 'text-rose-600 dark:text-rose-400'
                  : data.trend === 'Estável'
                    ? 'text-slate-600 dark:text-slate-300'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {data.trend === 'Foguete'
                ? 'Forte aceleração'
                : data.trend === 'Alta'
                  ? 'Crescimento consistente'
                  : data.trend === 'Queda'
                    ? 'Perda de interesse'
                    : 'Sem variação relevante'}
            </span>
          </div>
        </div>

        {/* Card 3: Crescimento */}
        <div className="rounded-xl p-3 border transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700/80">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 mb-1">
            <span className="text-[11px] font-medium flex items-center gap-1">
              <Zap size={13} className="text-emerald-600" />
              Crescimento
            </span>
            <Tooltip content={TOOLTIPS.growth} />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className={`text-xl font-extrabold tracking-tight ${
                data.growth >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500 dark:text-rose-400'
              }`}
            >
              {data.growth >= 0 ? `+${data.growth}%` : `${data.growth}%`}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-600 dark:text-slate-300">
            <span>1ª metade vs. 2ª metade do período</span>
          </div>
        </div>

        {/* Card 4: Score */}
        {showScore && (
          <div className="rounded-xl p-3 border transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700/80">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 mb-1">
              <span className="text-[11px] font-medium flex items-center gap-1">
                <ShieldCheck size={13} className="text-purple-500" />
                Score
              </span>
              <Tooltip content={TOOLTIPS.score} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold text-purple-600 dark:text-purple-400 tracking-tight">
                {data.score}
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">/ 100</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-purple-500 to-indigo-400 rounded-full transition-all duration-500"
                style={{ width: `${data.score}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
