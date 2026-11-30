import { getBackendConfig, backendGet } from './backend';
const TRENDS_BASE = 'https://trends.google.com/trends';
const HL = 'pt-BR';
const REQUEST_GAP_MS = 1200;
const RETRY_BASE_MS = 1000;
const RETRY_ATTEMPTS = 3;

const MASS_CHUNK_SIZE = 5;
const MASS_QUOTA_BACKOFF_MS = [60000, 120000, 300000];
const MASS_RETRY_ATTEMPTS = 4;
const MASS_MAX_POOL_EXPANSIONS = 60;

// Ritmo humanizado: gaps sorteados (60% 2.5-5s · 30% 5-10s · 10% 15-25s),
// bloco de 25-40 requests e cooldown de 60-120s — abaixo dos gatilhos medidos
// (rajada na janela curta e balde de ~55 requests por IP).
const HUMAN_GAP_RANGES: { probability: number; min: number; max: number }[] = [
  { probability: 0.6, min: 2500, max: 5000 },
  { probability: 0.3, min: 5000, max: 10000 },
  { probability: 0.1, min: 15000, max: 25000 },
];
const HUMAN_BLOCK_MIN = 25;
const HUMAN_BLOCK_MAX = 40;
const HUMAN_COOLDOWN_MIN = 60000;
const HUMAN_COOLDOWN_MAX = 120000;

export const MASS_MIN_TARGET = 100;
export const MASS_MAX_TARGET = 300;
export const MASS_TARGET_STEP = 20;
export const MASS_DEFAULT_TARGET = 100;

const PERIOD_TIMEFRAMES: Record<string, string> = {
  '1d': 'now 1-d',
  '7d': 'now 7-d',
  '30d': 'today 1-m',
  '90d': 'today 3-m',
  '12m': 'today 12-m',
  '5y': 'today 5-y',
  all: 'all',
};

export type TrendsErrorKind =
  | 'quota'
  | 'network'
  | 'parse'
  | 'empty'
  | 'bad_request'
  | 'blocked';

export class TrendsError extends Error {
  kind: TrendsErrorKind;
  detail?: string;

  constructor(kind: TrendsErrorKind, message: string, detail?: string) {
    super(message);
    this.name = 'TrendsError';
    this.kind = kind;
    this.detail = detail;
  }

  get userMessage(): string {
    const base = ((): string => {
      switch (this.kind) {
        case 'quota':
          return 'O Google limitou as consultas deste IP. Aguarde alguns minutos e tente novamente.';
        case 'network':
          return 'Falha de conexão com o Google Trends. Verifique sua internet e tente novamente.';
        case 'empty':
          return 'Nenhum dado disponível para esta busca.';
        case 'bad_request':
          return 'O Google rejeitou a consulta — ajuste o período ou a palavra-chave e tente novamente.';
        case 'blocked':
          return 'O Google bloqueou a consulta automática de sugestões. Aguarde alguns minutos e tente novamente.';
        default:
          return 'O Google Trends devolveu uma resposta inesperada. Tente novamente em instantes.';
      }
    })();
    return this.detail ? `${base} (${this.detail})` : base;
  }
}

export interface TimelinePoint {
  month: string;
  value: number;
}

export interface RelatedItem {
  text: string;
  growth?: string;
  isHot?: boolean;
}

export interface SearchParams {
  keywords: string[];
  country: string;
  period: string;
  signal?: AbortSignal;
}

export interface SearchSeries {
  keyword: string;
  timeline: TimelinePoint[];
  related: RelatedItem[];
  relatedQueries: string[];
}

export interface SearchResults {
  /** Série da primeira palavra — mantido para fluxos que não comparam. */
  timeline: TimelinePoint[];
  series: SearchSeries[];
  related: RelatedItem[];
  relatedQueries: string[];
  /** Palavras pedidas que o Google não devolveu série. */
  skipped: string[];
}

export type MassCandidateSource = 'seed' | 'top' | 'rising' | 'autocomplete';

export interface MassCandidate {
  text: string;
  source: MassCandidateSource;
  growth?: string;
  isHot?: boolean;
}

export type MassWaitType = 'gap' | 'cooldown' | 'quota';

export interface MassWait {
  type: MassWaitType;
  endsAt: number;
}

export interface ExpandPoolProgress {
  phase: 'expand' | 'wait';
  found: number;
  target: number;
  expanded: number;
  currentSeed: string;
  wait?: MassWait;
}

