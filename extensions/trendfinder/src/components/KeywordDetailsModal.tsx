import React from 'react';
import {
  ArrowLeft,
  Share2,
  Bookmark,
  TrendingUp,
  BarChart2,
  Activity,
  Flame,
  CheckCircle2,
  Copy,
} from 'lucide-react';
import { KeywordMetric } from '../types';
import { TrendChart } from './TrendChart';

interface KeywordDetailsModalProps {
  keywordData: KeywordMetric;
  periodLabel?: string;
  onBack: () => void;
  onSelectRelated?: (query: string) => void;
  showChart?: boolean;
}

export const KeywordDetailsModal: React.FC<KeywordDetailsModalProps> = ({
  keywordData,
  periodLabel = 'Últimos 30 dias',
  onBack,
  onSelectRelated,
  showChart = true,
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3.5 pb-6 animate-in fade-in duration-200">
      {/* Top back navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Voltar para pesquisa</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            title="Copiar palavra-chave"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copied ? (
              <CheckCircle2 size={14} className="text-emerald-600" />
            ) : (
              <Copy size={14} />
            )}
          </button>
          <button
            type="button"
            title="Salvar oportunidade"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bookmark size={14} />
          </button>
          <button
            type="button"
            title="Compartilhar"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Share2 size={14} />
          </button>
        </div>
      </div>

      {/* Main Title & Hero Card */}
      <div className="rounded-xl border p-4 bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            {keywordData.category || 'Palavra em ascensão'}
          </span>
          <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
            Rank #{keywordData.rank}
          </span>
        </div>

        <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
          {keywordData.keyword}
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
          Visão analítica completa de tendência e demanda.
        </p>

        {/* Score de oportunidade */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Score de oportunidade
            </span>
            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
              {keywordData.score}
              <span className="text-xs font-normal text-slate-600 dark:text-slate-300"> / 100</span>
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full"
              style={{ width: `${keywordData.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4 Indicadores Principais */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-xl border bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-xs mb-1">
            <Flame size={13} className="text-amber-500" />
            <span>Tendência</span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1">
            <span
              className={
                keywordData.trend === 'Queda'
                  ? 'text-rose-500'
                  : keywordData.trend === 'Estável'
                    ? 'text-slate-600 dark:text-slate-300'
                    : 'text-emerald-600'
              }
            >
              {keywordData.trend === 'Queda' ? '↓' : keywordData.trend === 'Estável' ? '→' : '↑'}
            </span>
            <span>{keywordData.trend}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl border bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-xs mb-1">
            <TrendingUp size={13} className="text-emerald-600" />
            <span>Crescimento</span>
          </div>
          <div
            className={`text-sm font-bold ${
              keywordData.growth >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-500 dark:text-rose-400'
            }`}
          >
            {keywordData.growth >= 0 ? `+${keywordData.growth}%` : `${keywordData.growth}%`}
          </div>
        </div>

        <div className="p-3 rounded-xl border bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-xs mb-1">
            <BarChart2 size={13} className="text-sky-500" />
            <span>Interesse relativo</span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {keywordData.relativeInterest}
            <span className="text-[10px] text-slate-600 dark:text-slate-300 font-normal"> / 100</span>
          </div>
        </div>

        <div className="p-3 rounded-xl border bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-xs mb-1">
            <Activity size={13} className="text-purple-500" />
            <span>Consistência</span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {keywordData.consistency}
          </div>
        </div>
      </div>

      {/* Tendência ao longo do tempo (Gráfico) */}
      {showChart && (
        <TrendChart
          data={keywordData.monthlyData}
          title="Tendência ao longo do tempo"
          periodLabel={periodLabel}
        />
      )}

      {/* Pesquisas relacionadas */}
      <div className="rounded-xl border p-3.5 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 mb-2">
          Pesquisas relacionadas
        </h3>
        <div className="space-y-1.5">
          {keywordData.relatedQueries.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectRelated?.(item)}
              className="w-full flex items-center justify-between p-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 transition-colors text-left cursor-pointer group"
            >
              <span className="group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {item}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Analisar →
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
