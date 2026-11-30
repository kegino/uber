import { KeywordMetric } from '../types';
import { TimelinePoint } from './trends';

export interface MetricInput {
  keyword: string;
  timeline: TimelinePoint[];
  relatedQueries: string[];
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const average = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export function buildKeywordMetric(input: MetricInput): KeywordMetric {
  const values = input.timeline.map((point) => point.value);

  const recentCount = Math.max(1, Math.ceil(values.length / 4));
  const relativeInterest = clamp(
    Math.round(average(values.slice(-recentCount))),
    0,
    100,
  );

  const half = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, half);
  const secondHalf = values.slice(half);
  const first = firstHalf.length > 0 ? average(firstHalf) : 0;
  const second = secondHalf.length > 0 ? average(secondHalf) : 0;
  const growth =
    first > 0 ? Math.round(((second - first) / first) * 100) : second > 0 ? 100 : 0;

  const mean = average(values);
  const variance = average(values.map((value) => (value - mean) ** 2));
  const coefficientOfVariation = mean > 0 ? Math.sqrt(variance) / mean : 1;

  const trend: KeywordMetric['trend'] =
    growth >= 50 ? 'Foguete' : growth >= 12 ? 'Alta' : growth >= -12 ? 'Estável' : 'Queda';

  const consistency: KeywordMetric['consistency'] =
    coefficientOfVariation <= 0.25
      ? 'Excelente'
      : coefficientOfVariation <= 0.45
        ? 'Boa'
        : coefficientOfVariation <= 0.7
          ? 'Média'
          : 'Baixa';

  const consistencyScore = { Excelente: 100, Boa: 75, Média: 50, Baixa: 25 }[consistency];
  const growthScore = clamp(50 + growth, 0, 100);
  const score = clamp(
    Math.round(0.4 * relativeInterest + 0.3 * consistencyScore + 0.3 * growthScore),
    0,
    100,
  );

  return {
    id: `${input.keyword.toLowerCase().replace(/\s+/g, '-')}-${input.timeline.length}`,
    keyword: input.keyword,
    rank: 1,
    score,
    growth,
    relativeInterest,
    trend,
    consistency,
    monthlyData: input.timeline,
    relatedQueries: input.relatedQueries,
  };
}