export interface ExpandPoolResult {
  candidates: MassCandidate[];
  reached: boolean;
  exhausted: boolean;
  expanded: number;
}

export interface MassFetchProgress {
  phase: 'fetch' | 'wait';
  done: number;
  total: number;
  current: string;
  wait?: MassWait;
}

export interface MassSeriesResult {
  keyword: string;
  timeline: TimelinePoint[];
}

export interface MassFetchOutcome {
  results: MassSeriesResult[];
  remaining: string[];
  skipped: string[];
}

interface Widget {
  id?: string;
  request: Record<string, unknown>;
  token: string;
}

interface RawTimelinePoint {
  time: string;
  value: number[];
}

interface RankedKeyword {
  query?: string;
  formattedValue?: string;
  /** Valor numérico bruto: interesse relativo 0–100 (top) ou crescimento % (rising). */
  value?: number[];
}

export function stripGoogleJsonPrefix(body: string): string {
  let text = body;
  if (text.startsWith(")]}'")) {
    const newline = text.indexOf('\n');
    text = newline === -1 ? text.slice(4) : text.slice(newline + 1);
  }
  return text.replace(/^[\s,]+/, '');
}

function parseJson<T>(body: string): T {
  try {
    return JSON.parse(stripGoogleJsonPrefix(body)) as T;
  } catch {
    throw new TrendsError('parse', 'resposta não é JSON válido');
  }
}

function httpError(status: number): TrendsError {
  if (status === 429) return new TrendsError('quota', `HTTP ${status}`);
  if (status === 400) return new TrendsError('bad_request', `HTTP ${status}`);
  return new TrendsError('network', `HTTP ${status}`);
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { credentials: 'include', ...init });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new TrendsError('network', String(error));
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function withRetry<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      await delay(RETRY_BASE_MS * 2 ** (attempt - 1) + Math.random() * 400, signal);
    }
    try {
      return await fn();
    } catch (error) {
      if (error instanceof DOMException) throw error;
      if (!(error instanceof TrendsError)) throw error;
      lastError = error;
      if (error.kind === 'empty' || error.kind === 'bad_request') throw error;
    }
  }
  throw lastError;
}

async function warmUpCookie(signal?: AbortSignal): Promise<void> {
  try {
    await request(`${TRENDS_BASE}/`, { signal });
  } catch {}
}

async function fetchWidgets(
  keywords: string[],
  geo: string,
  timeframe: string,
  tz: number,
  signal?: AbortSignal,
): Promise<Widget[]> {
  const req = JSON.stringify({
    comparisonItem: keywords.map((keyword) => ({ keyword, time: timeframe, geo })),
    category: 0,
    property: '',
  });
  const query = new URLSearchParams({ hl: HL, tz: String(tz), req });
  const url = `${TRENDS_BASE}/api/explore?${query.toString()}`;

  let response = await request(url, { method: 'POST', signal });
  if (!response.ok && (response.status === 403 || response.status === 404 || response.status === 405)) {
    response = await request(url, { method: 'GET', signal });
  }
  if (!response.ok) throw httpError(response.status);

  const body = await response.text();
  if (/quota limit/i.test(body)) throw new TrendsError('quota', 'quota limit');

  const parsed = parseJson<{ widgets?: Widget[] }>(body);
  if (!parsed.widgets || parsed.widgets.length === 0) {
    throw new TrendsError('parse', 'explore sem widgets');
  }
  return parsed.widgets;
}

async function fetchWidgetData(
  path: string,
  widget: Widget,
  tz: number,
  signal?: AbortSignal,
): Promise<Record<string, any>> {
  const query = new URLSearchParams({
    req: JSON.stringify(widget.request),
    token: widget.token,
    tz: String(tz),
  });
  const response = await request(`${TRENDS_BASE}${path}?${query.toString()}`, { signal });
  if (!response.ok) throw httpError(response.status);

  const body = await response.text();
  if (/quota limit/i.test(body)) throw new TrendsError('quota', 'quota limit');

  return parseJson<Record<string, any>>(body);
}

function formatTimeline(
  raw: RawTimelinePoint[],
  period: string,
  valueIndex = 0,
): TimelinePoint[] {
  const shortLabels = period === '30d' || period === '90d';
  return raw.map((point) => {
    const date = new Date(Number(point.time) * 1000);
    const month = shortLabels
      ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
      : `${date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}/${String(date.getFullYear()).slice(-2)}`;
    return { month, value: point.value[valueIndex] ?? 0 };
  });
}

