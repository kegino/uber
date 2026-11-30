import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { SearchBar } from './components/SearchBar';
import { SummaryCards } from './components/SummaryCards';
import { ComparisonCards } from './components/ComparisonCards';
import { TrendChart } from './components/TrendChart';
import { RankingList } from './components/RankingList';
import { RelatedQueries } from './components/RelatedQueries';
import { KeywordDetailsModal } from './components/KeywordDetailsModal';
import { HistoryView } from './components/HistoryView';
import { SuggestionsView } from './components/SuggestionsView';
import { SettingsView } from './components/SettingsView';
import { HelpModal } from './components/HelpModal';
import { MassConfigModal } from './components/MassConfigModal';
import { MassRunning, MassResults } from './components/MassViews';
import {
  StateInitial,
  StateLoading,
  StateEmpty,
  StateError,
} from './components/StateViews';
import { KeywordMetric } from './types';
import {
  searchTrends,
  TrendsError,
  RelatedItem,
  SuggestResult,
  expandPool,
  fetchMassSeries,
  Pacer,
  MassSeriesResult,
  ExpandPoolProgress,
  MassFetchProgress,
} from './lib/trends';
import { buildKeywordMetric } from './lib/metrics';
import { parseKeywords } from './lib/keywords';
import { UserSettings, loadSettings, saveSettings } from './lib/settings';
import {
  HistoryEntry,
  loadHistory,
  upsertHistory,
  clearHistory,
} from './lib/history';
import { PERIODS } from './constants';

type VisualState = 'results' | 'initial' | 'loading' | 'empty' | 'error';
type MassPhase = 'idle' | 'config' | 'discovering' | 'running' | 'results';

const metricFromSeries = (item: MassSeriesResult): KeywordMetric =>
  buildKeywordMetric({
    keyword: item.keyword,
    timeline: item.timeline,
    relatedQueries: [],
  });

