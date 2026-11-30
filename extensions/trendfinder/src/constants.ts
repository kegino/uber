export const COUNTRIES = [
  { code: 'GLOBAL', name: 'Mundial', flag: '🌍' },
  { code: 'ZA', name: 'África do Sul', flag: '🇿🇦' },
  { code: 'DE', name: 'Alemanha', flag: '🇩🇪' },
  { code: 'SA', name: 'Arábia Saudita', flag: '🇸🇦' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'AU', name: 'Austrália', flag: '🇦🇺' },
  { code: 'AT', name: 'Áustria', flag: '🇦🇹' },
  { code: 'BE', name: 'Bélgica', flag: '🇧🇪' },
  { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
  { code: 'CA', name: 'Canadá', flag: '🇨🇦' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱' },
  { code: 'CO', name: 'Colômbia', flag: '🇨🇴' },
  { code: 'KR', name: 'Coreia do Sul', flag: '🇰🇷' },
  { code: 'DK', name: 'Dinamarca', flag: '🇩🇰' },
  { code: 'EG', name: 'Egito', flag: '🇪🇬' },
  { code: 'AE', name: 'Emirados Árabes Unidos', flag: '🇦🇪' },
  { code: 'ES', name: 'Espanha', flag: '🇪🇸' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸' },
  { code: 'PH', name: 'Filipinas', flag: '🇵🇭' },
  { code: 'FI', name: 'Finlândia', flag: '🇫🇮' },
  { code: 'FR', name: 'França', flag: '🇫🇷' },
  { code: 'GR', name: 'Grécia', flag: '🇬🇷' },
  { code: 'IN', name: 'Índia', flag: '🇮🇳' },
  { code: 'ID', name: 'Indonésia', flag: '🇮🇩' },
  { code: 'IE', name: 'Irlanda', flag: '🇮🇪' },
  { code: 'IT', name: 'Itália', flag: '🇮🇹' },
  { code: 'JP', name: 'Japão', flag: '🇯🇵' },
  { code: 'MY', name: 'Malásia', flag: '🇲🇾' },
  { code: 'MX', name: 'México', flag: '🇲🇽' },
  { code: 'NG', name: 'Nigéria', flag: '🇳🇬' },
  { code: 'NO', name: 'Noruega', flag: '🇳🇴' },
  { code: 'NZ', name: 'Nova Zelândia', flag: '🇳🇿' },
  { code: 'NL', name: 'Países Baixos', flag: '🇳🇱' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪' },
  { code: 'PL', name: 'Polônia', flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'GB', name: 'Reino Unido', flag: '🇬🇧' },
  { code: 'CZ', name: 'República Tcheca', flag: '🇨🇿' },
  { code: 'RO', name: 'Romênia', flag: '🇷🇴' },
  { code: 'SE', name: 'Suécia', flag: '🇸🇪' },
  { code: 'CH', name: 'Suíça', flag: '🇨🇭' },
  { code: 'TH', name: 'Tailândia', flag: '🇹🇭' },
  { code: 'TR', name: 'Turquia', flag: '🇹🇷' },
  { code: 'UA', name: 'Ucrânia', flag: '🇺🇦' },
  { code: 'VN', name: 'Vietnã', flag: '🇻🇳' },
];

export const PERIODS = [
  { value: '1d', label: 'Últimas 24 horas' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: '90d', label: 'Últimos 3 meses' },
  { value: '12m', label: 'Últimos 12 meses' },
  { value: '5y', label: 'Últimos 5 anos' },
  { value: 'all', label: 'Todo o período (desde 2004)' },
];

// Coordenadas fixas para as séries do gráfico (comparação de palavras).
// Ordem = ordem de entrada das palavras na busca, para card e linha
// conversarem sempre pela mesma cor.
export const SERIES_COLORS = [
  '#10b981',
  '#0ea5e9',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
];

export const MAX_COMPARE_KEYWORDS = 5;

export const TOOLTIPS = {
  relativeInterest:
    'Interesse relativo é um índice de 0 a 100 baseado no pico de buscas no período selecionado.',
  score:
    'O Score de oportunidade avalia o potencial de tráfego, consistência e velocidade de crescimento (0 a 100).',
  growth:
    'Crescimento percentual da busca nos últimos meses em comparação com o período anterior.',
  consistency:
    'Mede a regularidade e estabilidade do volume de buscas, descartando picos artificiais.',
};