function parseRelated(data: Record<string, any>): { related: RelatedItem[]; strings: string[] } {
  const rankedList: { rankedKeyword: RankedKeyword[] }[] = data?.default?.rankedList ?? [];
  const top: RankedKeyword[] = rankedList[0]?.rankedKeyword ?? [];
  const rising: RankedKeyword[] = rankedList[1]?.rankedKeyword ?? [];

  const related: RelatedItem[] = [];
  const seen = new Set<string>();

  const push = (item: RankedKeyword, hot: boolean) => {
    const text = item.query?.trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    related.push(
      hot ? { text, growth: item.formattedValue, isHot: true } : { text },
    );
  };

  rising.forEach((item) => push(item, true));
  top.forEach((item) => push(item, false));

  return { related, strings: related.map((item) => item.text) };
}

interface AutocompleteItem {
  title?: string;
  topic?: { title?: string };
}

async function fetchAutocomplete(
  keyword: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const url = `${TRENDS_BASE}/api/autocomplete/${encodeURIComponent(keyword)}?hl=${HL}`;
  const response = await request(url, { signal });
  if (!response.ok) throw httpError(response.status);

  const body = await response.text();
  if (/quota limit/i.test(body)) throw new TrendsError('quota', 'quota limit');

  const parsed = parseJson<{ top?: AutocompleteItem[] }>(body);
  const titles = (parsed.top ?? [])
    .map((item) => item.topic?.title ?? item.title)
    .filter((title): title is string => Boolean(title && title.trim()));

  if (titles.length === 0) throw new TrendsError('empty', 'autocomplete vazio');
  return titles;
}

