// Quebra do campo de busca em palavras comparáveis.
// Vive fora de App.tsx para componentes (SearchBar) usarem a MESMA regra que
// a busca aplica — senão o chip mostrado difere do que é enviado.

import { MAX_COMPARE_KEYWORDS } from '../constants';

/**
 * Separa por vírgula/ponto-e-vírgula/quebra de linha, remove vazias e
 * duplicadas (case-insensitive) e respeita o limite de comparação do Trends.
 */
export const parseKeywords = (raw: string): string[] => {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const part of raw.split(/[,;\n]+/)) {
    const value = part.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(value);
    if (list.length >= MAX_COMPARE_KEYWORDS) break;
  }
  return list;
};
