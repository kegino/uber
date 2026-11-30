export interface KeywordMetric {
  id: string;
  keyword: string;
  rank: number;
  score: number;
  growth: number;
  relativeInterest: number;
  trend: 'Alta' | 'Foguete' | 'Estável' | 'Queda';
  consistency: 'Excelente' | 'Boa' | 'Média' | 'Baixa';
  category?: string;
  monthlyData: { month: string; value: number }[];
  relatedQueries: string[];
}