async function searchTrendsDirect(params: SearchParams): Promise<SearchResults> {
  const { keywords, country, period, signal } = params;
  const terms = keywords.map((item) => item.trim()).filter(Boolean);
  if (terms.length === 0) throw new TrendsError('empty', 'nenhuma palavra-chave');

  const tz = new Date().getTimezoneOffset();
  const geo = country === 'GLOBAL' ? '' : country;
  const timeframe = PERIOD_TIMEFRAMES[period] ?? 'today 1-m';

  await warmUpCookie(signal);

  const widgets = await withRetry(
    () => fetchWidgets(terms, geo, timeframe, tz, signal),
    signal,
  );

  const timeseries = widgets.find((widget) => widget.id === 'TIMESERIES');
  if (!timeseries) throw new TrendsError('empty', 'sem widget TIMESERIES');

  await delay(REQUEST_GAP_MS, signal);
  const timelineData = await withRetry(
    () => fetchWidgetData('/api/widgetdata/multiline', timeseries, tz, signal),
    signal,
  );

  const rawPoints: RawTimelinePoint[] | undefined = timelineData?.default?.timelineData;
  if (!Array.isArray(rawPoints) || rawPoints.length === 0) {
    throw new TrendsError('empty', 'timeline vazia');
  }

  // Comparação: o Google devolve uma coluna de valor por palavra, já
  // normalizada de forma CONJUNTA (pico único das N palavras) — é isso que
  // torna a comparação válida. Se devolver menos colunas, descartamos a
  // palavra em vez de comparar escalas normalizadas de forma independente.
  const available = rawPoints.reduce(
    (max, point) => Math.max(max, Array.isArray(point.value) ? point.value.length : 0),
    0,
  );

  const series: SearchSeries[] = [];
  const skipped: string[] = [];
  terms.forEach((term, index) => {
    if (index < available) {
      series.push({
        keyword: term,
        timeline: formatTimeline(rawPoints, period, index),
        related: [],
        relatedQueries: [],
      });
    } else {
      skipped.push(term);
    }
  });
  if (series.length === 0) throw new TrendsError('empty', 'sem séries temporais');

  // Buscas relacionadas: existe um widget por palavra
  // (RELATED_QUERIES_0, RELATED_QUERIES_1, …), na mesma ordem das keywords.
  const relatedSlots = widgets
    .filter((widget) => widget.id?.startsWith('RELATED_QUERIES'))
    .map((widget, order) => {
      const match = /RELATED_QUERIES_(\d+)$/.exec(widget.id ?? '');
      return { widget, index: match ? Number(match[1]) : order };
    });

  for (const slot of relatedSlots) {
    const target = series[slot.index];
    if (!target) continue;
    try {
      await delay(REQUEST_GAP_MS, signal);
      const relatedData = await withRetry(
        () => fetchWidgetData('/api/widgetdata/relatedsearches', slot.widget, tz, signal),
        signal,
      );
      const parsed = parseRelated(relatedData);
      target.related = parsed.related;
      target.relatedQueries = parsed.strings;
    } catch (error) {
      if (error instanceof DOMException) throw error;
    }
  }

  const primary = series[0];
  return {
    timeline: primary.timeline,
    series,
    related: primary.related,
    relatedQueries: primary.relatedQueries,
    skipped,
  };
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

const rollHuman = (min: number, max: number): number =>
  min + Math.floor(Math.random() * (max - min + 1));

const rollGap = (): number => {
  const roll = Math.random();
  let acc = 0;
  for (const range of HUMAN_GAP_RANGES) {
    acc += range.probability;
    if (roll < acc) return rollHuman(range.min, range.max);
  }
  return HUMAN_GAP_RANGES[0].min;
};

export class Pacer {
  private requestsSinceBlock = 0;
  private blockPending = false;
  private blockLimit = rollHuman(HUMAN_BLOCK_MIN, HUMAN_BLOCK_MAX);

  async pace(signal?: AbortSignal, onWait?: (wait: MassWait) => void): Promise<void> {
    if (this.blockPending) {
      this.blockPending = false;
      const cooldownMs = rollHuman(HUMAN_COOLDOWN_MIN, HUMAN_COOLDOWN_MAX);
      onWait?.({ type: 'cooldown', endsAt: Date.now() + cooldownMs });
      await delay(cooldownMs, signal);
    }
    const gapMs = rollGap();
    onWait?.({ type: 'gap', endsAt: Date.now() + gapMs });
    await delay(gapMs, signal);
    this.requestsSinceBlock++;
    if (this.requestsSinceBlock >= this.blockLimit) {
      this.requestsSinceBlock = 0;
      this.blockLimit = rollHuman(HUMAN_BLOCK_MIN, HUMAN_BLOCK_MAX);
      this.blockPending = true;
    }
  }

  async waitQuota(
    attempt: number,
    signal?: AbortSignal,
    onWait?: (wait: MassWait) => void,
  ): Promise<void> {
    const index = Math.min(attempt, MASS_QUOTA_BACKOFF_MS.length - 1);
    const waitMs = MASS_QUOTA_BACKOFF_MS[index];
    onWait?.({ type: 'quota', endsAt: Date.now() + waitMs });
    await delay(waitMs, signal);
  }
}

async function withMassRetry<T>(
  fn: () => Promise<T>,
  pacer: Pacer,
  signal?: AbortSignal,
  onWait?: (wait: MassWait) => void,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MASS_RETRY_ATTEMPTS; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof DOMException) throw error;
      if (!(error instanceof TrendsError)) throw error;
      lastError = error;
      if (error.kind === 'empty' || error.kind === 'bad_request') throw error;
      if (error.kind === 'quota') {
        await pacer.waitQuota(attempt, signal, onWait);
      } else {
        await delay(RETRY_BASE_MS * 2 ** attempt + Math.random() * 400, signal);
      }
    }
  }
  throw lastError;
}

interface KeywordCollection {
  top: RankedKeyword[];
  rising: RankedKeyword[];
  topics: string[];
}

async function collectFromKeyword(
  keyword: string,
  geo: string,
  timeframe: string,
  tz: number,
  pacer: Pacer,
  signal: AbortSignal | undefined,
  onWait?: (wait: MassWait) => void,
): Promise<KeywordCollection> {
  const collection: KeywordCollection = { top: [], rising: [], topics: [] };

  await pacer.pace(signal, onWait);
  const widgets = await withMassRetry(
    () => fetchWidgets([keyword], geo, timeframe, tz, signal),
    pacer,
    signal,
    onWait,
  );

  const relatedWidget = widgets.find((widget) => widget.id?.startsWith('RELATED_QUERIES'));
  if (relatedWidget) {
    try {
      await pacer.pace(signal, onWait);
      const relatedData = await withMassRetry(
        () => fetchWidgetData('/api/widgetdata/relatedsearches', relatedWidget, tz, signal),
        pacer,
        signal,
        onWait,
      );
      const rankedList: { rankedKeyword: RankedKeyword[] }[] =
        relatedData?.default?.rankedList ?? [];
      collection.top = rankedList[0]?.rankedKeyword ?? [];
      collection.rising = rankedList[1]?.rankedKeyword ?? [];
    } catch (error) {
      if (error instanceof DOMException) throw error;
      if (error instanceof TrendsError && error.kind === 'quota') throw error;
    }
  }

  try {
    await pacer.pace(signal, onWait);
    collection.topics = await withMassRetry(
      () => fetchAutocomplete(keyword, signal),
      pacer,
      signal,
      onWait,
    );
  } catch (error) {
    if (error instanceof DOMException) throw error;
    if (error instanceof TrendsError && error.kind === 'quota') throw error;
  }

  return collection;
}

