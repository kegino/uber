import React from 'react';
import { Search, Loader2, AlertCircle, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';

interface InitialStateProps {
  onQuickSearch: (term: string) => void;
}

export const StateInitial: React.FC<InitialStateProps> = ({ onQuickSearch }) => {
  const suggestions = ['Marketing digital', 'Inteligência Artificial', 'Afiliados', 'Dropshipping'];

  return (
    <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40">
      <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
        <Sparkles size={24} />
      </div>

      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Encontre novas oportunidades
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[260px] mx-auto">
        Digite uma palavra-chave para começar a analisar tendências e pesquisas relacionadas.
      </p>

      {/* Suggested Quick Starters */}
      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-[10px] uppercase font-semibold text-slate-600 dark:text-slate-300 block mb-2 tracking-wider">
          Sugestões de busca
        </span>
        <div className="flex flex-wrap justify-center gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onQuickSearch(s)}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium transition-colors cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const StateLoading: React.FC = () => {
  return (
    <div className="space-y-3 animate-in fade-in duration-200">
      {/* Loading banner */}
      <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 flex items-center gap-2.5">
        <Loader2 size={16} className="text-emerald-600 animate-spin shrink-0" />
        <div>
          <span className="text-xs font-bold text-slate-900 dark:text-white block">
            Analisando tendências...
          </span>
          <span className="text-[10px] text-slate-600 dark:text-slate-300">
            Calculando interesse relativo e índice de oportunidade
          </span>
        </div>
      </div>

      {/* Skeleton summary cards */}
      <div className="grid grid-cols-2 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 animate-pulse space-y-2"
          >
            <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-6 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full" />
          </div>
        ))}
      </div>

      {/* Skeleton Chart */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 animate-pulse space-y-3">
        <div className="flex justify-between items-center">
          <div className="h-3 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
        <div className="h-24 w-full bg-slate-200/60 dark:bg-slate-800/60 rounded-lg" />
      </div>

      {/* Skeleton Ranking List */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 animate-pulse space-y-2">
        <div className="h-3 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-10 w-full bg-slate-200/50 dark:bg-slate-800/50 rounded-lg"
          />
        ))}
      </div>
    </div>
  );
};

interface EmptyStateProps {
  onRetry: () => void;
}

export const StateEmpty: React.FC<EmptyStateProps> = ({ onRetry }) => {
  return (
    <div className="py-10 px-4 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
      <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-amber-500/10 text-amber-500 flex items-center justify-center">
        <Search size={22} />
      </div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Nenhum resultado disponível
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[240px] mx-auto">
        Nenhum dado disponível para este período. Tente outra palavra-chave ou
        altere o período.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 px-4 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition-colors cursor-pointer"
      >
        Voltar ao início
      </button>
    </div>
  );
};

interface ErrorStateProps {
  onRetry: () => void;
  message?: string;
}

export const StateError: React.FC<ErrorStateProps> = ({ onRetry, message }) => {
  return (
    <div className="py-10 px-4 text-center rounded-2xl border border-rose-200/70 dark:border-rose-900/40 bg-rose-50/20 dark:bg-rose-950/20">
      <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-rose-500/10 text-rose-500 flex items-center justify-center">
        <AlertCircle size={24} />
      </div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
        Não foi possível carregar os dados
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[240px] mx-auto">
        {message ??
          'Ocorreu uma instabilidade na consulta de tendências. Verifique sua conexão e tente novamente.'}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-colors cursor-pointer shadow-xs"
      >
        <RefreshCw size={12} />
        Tente novamente
      </button>
    </div>
  );
};
