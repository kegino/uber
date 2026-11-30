import React, { useEffect, useRef, useState } from 'react';
import {
  Lightbulb,
  Loader2,
  Search,
  TrendingUp,
  BarChart3,
  RefreshCw,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  fetchSuggestTerms,
  SuggestResult,
  SuggestItem,
  TrendsError,
  UI_TIME_ENUM,
  UI_TIME_LABEL,
} from '../lib/trends';
import { findCachedSuggest } from '../lib/history';
import { PERIODS } from '../constants';
import { CountrySelect } from './CountrySelect';

interface SuggestionsViewProps {
  term: string;
  onTermChange: (value: string) => void;
  restore?: { term: string; country: string; period?: string; data: SuggestResult } | null;
  country: string;
  onCountryChange: (value: string) => void;
  period: string;
  onPeriodChange: (value: string) => void;
  maxPerPanel: number;
  onSelectQuery: (term: string) => void;
  onSuggestResult?: (
    term: string,
    country: string,
    period: string,
    result: SuggestResult,
  ) => void;
}

type SuggestStatus = 'idle' | 'loading' | 'ready' | 'error';

const ChangeBadge: React.FC<{ item: SuggestItem }> = ({ item }) => {
  if (item.isBreakout) {
    return (
      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
        GRANDE AUMENTO
      </span>
    );
  }
  if (item.change > 0) {
    return (
      <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
        ↑ +{item.change}%
      </span>
    );
  }
  if (item.change < 0) {
    return (
      <span className="text-xs font-extrabold text-rose-500 dark:text-rose-400 whitespace-nowrap shrink-0">
        ↓ {item.change}%
      </span>
    );
  }
  return (
    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
      —
    </span>
  );
};

interface SuggestPanelProps {
  title: string;
  icon: React.FC<{ size: number; className?: string }>;
  iconClass: string;
  items: SuggestItem[];
  max: number;
  onSelect: (text: string) => void;
}