export async function expandPool(params: {
  seed: string;
  target: number;
  country: string;
  period: string;
  pacer: Pacer;
  signal?: AbortSignal;
  onProgress?: (progress: ExpandPoolProgress) => void;
}): Promise<ExpandPoolResult> {
  const { seed, target, country, period, pacer, signal, onProgress } = params;
  const tz = new Date().getTimezoneOffset();
  const geo = country === 'GLOBAL' ? '' : country;
  const timeframe = PERIOD_TIMEFRAMES[period] ?? 'today 1-m';

  await warmUpCookie(signal);

  const pool = new Map<string, MassCandidate>();
  const add = (
    text: string | undefined,
    source: MassCandidateSource,
    growth?: string,
  ): string | null => {
    const value = text?.trim();
    if (!value) return null;
    const key = normalizeText(value);
    if (!key || pool.has(key)) return null;
    pool.set(key, {
      text: value,
      source,
      growth: source === 'rising' ? growth : undefined,
      isHot: source === 'rising',
    });
    return value;
  };

  const report = (currentSeed: string, phase: 'expand' | 'wait', wait?: MassWait) =>
    onProgress?.({
      phase,
      found: pool.size,
      target,
      expanded,
      currentSeed,
      wait,
    });

  const seedText = seed.trim();
  add(seedText, 'seed');
  const queue: string[] = [seedText];
  const budget = Math.min(
    MASS_MAX_POOL_EXPANSIONS,
    Math.ceil(target / 10) + 5,
  );

  let expanded = 0;
  let exhausted = false;
  let currentSeed = seedText;

  while (pool.size < target && queue.length > 0 && expanded < budget) {
    currentSeed = queue.shift() as string;
    try {
      const collection = await collectFromKeyword(
        currentSeed,
        geo,
        timeframe,
        tz,
        pacer,
        signal,
        (wait) => report(currentSeed, 'wait', wait),
      );

      collection.top.forEach((item) => {
        const added = add(item.query, 'top');
        if (added) queue.push(added);
      });
      collection.rising.forEach((item) => {
        const added = add(item.query, 'rising', item.formattedValue);
        if (added) queue.push(added);
      });
      collection.topics.forEach((title) => {
        const added = add(title, 'autocomplete');
        if (added) queue.push(added);
      });

      expanded++;
      report(currentSeed, 'expand');
    } catch (error) {
      if (error instanceof DOMException) throw error;
      if (error instanceof TrendsError && error.kind === 'quota') {
        exhausted = true;
        break;
      }
      if (
        error instanceof TrendsError &&
        (error.kind === 'bad_request' || error.kind === 'empty')
      ) {
        expanded++;
        continue;
      }
      throw error;
    }
  }

  return {
    candidates: [...pool.values()].slice(0, target),
    reached: pool.size >= target,
    exhausted,
    expanded,
  };
}