const rankMetrics = (list: KeywordMetric[]): KeywordMetric[] => {
  const seen = new Set<string>();
  const unique = list.filter((item) => {
    const key = item.keyword.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique
    .sort((a, b) => b.score - a.score)
    .map((item, index) => ({ ...item, rank: index + 1 }));
};

export default function App() {
  // Theme state: dark mode as default primary aesthetic
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('tf-theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {
      /* localStorage indisponível */
    }
    return 'dark';
  });
  const [activeTab, setActiveTab] = useState<TabType>('search');

  // Persisted extension settings (país/período padrão, paginação, toggles)
  const [settings, setSettings] = useState<UserSettings>(loadSettings);

  // Search input and filters state
  const [keyword, setKeyword] = useState('');
  const [country, setCountry] = useState(settings.defaultCountry);
  const [period, setPeriod] = useState(settings.defaultPeriod);

  // Termo da aba Sugestões — independente do keyword da Pesquisa; começa com
  // o último termo sugerido do histórico
  const [suggestTerm, setSuggestTerm] = useState(
    () => loadHistory().find((entry) => entry.type === 'suggest')?.term ?? '',
  );
  // Filtros próprios da aba Sugestões (vão para a URL da rota /explore da UI
  // nova: geo= e date=). Iniciam nos padrões das configurações.
  const [suggestCountry, setSuggestCountry] = useState(settings.defaultCountry);
  const [suggestPeriod, setSuggestPeriod] = useState(settings.defaultPeriod);
  // Payload do item de sugestão clicado no histórico — restaura direto do
  // item (mesmo que o storage já tenha expirado)
  const [suggestRestore, setSuggestRestore] = useState<{
    term: string;
    country: string;
    period?: string;
    data: SuggestResult;
  } | null>(null);

  // Resultado da Pesquisar: uma linha por palavra (comparação = várias)
  const [currentMetrics, setCurrentMetrics] = useState<KeywordMetric[]>([]);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [currentRelated, setCurrentRelated] = useState<RelatedItem[]>([]);
  const [selectedKeywordDetail, setSelectedKeywordDetail] = useState<KeywordMetric | null>(null);
  const [historyList, setHistoryList] = useState<HistoryEntry[]>(loadHistory);
  const [errorMessage, setErrorMessage] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const [visualState, setVisualState] = useState<VisualState>('initial');
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Mass analysis state
  const [massPhase, setMassPhase] = useState<MassPhase>('idle');
  const [massSeed, setMassSeed] = useState('');
  const [massExpandProgress, setMassExpandProgress] =
    useState<ExpandPoolProgress | undefined>(undefined);
  const [massFetchProgress, setMassFetchProgress] =
    useState<MassFetchProgress | undefined>(undefined);
  const [massResults, setMassResults] = useState<KeywordMetric[]>([]);
  const [massRemaining, setMassRemaining] = useState<string[]>([]);
  const [massNotice, setMassNotice] = useState<string | null>(null);

  // Sync dark class on document element
  useEffect(() => {
    const isDark =
      theme === 'dark' ||
      (theme === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.backgroundColor = '#020617';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.backgroundColor = '#f8fafc';
    }
    try {
      localStorage.setItem('tf-theme', theme);
    } catch {
      /* localStorage indisponível */
    }
  }, [theme]);

  // Ao abrir a aba Histórico, recarrega do storage — itens expirados (TTL 6h)
  // somem da lista na hora
  useEffect(() => {
    if (activeTab === 'history') {
      setHistoryList(loadHistory());
    }
  }, [activeTab]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  /**
   * `override` substitui o texto do campo; `filters` força país/período (usado
   * ao abrir uma sugestão: ela precisa ser analisada no MESMO contexto em que
   * foi sugerida, senão o gráfico sairia com filtro diferente do pedido).
   */
  const handleSearch = async (
    override?: string,
    filters?: { country?: string; period?: string },
  ) => {
    const query = (override ?? keyword).trim();
    if (!query) {
      setVisualState('initial');
      return;
    }
    if (override !== undefined) {
      setKeyword(override);
    }
    const targetCountry = filters?.country ?? country;
    const targetPeriod = filters?.period ?? period;
    if (filters?.country) setCountry(filters.country);
    if (filters?.period) setPeriod(filters.period);

    const terms = parseKeywords(query);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setMassPhase('idle');
    setMassExpandProgress(undefined);
    setMassFetchProgress(undefined);
    setMassRemaining([]);
    setMassNotice(null);
    setSelectedKeywordDetail(null);
    setSearchNotice(null);
    setVisualState('loading');

    try {
      const result = await searchTrends({
        keywords: terms,
        country: targetCountry,
        period: targetPeriod,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      // Ordem de entrada preservada (as cores do gráfico dependem dela)
      const metrics = result.series.map((item) =>
        buildKeywordMetric({
          keyword: item.keyword,
          timeline: item.timeline,
          relatedQueries: item.relatedQueries,
        }),
      );

      setCurrentMetrics(metrics);
      setCurrentRelated(result.related);
      setSearchNotice(
        result.skipped.length > 0
          ? `O Google não devolveu série para ${result.skipped.length} de ${terms.length} palavras — a comparação ficou incompleta.`
          : null,
      );
      setErrorMessage('');

      setHistoryList(
        upsertHistory({
          type: 'search',
          term: query,
          country: targetCountry,
          period: targetPeriod,
          timestamp: Date.now(),
          search: {
            metric: metrics[0],
            metrics: metrics.length > 1 ? metrics : undefined,
            related: result.related,
          },
        }),
      );

      setVisualState('results');
    } catch (error) {
      if (controller.signal.aborted) return;
      setCurrentMetrics([]);
      setCurrentRelated([]);
      setSearchNotice(null);

      if (error instanceof TrendsError && error.kind === 'empty') {
        setErrorMessage('');
        setVisualState('empty');
      } else if (error instanceof TrendsError) {
        setErrorMessage(error.userMessage);
        setVisualState('error');
      } else {
        setErrorMessage('Erro inesperado ao consultar o Google Trends.');
        setVisualState('error');
      }
    }
  };

  const handleSelectKeyword = (item: KeywordMetric) => {
    setSelectedKeywordDetail(item);
  };

  const handleExpand = () => {
    // A expansão parte de UMA palavra: em comparação, usa a primeira
    const seed = parseKeywords(keyword)[0] ?? '';
    if (!seed) return;

    abortRef.current?.abort();
    setMassPhase('config');
    setMassSeed(seed);
    setMassResults([]);
    setMassRemaining([]);
    setMassNotice(null);
    setMassExpandProgress(undefined);
    setMassFetchProgress(undefined);
    setSelectedKeywordDetail(null);
    setVisualState('initial');
    setErrorMessage('');
  };

  const massErrorHandler = (error: unknown) => {
    setMassPhase('idle');
    if (error instanceof TrendsError && error.kind === 'empty') {
      setErrorMessage('');
      setVisualState('empty');
    } else if (error instanceof TrendsError) {
      setErrorMessage(error.userMessage);
      setVisualState('error');
    } else {
      setErrorMessage('Erro inesperado na análise em massa.');
      setVisualState('error');
    }
  };

  const handleMassStart = async (target: number, seed: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const pacer = new Pacer();

    setMassPhase('discovering');
    setMassSeed(seed);
    setMassResults([]);
    setMassRemaining([]);
    setMassNotice(null);
    setMassFetchProgress(undefined);
    setMassExpandProgress({
      phase: 'expand',
      found: 1,
      target,
      expanded: 0,
      currentSeed: seed,
    });
    setSelectedKeywordDetail(null);
    setVisualState('initial');
    setErrorMessage('');

    try {
      const pool = await expandPool({
        seed,
        target,
        country,
        period,
        pacer,
        signal: controller.signal,
        onProgress: setMassExpandProgress,
      });
      if (controller.signal.aborted) return;

      const keywords = pool.candidates.map((candidate) => candidate.text);
      if (keywords.length === 0) {
        throw new TrendsError('empty', 'nenhuma variação encontrada');
      }

      const expandNotice =
        !pool.reached && pool.exhausted
          ? `Expansão parou em ${keywords.length}/${target} keywords por causa da cota do Google.`
          : null;

      setMassPhase('running');
      const outcome = await fetchMassSeries({
        keywords,
        country,
        period,
        pacer,
        signal: controller.signal,
        onProgress: setMassFetchProgress,
      });
      if (controller.signal.aborted) return;

      const metrics = rankMetrics(outcome.results.map(metricFromSeries));
      if (metrics.length === 0) {
        throw new TrendsError('empty', 'nenhuma série retornada');
      }

      const notices: string[] = [];
      if (expandNotice) notices.push(expandNotice);
      if (outcome.remaining.length > 0) {
        notices.push(
          `Cota esgotada: ${outcome.remaining.length} keywords ainda não foram analisadas.`,
        );
      }
      if (outcome.skipped.length > 0) {
        notices.push(`${outcome.skipped.length} keywords sem dados foram ignoradas.`);
      }

      setMassResults(metrics);
      setMassRemaining(outcome.remaining);
      setMassNotice(notices.length > 0 ? notices.join(' ') : null);
      setMassPhase('results');
      setErrorMessage('');
    } catch (error) {
      if (controller.signal.aborted) return;
      massErrorHandler(error);
    }
  };

  const handleMassContinue = async () => {
    if (massRemaining.length === 0) return;
    const keywords = [...massRemaining];

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const pacer = new Pacer();

    setMassPhase('running');
    setMassFetchProgress({ phase: 'fetch', done: 0, total: keywords.length, current: '' });
    setSelectedKeywordDetail(null);

    try {
      const outcome = await fetchMassSeries({
        keywords,
        country,
        period,
        pacer,
        signal: controller.signal,
        onProgress: setMassFetchProgress,
      });
      if (controller.signal.aborted) return;

      const fresh = outcome.results.map(metricFromSeries);
      if (fresh.length === 0 && outcome.remaining.length === 0) {
        throw new TrendsError('empty', 'nenhuma série retornada');
      }

      setMassResults((prev) => rankMetrics([...prev, ...fresh]));
      setMassRemaining(outcome.remaining);
      setMassNotice(
        outcome.remaining.length > 0
          ? `Cota esgotada novamente: ${outcome.remaining.length} keywords restantes.`
          : null,
      );
      setMassPhase('results');
      setErrorMessage('');
    } catch (error) {
      if (controller.signal.aborted) return;
      if (massResults.length > 0) {
        // Mantém o que já foi coletado e sinaliza a falha
        setMassPhase('results');
        setMassNotice(
          error instanceof TrendsError
            ? `Falha ao continuar: ${error.userMessage}`
            : 'Falha inesperada ao continuar a análise.',
        );
      } else {
        massErrorHandler(error);
      }
    }
  };

  const cancelMass = () => {
    abortRef.current?.abort();
    setMassPhase('idle');
    setMassExpandProgress(undefined);
    setMassFetchProgress(undefined);
    setMassRemaining([]);
    setMassNotice(null);
    setVisualState('initial');
  };

  const resetMass = () => {
    setMassPhase('idle');
    setMassResults([]);
    setMassRemaining([]);
    setMassNotice(null);
    setMassExpandProgress(undefined);
    setMassFetchProgress(undefined);
    setVisualState('initial');
  };

  const handleSelectRelatedTag = (queryText: string) => {
    handleSearch(queryText);
  };

  const handleHistorySelect = (entry: HistoryEntry) => {
    if (entry.type === 'suggest') {
      setSuggestTerm(entry.term);
      setSuggestCountry(entry.country);
      if (entry.period) setSuggestPeriod(entry.period);
      setSuggestRestore(
        entry.suggest
          ? {
              term: entry.term,
              country: entry.country,
              period: entry.period,
              data: entry.suggest,
            }
          : null,
      );
      setSelectedKeywordDetail(null);
      setActiveTab('suggest');
      return;
    }
    // Pesquisa: restaura o resultado salvo no cache, sem buscar de novo
    setKeyword(entry.term);
    setCountry(entry.country);
    if (entry.period) setPeriod(entry.period);
    setCurrentMetrics(entry.search?.metrics ?? (entry.search ? [entry.search.metric] : []));
    setCurrentRelated(entry.search?.related ?? []);
    setSearchNotice(null);
    setSelectedKeywordDetail(null);
    setActiveTab('search');
    setVisualState(entry.search ? 'results' : 'initial');
  };

  const handleSuggestResult = (
    term: string,
    entryCountry: string,
    entryPeriod: string,
    result: SuggestResult,
  ) => {
    setHistoryList(
      upsertHistory({
        type: 'suggest',
        term,
        country: entryCountry,
        period: entryPeriod,
        timestamp: Date.now(),
        suggest: result,
      }),
    );
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistoryList([]);
  };

  // Uma comparação é toda busca com 2+ palavras (a ordem de entrada é
  // preservada: cards e linhas do gráfico conversam pela mesma cor)
  const isComparison = currentMetrics.length > 1;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Extension Header */}
      <Header
        onOpenSettings={() => setActiveTab('settings')}
        onOpenHelp={() => setIsHelpOpen(true)}
        isDarkMode={theme === 'dark'}
        onToggleTheme={toggleTheme}
      />

      {/* Side Panel Body with Custom Scroll */}
      <main className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/60">
        {/* If Details view is active, render it */}
        {selectedKeywordDetail ? (
          <KeywordDetailsModal
            keywordData={selectedKeywordDetail}
            periodLabel={
                        PERIODS.find((p) => p.value === period)?.label ?? 'Últimos 30 dias'
            }
            onBack={() => setSelectedKeywordDetail(null)}
            onSelectRelated={(rel) => handleSelectRelatedTag(rel)}
            showChart={settings.showCharts}
          />
        ) : (
          <>
            {/* Tab 1: Pesquisar */}
            {activeTab === 'search' && (
              <div className="space-y-3.5">
                {/* Search bar & filters */}
                <SearchBar
                  keyword={keyword}
                  onKeywordChange={setKeyword}
                  selectedCountry={country}
                  onCountryChange={setCountry}
                  selectedPeriod={period}
                  onPeriodChange={setPeriod}
                  onSearch={() => handleSearch()}
                  onExpand={handleExpand}
                  isLoading={visualState === 'loading'}
                  isMassBusy={massPhase === 'discovering' || massPhase === 'running'}
                />

                {/* Mass analysis states */}
                {massPhase === 'discovering' && (
                  <MassRunning
                    mode="discover"
                    expandProgress={massExpandProgress}
                    onCancel={cancelMass}
                  />
                )}

                {massPhase === 'running' && (
                  <MassRunning
                    mode="analyze"
                    fetchProgress={massFetchProgress}
                    onCancel={cancelMass}
                  />
                )}

                {massPhase === 'results' && massResults.length > 0 && (
                  <MassResults
                    items={massResults}
                    seed={massSeed}
                    periodLabel={
                      PERIODS.find((p) => p.value === period)?.label ?? 'Últimos 30 dias'
                    }
                    notice={massNotice}
                    remaining={massRemaining.length}
                    showScore={settings.showScore}
                    onSelect={handleSelectKeyword}
                    onReset={resetMass}
                    onContinue={handleMassContinue}
                  />
                )}

                {/* Normal search states */}
                {(massPhase === 'idle' || massPhase === 'config') && (
                  <>
                    {visualState === 'initial' && (
                      <StateInitial
                        onQuickSearch={(t) => handleSearch(t)}
                      />
                    )}

                    {visualState === 'loading' && <StateLoading />}

                    {visualState === 'empty' && (
                      <StateEmpty onRetry={() => setVisualState('initial')} />
                    )}

                    {visualState === 'error' && (
                      <StateError
                        message={errorMessage}
                        onRetry={() => handleSearch()}
                      />
                    )}

                    {visualState === 'results' && currentMetrics.length > 0 && (
                      <>
                        {/* Aviso quando nem todas as palavras pedidas voltaram */}
                        {searchNotice && (
                          <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 px-3 py-2 flex items-start gap-2">
                            <AlertTriangle
                              size={13}
                              className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                            />
                            <span className="text-[11px] leading-snug text-amber-800 dark:text-amber-200">
                              {searchNotice}
                            </span>
                          </div>
                        )}

                        {isComparison ? (
                          /* Comparação (2+ palavras): cards compactos por palavra */
                          <ComparisonCards
                            items={currentMetrics}
                            onSelect={handleSelectKeyword}
                            showScore={settings.showScore}
                          />
                        ) : (
                          <>
                            {/* Search summary cards */}
                            <SummaryCards
                              data={currentMetrics[0]}
                              onKeywordClick={handleSelectKeyword}
                              showScore={settings.showScore}
                            />

                            {/* Ranking list (01 to 05) */}
                            <RankingList
                              items={currentMetrics}
                              onSelectItem={handleSelectKeyword}
                              showScore={settings.showScore}
                            />
                          </>
                        )}

                        {/* Interest over time chart */}
                        {settings.showCharts && (
                          <TrendChart
                            data={currentMetrics[0].monthlyData}
                            series={
                              isComparison
                                ? currentMetrics.map((item) => ({
                                    name: item.keyword,
                                    data: item.monthlyData,
                                  }))
                                : undefined
                            }
                            title="Interesse ao longo do tempo"
                            periodLabel={
                              PERIODS.find((p) => p.value === period)?.label ??
                              'Últimos 30 dias'
                            }
                          />
                        )}

                        {/* Related queries tags/chips */}
                        <RelatedQueries
                          queries={currentRelated}
                          keywordLabel={
                            isComparison ? currentMetrics[0].keyword : undefined
                          }
                          onSelectQuery={handleSelectRelatedTag}
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Tab 2: Sugestões */}
            {activeTab === 'suggest' && (
              <SuggestionsView
                term={suggestTerm}
                onTermChange={setSuggestTerm}
                restore={suggestRestore}
                country={suggestCountry}
                onCountryChange={setSuggestCountry}
                period={suggestPeriod}
                onPeriodChange={setSuggestPeriod}
                maxPerPanel={settings.resultsPerPage}
                onSelectQuery={(term) => {
                  setActiveTab('search');
                  // Analisa no país/período em que a sugestão foi pedida
                  void handleSearch(term, {
                    country: suggestCountry,
                    period: suggestPeriod,
                  });
                }}
                onSuggestResult={handleSuggestResult}
              />
            )}

            {/* Tab 3: Histórico */}
            {activeTab === 'history' && (
              <HistoryView
                entries={historyList}
                onSelect={handleHistorySelect}
                onClear={handleClearHistory}
              />
            )}

            {/* Tab 4: Configurações */}
            {activeTab === 'settings' && (
              <SettingsView
                currentTheme={theme}
                onThemeChange={setTheme}
                settings={settings}
                onSettingsChange={updateSettings}
              />
            )}
          </>
        )}
      </main>

      {/* Compact Bottom Navigation */}
      <Navigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          setSelectedKeywordDetail(null);
          setActiveTab(tab);
        }}
      />

      {/* Help & Guide Modal */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {/* Mass analysis: configuration */}
      {massPhase === 'config' && (
        <MassConfigModal
          seed={massSeed}
          onStart={handleMassStart}
          onClose={() => setMassPhase('idle')}
        />
      )}
    </div>
  );
}