const SuggestPanel: React.FC<SuggestPanelProps> = ({
  title,
  icon: Icon,
  iconClass,
  items,
  max,
  onSelect,
}) => {
  const visible = items.slice(0, max);

  return (
    <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Icon size={15} className={`${iconClass} shrink-0`} />
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
            {title}
          </h3>
        </div>
        <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">
          {visible.length}/{items.length}
        </span>
      </div>

      {visible.length === 0 && (
        <p className="py-4 text-center text-xs text-slate-600 dark:text-slate-300">
          Nenhuma consulta nesta categoria.
        </p>
      )}

      <div className="space-y-0.5">
        {visible.map((item, index) => (
          <button
            key={item.text}
            type="button"
            onClick={() => onSelect(item.text)}
            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 w-5 shrink-0">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate flex-1 min-w-0 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {item.text}
              </span>
              <ChangeBadge item={item} />
            </div>
            <div className="mt-1 flex items-center gap-1.5 pl-7">
              <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                  style={{ width: `${Math.max(2, Math.min(100, item.interest))}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 w-6 text-right shrink-0">
                {item.interest}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const SuggestionsView: React.FC<SuggestionsViewProps> = ({
  term,
  onTermChange,
  restore,
  country,
  onCountryChange,
  period,
  onPeriodChange,
  maxPerPanel,
  onSelectQuery,
  onSuggestResult,
}) => {
  const [status, setStatus] = useState<SuggestStatus>('idle');
  const [data, setData] = useState<SuggestResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const lastKeyRef = useRef('');

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = async (rawTerm: string) => {
    const query = rawTerm.trim();
    if (!query) {
      abortRef.current?.abort();
      setData(null);
      setStatus('idle');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setErrorMsg('');

    try {
      const result = await fetchSuggestTerms({
        term: query,
        country,
        period,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      lastKeyRef.current = `${country}|${period}|${query.toLowerCase()}`;
      setData(result);
      setStatus('ready');
      onSuggestResult?.(query, country, period, result);
    } catch (error) {
      if (controller.signal.aborted) return;
      setData(null);
      setErrorMsg(
        error instanceof TrendsError
          ? error.userMessage
          : 'Erro inesperado ao sugerir termos.',
      );
      setStatus('error');
    }
  };

  // Ao mudar o termo/país desta aba: primeiro o payload do item clicado no
  // histórico (restore), senão o cache do storage — NUNCA busca automático;
  // fetch só no botão "Sugerir".
  useEffect(() => {
    const query = term.trim();
    const key = `${country}|${period}|${query.toLowerCase()}`;
    if (!query || lastKeyRef.current === key) return;
    if (
      restore &&
      restore.term.trim() === query &&
      restore.country === country &&
      (restore.period ?? period) === period
    ) {
      lastKeyRef.current = key;
      setData(restore.data);
      setStatus('ready');
      return;
    }
    const cached = findCachedSuggest(query, country, period);
    if (cached?.suggest) {
      lastKeyRef.current = key;
      setData(cached.suggest);
      setStatus('ready');
    } else {
      lastKeyRef.current = '';
      setData(null);
      setStatus('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, country, period, restore]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void run(term);
  };

  // Diagnóstico: se o corpo do fXqlme indicar que a página usou outro
  // país/período/termo do que o pedido, avisamos em vez de mostrar dado
  // silenciosamente deslocado do filtro.
  const appliedNote = (() => {
    const applied = data?.applied;
    if (!applied || status !== 'ready') return null;
    const expectedGeo = country === 'GLOBAL' ? '' : country;
    const geoOk =
      applied.geo === expectedGeo ||
      (expectedGeo === '' &&
        (applied.geo === '' || /^worldwide$/i.test(applied.geo)));
    const expectedTime = UI_TIME_ENUM[period];
    const timeOk = expectedTime === undefined || applied.time === expectedTime;
    const termOk =
      applied.keyword.trim().toLowerCase() === term.trim().toLowerCase();
    if (geoOk && timeOk && termOk) return null;

    const parts: string[] = [];
    if (!geoOk) parts.push(`país ${applied.geo || 'mundial'}`);
    if (!timeOk) {
      parts.push(`período ${UI_TIME_LABEL[applied.time] ?? `#${applied.time}`}`);
    }
    if (!termOk) parts.push(`termo "${applied.keyword}"`);
    return `O Google aplicou ${parts.join(', ')} em vez do filtro pedido.`;
  })();

  const periodLabel =
    PERIODS.find((item) => item.value === period)?.label ?? 'Últimos 30 dias';

  return (
    <div className="space-y-3.5 animate-in fade-in duration-200 pb-4">
      {/* Input */}
      <div className="rounded-xl border p-3.5 transition-all duration-200 bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
            <Lightbulb size={13} className="text-amber-500" />
            Sugerir termos de pesquisa
          </h2>
          <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium truncate">
            {periodLabel}
          </span>
        </div>

        {/* Filtros: país + período (os mesmos params q/date/geo da URL) */}
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <CountrySelect value={country} onChange={onCountryChange} />
          <div className="relative">
            <select
              value={period}
              onChange={(event) => onPeriodChange(event.target.value)}
              aria-label="Período das sugestões"
              className="w-full text-[11px] font-medium py-1.5 pl-2 pr-6 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer appearance-none truncate"
            >
              {PERIODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none text-slate-600 dark:text-slate-300 text-[10px]">
              ▼
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-600 dark:text-slate-300">
              <Search size={14} />
            </div>
            <input
              type="text"
              value={term}
              onChange={(event) => onTermChange(event.target.value)}
              placeholder="Ex.: iptv, marketing digital..."
              className="w-full pl-8 pr-3 py-2 rounded-lg text-xs font-medium text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading' || !term.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs shrink-0"
          >
            {status === 'loading' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Lightbulb size={14} />
            )}
            Sugerir
          </button>
        </form>
      </div>

      {/* Loading */}
      {status === 'loading' && (
        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10 flex items-center gap-2.5">
          <Loader2 size={16} className="text-emerald-600 animate-spin shrink-0" />
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block">
              Gerando sugestões no Google Trends...
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-300">
              A página real do Trends vai criar as sugestões (pode levar até ~45s
              na primeira vez)
            </span>
          </div>
        </div>
      )}

      {/* Erro */}
      {status === 'error' && (
        <div className="py-8 px-4 text-center rounded-2xl border border-rose-200/70 dark:border-rose-900/40 bg-rose-50/20 dark:bg-rose-950/20">
          <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <AlertCircle size={24} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Não foi possível sugerir termos
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[260px] mx-auto">
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() => void run(term)}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw size={12} />
            Tente novamente
          </button>
        </div>
      )}

      {/* Idle */}
      {status === 'idle' && (
        <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40">
          <div className="w-12 h-12 rounded-2xl mx-auto mb-3 bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Sparkles size={22} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Descubra variações de busca
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[260px] mx-auto">
            Digite um termo e clique em Sugerir para ver as consultas mais
            frequentes e as que estão em alta. O resultado fica salvo no
            histórico por 6 horas.
          </p>
        </div>
      )}

      {/* Filtros que não chegaram na página do Trends */}
      {appliedNote && (
        <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 px-3 py-2 flex items-start gap-2">
          <AlertCircle size={13} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span className="text-[11px] leading-snug text-amber-800 dark:text-amber-200">
            {appliedNote}
          </span>
        </div>
      )}

      {/* Resultados */}
      {status === 'ready' && data && (
        <>
          <SuggestPanel
            title="Consultas mais frequentes"
            icon={BarChart3}
            iconClass="text-sky-500"
            items={data.frequent}
            max={maxPerPanel}
            onSelect={onSelectQuery}
          />
          <SuggestPanel
            title="Consultas em alta"
            icon={TrendingUp}
            iconClass="text-emerald-500"
            items={data.rising}
            max={maxPerPanel}
            onSelect={onSelectQuery}
          />
          <p className="text-[10px] text-center text-slate-500 dark:text-slate-400 px-2">
            Clique em uma consulta para analisá-la na aba Pesquisar.
          </p>
        </>
      )}
    </div>
  );
};