export async function fetchMassSeries(params: {
  keywords: string[];
  country: string;
  period: string;
  pacer: Pacer;
  signal?: AbortSignal;
  onProgress?: (progress: MassFetchProgress) => void;
}): Promise<MassFetchOutcome> {
  const { keywords, country, period, pacer, signal, onProgress } = params;
  const tz = new Date().getTimezoneOffset();
  const geo = country === 'GLOBAL' ? '' : country;
  const timeframe = PERIOD_TIMEFRAMES[period] ?? 'today 1-m';
  const total = keywords.length;

  const results: MassSeriesResult[] = [];
  const skipped: string[] = [];
  let done = 0;
  let resumeIndex = 0;

  const reportFetch = (current: string) =>
    onProgress?.({ phase: 'fetch', done, total, current });
  const reporterFor =
    (current: string) => (wait: MassWait) =>
      onProgress?.({ phase: 'wait', done, total, current, wait });

  await warmUpCookie(signal);

  try {
    for (
      let ci = 0;
      ci * MASS_CHUNK_SIZE < keywords.length;
      ci++
    ) {
      const chunkStart = ci * MASS_CHUNK_SIZE;
      const chunk = keywords.slice(chunkStart, chunkStart + MASS_CHUNK_SIZE);
      resumeIndex = chunkStart;
      const chunkLabel =
        chunk.length > 1 ? `${chunk[0]} +${chunk.length - 1}` : chunk[0];
      const onWait = reporterFor(chunkLabel);

      let widgets: Widget[];
      try {
        await pacer.pace(signal, onWait);
        widgets = await withMassRetry(
          () => fetchWidgets(chunk, geo, timeframe, tz, signal),
          pacer,
          signal,
          onWait,
        );
      } catch (error) {
        if (
          error instanceof TrendsError &&
          (error.kind === 'bad_request' || error.kind === 'empty')
        ) {
          skipped.push(...chunk);
          done += chunk.length;
          resumeIndex = chunkStart + chunk.length;
          reportFetch(chunkLabel);
          continue;
        }
        throw error;
      }

      const timeseries = widgets.find((widget) => widget.id === 'TIMESERIES');
      if (!timeseries) {
        skipped.push(...chunk);
        done += chunk.length;
        resumeIndex = chunkStart + chunk.length;
        reportFetch(chunkLabel);
        continue;
      }

      let raw: RawTimelinePoint[] | undefined;
      try {
        await pacer.pace(signal, onWait);
        const timelineData = await withMassRetry(
          () => fetchWidgetData('/api/widgetdata/multiline', timeseries, tz, signal),
          pacer,
          signal,
          onWait,
        );
        raw = timelineData?.default?.timelineData;
      } catch (error) {
        if (
          error instanceof TrendsError &&
          (error.kind === 'bad_request' || error.kind === 'empty')
        ) {
          skipped.push(...chunk);
          done += chunk.length;
          resumeIndex = chunkStart + chunk.length;
          reportFetch(chunkLabel);
          continue;
        }
        throw error;
      }

      if (!Array.isArray(raw) || raw.length === 0) {
        skipped.push(...chunk);
        done += chunk.length;
        resumeIndex = chunkStart + chunk.length;
        reportFetch(chunkLabel);
        continue;
      }

      const maxValueLength = raw.reduce(
        (max, point) =>
          Math.max(max, Array.isArray(point.value) ? point.value.length : 0),
        0,
      );

      if (maxValueLength >= chunk.length) {
        chunk.forEach((kw, index) => {
          results.push({ keyword: kw, timeline: formatTimeline(raw as RawTimelinePoint[], period, index) });
          done++;
        });
        resumeIndex = chunkStart + chunk.length;
        reportFetch(chunk[chunk.length - 1]);
        continue;
      }

      // Fallback: Google devolveu série única por request — busca keyword a keyword
      for (let i = 0; i < chunk.length; i++) {
        const kw = chunk[i];
        try {
          await pacer.pace(signal, reporterFor(kw));
          const singleWidgets = await withMassRetry(
            () => fetchWidgets([kw], geo, timeframe, tz, signal),
            pacer,
            signal,
            reporterFor(kw),
          );
          const singleTs = singleWidgets.find((widget) => widget.id === 'TIMESERIES');
          if (!singleTs) throw new TrendsError('empty', 'sem widget TIMESERIES');

          await pacer.pace(signal, reporterFor(kw));
          const singleData = await withMassRetry(
            () => fetchWidgetData('/api/widgetdata/multiline', singleTs, tz, signal),
            pacer,
            signal,
            reporterFor(kw),
          );
          const singleRaw: RawTimelinePoint[] | undefined =
            singleData?.default?.timelineData;
          if (Array.isArray(singleRaw) && singleRaw.length > 0) {
            results.push({ keyword: kw, timeline: formatTimeline(singleRaw, period, 0) });
          } else {
            skipped.push(kw);
          }
        } catch (error) {
          if (
            error instanceof TrendsError &&
            (error.kind === 'bad_request' || error.kind === 'empty')
          ) {
            skipped.push(kw);
          } else {
            throw error;
          }
        }
        done++;
        resumeIndex = chunkStart + i + 1;
        reportFetch(kw);
      }
    }
  } catch (error) {
    if (error instanceof DOMException) throw error;
    if (error instanceof TrendsError && error.kind === 'quota') {
      // Cota esgotada mesmo após backoff: entrega parcial + pendências
      return { results, remaining: keywords.slice(resumeIndex), skipped };
    }
    throw error;
  }

  return { results, remaining: [], skipped };
}

