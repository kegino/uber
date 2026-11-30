export interface UserSettings {
  defaultCountry: string;
  defaultPeriod: string;
  resultsPerPage: number;
  showCharts: boolean;
  showScore: boolean;
  backendUrl: string;
  backendApiKey: string;
  useBackend: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  defaultCountry: 'BR',
  defaultPeriod: '30d',
  resultsPerPage: 10,
  showCharts: true,
  showScore: true,
  backendUrl: 'https://uber.connectword.online',
  backendApiKey: '',
  useBackend: false,
};

const STORAGE_KEY = 'tf-settings';

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      resultsPerPage: Number(parsed.resultsPerPage) || DEFAULT_SETTINGS.resultsPerPage,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* localStorage indisponível */
  }
}
