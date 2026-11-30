import React from 'react';
import { Search, X, Sparkles, Wand2, Scale } from 'lucide-react';
import { PERIODS, SERIES_COLORS, MAX_COMPARE_KEYWORDS } from '../constants';
import { CountrySelect } from './CountrySelect';
import { parseKeywords } from '../lib/keywords';

interface SearchBarProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  selectedCountry: string;
  onCountryChange: (val: string) => void;
  selectedPeriod: string;
  onPeriodChange: (val: string) => void;
  onSearch: () => void;
  onExpand?: () => void;
  isLoading?: boolean;
  isMassBusy?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  keyword,
  onKeywordChange,
  selectedCountry,
  onCountryChange,
  selectedPeriod,
  onPeriodChange,
  onSearch,
  onExpand,
  isLoading = false,
  isMassBusy = false,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  // O que a busca VAI enviar: mesma regra usada por handleSearch (App)
  const parts = parseKeywords(keyword);
  const isComparison = parts.length > 1;

  const removePart = (value: string) => {
    onKeywordChange(parts.filter((item) => item !== value).join(', '));
  };

  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-xs">
      {/* Title */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
          <Sparkles size={13} className="text-emerald-600" />
          Pesquisar palavra-chave
        </h2>
        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">Google Trends</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        {/* Input */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-600 dark:text-slate-300">
            <Search size={14} />
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder={`Ex.: iptv, lotos player (até ${MAX_COMPARE_KEYWORDS} com vírgula)`}
            className="w-full pl-8 pr-7 py-2 rounded-lg text-xs font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => onKeywordChange('')}
              className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-600 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Palavras que serão comparadas (ordem = cor no gráfico) */}
        {isComparison && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
              <Scale size={11} className="text-violet-500" />
              Comparar {parts.length}:
            </span>
            {parts.map((value, index) => (
              <span
                key={value}
                className="inline-flex items-center gap-1 pl-1.5 pr-0.5 py-0.5 rounded-md text-[10px] font-semibold border bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length],
                  }}
                />
                <span className="max-w-[90px] truncate">{value}</span>
                <button
                  type="button"
                  onClick={() => removePart(value)}
                  title={`Remover ${value}`}
                  className="ml-0.5 p-0.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Filter selectors: Country & Period */}
        <div className="grid grid-cols-2 gap-2">
          {/* Country */}
          <CountrySelect value={selectedCountry} onChange={onCountryChange} />

          {/* Period */}
          <div className="relative">
            <select
              value={selectedPeriod}
              onChange={(e) => onPeriodChange(e.target.value)}
              className="w-full text-[11px] font-medium py-1.5 pl-2 pr-6 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer appearance-none truncate"
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-slate-600 dark:text-slate-300 text-[10px]">
              ▼
            </div>
          </div>
        </div>

        {/* Search & Mass actions */}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isLoading || isMassBusy}
            className="flex-1 py-2.5 px-3 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 active:scale-[0.99] transition-all shadow-md hover:shadow-emerald-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Search size={14} className="stroke-[2.5]" />
            <span>Pesquisar</span>
          </button>
          <button
            type="button"
            onClick={onExpand}
            disabled={!keyword.trim() || isLoading || isMassBusy}
            title="Análise em massa: expande a palavra em até 20 variações e analisa todas"
            className="py-2.5 px-3 rounded-lg text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Wand2 size={14} className="stroke-[2.5]" />
            <span>Expandir</span>
          </button>
        </div>

        {/* Subtitle helper text */}
        <p className="text-[10px] text-center text-slate-600 dark:text-slate-300 pt-0.5">
          Analise tendências, compare palavras separadas por vírgula e encontre
          novas oportunidades.
        </p>
      </form>
    </div>
  );
};