// ---------------------------------------------------------------------------
// "Sugerir termos de pesquisa" — consultas relacionadas (top + rising).
// Implementado com o fluxo clássico /api/explore → /api/widgetdata/relatedsearches
// (ver fetchSuggestTerms). A variante via rpcids=fXqlme da UI nova exigia um
// token de atestation reCAPTCHA gerado na origem e um clique na página real
// (antiga suggestTab.ts) — frágil e bloqueada com frequência; descartada.
// ---------------------------------------------------------------------------

const SUGGEST_BREAKOUT = 5000;

// Período da extensão → preset aceito pela rota /explore da UI nova (o mapa
// interno _.XB do TrendsUi: 1=now 1-h … 7=today 1-y … 9=all). Atenção: a UI
// nova chama 12 meses de "today 1-y", enquanto a API clássica do Trends usa
// "today 12-m" (ver PERIOD_TIMEFRAMES) — o valor desconhecido cai no default
// de 12 meses, mas usamos o nome exato para bater na conferência abaixo.
export const UI_TIMEFRAMES: Record<string, string> = {
  '1d': 'now 1-d',
  '7d': 'now 7-d',
  '30d': 'today 1-m',
  '90d': 'today 3-m',
  '12m': 'today 1-y',
  '5y': 'today 5-y',
  all: 'all',
};

// Enum equivalente no payload do fXqlme (campo de período do comparisonItem).
export const UI_TIME_ENUM: Record<string, number> = {
  '1d': 3,
  '7d': 4,
  '30d': 5,
  '90d': 6,
  '12m': 7,
  '5y': 8,
  all: 9,
};

// Rótulos legíveis dos enums, para a nota "o Google aplicou X".
export const UI_TIME_LABEL: Record<number, string> = {
  0: '—',
  1: 'última hora',
  2: 'últimas 4 horas',
  3: 'últimas 24 horas',
  4: 'últimos 7 dias',
  5: 'últimos 30 dias',
  6: 'últimos 3 meses',
  7: 'últimos 12 meses',
  8: 'últimos 5 anos',
  9: 'todo o período',
  10: 'intervalo personalizado',
};

export interface SuggestItem {
  text: string;
  interest: number;
  change: number;
  isBreakout: boolean;
}

export interface SuggestResult {
  frequent: SuggestItem[];
  rising: SuggestItem[];
  /** Parâmetros que a página do Trends confirmou ter enviado (quando legíveis). */
  applied?: {
    geo: string;
    keyword: string;
    time: number;
  };
}

// Converte o rankedKeyword de /api/widgetdata/relatedsearches em SuggestItem.
// Top (frequent): value[0] = interesse relativo 0–100, sem variação.
// Rising: value[0] = crescimento % (breakout costuma vir como 12500, ou
// formattedValue "Breakout"). O relatedsearches não traz volume separado para
// rising, então a barra de "interesse" usa o crescimento limitado a 100.
function mapRanked(items: RankedKeyword[], mode: 'rising' | 'frequent'): SuggestItem[] {
  return items
    .map((item) => {
      const text = item.query?.trim();
      if (!text) return null;
      const raw = Array.isArray(item.value) ? Number(item.value[0]) || 0 : 0;
      if (mode === 'rising') {
        const isBreakout =
          /breakout/i.test(item.formattedValue ?? '') || raw >= SUGGEST_BREAKOUT;
        return { text, interest: Math.min(raw, 100), change: raw, isBreakout };
      }
      return { text, interest: raw, change: 0, isBreakout: false };
    })
    .filter((item): item is SuggestItem => item !== null);
}

