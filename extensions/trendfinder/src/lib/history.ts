// Histórico persistente de buscas e sugestões (localStorage 'tf-history',
// mesmo padrão do tf-settings). TTL de 6 horas; itens expirados são removidos
// ao carregar e ao salvar. Máximo de 40 entradas.

import type { KeywordMetric } from '../types';
import type { RelatedItem, SuggestResult } from './trends';

export type HistoryType = 'search' | 'suggest';

export interface HistoryEntry {
  id: string;
  type: HistoryType;
  term: string;
  country: string;
  period?: string;
  timestamp: number;
  search?: {
    /** Métrica principal (primeira palavra) — mantida por compatibilidade. */
    metric: KeywordMetric;
    /** Todas as palavras quando a busca foi uma comparação. */
    metrics?: KeywordMetric[];
    related: RelatedItem[];
  };
  suggest?: SuggestResult;
}

export const HISTORY_TTL_MS = 6 * 60 * 60 * 1000;

const STORAGE_KEY = 'tf-history';
const MAX_ENTRIES = 40;

function isExpired(entry: HistoryEntry): boolean {
  return Date.now() - entry.timestamp > HISTORY_TTL_MS;
}

function isValidEntry(value: unknown): value is HistoryEntry {
  const entry = value as HistoryEntry | null;
  return Boolean(
    entry &&
      typeof entry.id === 'string' &&
      (entry.type === 'search' || entry.type === 'suggest') &&
      typeof entry.term === 'string' &&
      typeof entry.country === 'string' &&
      typeof entry.timestamp === 'number',
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidEntry)
      .filter((entry) => !isExpired(entry))
      .sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* storage cheio/indisponível — silencioso */
  }
}

function entryId(
  type: HistoryType,
  term: string,
  country: string,
  period?: string,
): string {
  return `${type}|${country}|${period ?? ''}|${term.trim().toLowerCase()}`;
}

export function upsertHistory(entry: Omit<HistoryEntry, 'id'>): HistoryEntry[] {
  const id = entryId(entry.type, entry.term, entry.country, entry.period);
  const next: HistoryEntry = { ...entry, id };
  const prev = loadHistory().filter((item) => item.id !== id && !isExpired(item));
  const list = [next, ...prev].slice(0, MAX_ENTRIES);
  saveHistory(list);
  return list;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* silencioso */
  }
}

export function findCachedSearch(
  term: string,
  country: string,
  period: string,
): HistoryEntry | null {
  const id = entryId('search', term, country, period);
  return loadHistory().find((entry) => entry.id === id) ?? null;
}

export function findCachedSuggest(
  term: string,
  country: string,
  period?: string,
): HistoryEntry | null {
  const id = entryId('suggest', term, country, period);
  return loadHistory().find((entry) => entry.id === id) ?? null;
}

export function formatTimeAgo(timestamp: number): string {
  const diffMinutes = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMinutes < 1) return 'agora mesmo';
  if (diffMinutes < 60) return `há ${diffMinutes} min`;
  const hours = Math.floor(diffMinutes / 60);
  return `há ${hours} h`;
}