export async function fetchSuggestTerms(params: {
  term: string;
  country: string;
  period: string;
  signal?: AbortSignal;
}): Promise<SuggestResult> {
  const { term, country, period, signal } = params;
  const geo = country === 'GLOBAL' ? '' : country;
  const timeframe = PERIOD_TIMEFRAMES[period] ?? 'today 1-m';
  const tz = new Date().getTimezoneOffset();

  // Mesmo fluxo de 2 passos que o resto da extensão já usa (e que todos os
  // wrappers não-oficiais usam — pytrends etc.): /api/explore devolve os
  // widgets, incluindo o slot RELATED_QUERIES, e /api/widgetdata/relatedsearches
  // traz as consultas frequentes (top) + em alta (rising). Diferente do
  // "Sugerir termos" (rpcids=fXqlme) da UI nova, este caminho NÃO exige token
  // de atestation reCAPTCHA, não abre aba nem depende de clique/sorte de UI —
  // é o alvo estável do Google Trends.
  await warmUpCookie(signal);
  const widgets = await withRetry(
    () => fetchWidgets([term], geo, timeframe, tz, signal),
    signal,
  );
  const relatedWidget = widgets.find((widget) => widget.id?.startsWith('RELATED_QUERIES'));
  if (!relatedWidget) {
    throw new TrendsError('empty', 'sem widget de consultas relacionadas');
  }

  await delay(REQUEST_GAP_MS, signal);
  const data = await withRetry(
    () => fetchWidgetData('/api/widgetdata/relatedsearches', relatedWidget, tz, signal),
    signal,
  );

  const rankedList: { rankedKeyword: RankedKeyword[] }[] = data?.default?.rankedList ?? [];
  const frequent = mapRanked(rankedList[0]?.rankedKeyword ?? [], 'frequent');
  const rising = mapRanked(rankedList[1]?.rankedKeyword ?? [], 'rising');
  if (frequent.length === 0 && rising.length === 0) {
    throw new TrendsError('empty', 'sem consultas no Google Trends');
  }

  return { frequent, rising };
}


function timelineFromBackend(data: any): TimelinePoint[] {
  const raw = data?.timeline?.default?.timelineData || data?.default?.timelineData || data?.timeline || [];
  if (!Array.isArray(raw)) return [];
  return raw.map((p: any) => {
    const date = p?.formattedTime || p?.time || p?.date || '';
    const value = Array.isArray(p?.value) ? Number(p.value[0] ?? 0) : Number(p?.value ?? 0);
    return { month: String(date), value: Number.isFinite(value) ? value : 0 };
  });
}

function relatedFromBackend(data: any): { related: RelatedItem[]; relatedQueries: string[] } {
  const rel = data?.related || data?.relatedQueries || [];
  const items: any[] = Array.isArray(rel) ? rel : (rel?.default?.rankedList || []);
  const flat: RelatedItem[] = [];
  const strings: string[] = [];
  const push = (q: any, hot=false) => {
    const text = typeof q === 'string' ? q : (q?.query || q?.title || q?.text || '').trim();
    if (!text) return;
    strings.push(text);
    flat.push({ text, growth: q?.formattedValue || q?.growth, isHot: hot || /breakout/i.test(q?.formattedValue||'') });
  };
  if (Array.isArray(items) && items.length && Array.isArray(items[0]?.rankedKeyword)) {
    (items[0].rankedKeyword||[]).forEach((q:any)=>push(q,false));
    (items[1]?.rankedKeyword||[]).forEach((q:any)=>push(q,true));
  } else {
    items.forEach((q:any)=>push(q, !!q?.isHot));
  }
  const seen = new Set<string>();
  const dedup = flat.filter(i=>{ const k=i.text.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; });
  return { related: dedup, relatedQueries: Array.from(new Set(strings)) };
}

export async function searchTrends(params: SearchParams): Promise<SearchResults> {
  const cfg = getBackendConfig();
  if (!cfg.enabled) return searchTrendsDirect(params);
  const { keywords, country, period } = params;
  const terms = keywords.map(k=>k.trim()).filter(Boolean);
  const primary = terms[0];
  const timelineResp = await backendGet<any>('/api/trends/explore', { keywords: terms.join(','), geo: country, period });
  const timeline = timelineFromBackend(timelineResp);
  const relatedResp = await backendGet<any>('/api/trends/related', { keywords: primary, geo: country, period }).catch(()=>null);
  const relParsed = relatedFromBackend(relatedResp);
  const series: SearchSeries[] = terms.map((k, idx) => ({ keyword: k, timeline: idx===0 ? timeline : timeline, related: idx===0 ? relParsed.related : [], relatedQueries: idx===0 ? relParsed.relatedQueries : [] }));
  return { timeline, series, related: relParsed.related, relatedQueries: relParsed.relatedQueries, skipped: [] };
}
