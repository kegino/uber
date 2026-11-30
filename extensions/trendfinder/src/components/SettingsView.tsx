import React from 'react';
import { Settings, Moon, Globe, Calendar, ListFilter, Sparkles, Shield } from 'lucide-react';
import { COUNTRIES, PERIODS } from '../constants';
import { UserSettings } from '../lib/settings';

interface SettingsViewProps {
  currentTheme: 'dark' | 'light' | 'system';
  onThemeChange: (theme: 'dark' | 'light' | 'system') => void;
  settings: UserSettings;
  onSettingsChange: (patch: Partial<UserSettings>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentTheme,
  onThemeChange,
  settings,
  onSettingsChange,
}) => {
  return (
    <div className="space-y-3.5 animate-in fade-in duration-200 pb-4">
      {/* Header */}
      <div className="flex items-center gap-1.5 px-1">
        <Settings size={15} className="text-emerald-600" />
        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 tracking-tight">
          Configurações da Extensão
        </h3>
      </div>

      <div className="rounded-xl border divide-y divide-slate-100 dark:divide-slate-800/80 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
        {/* Aparência */}
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Moon size={14} className="text-purple-500" />
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Aparência
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300">
                Tema de cores da interface
              </span>
            </div>
          </div>
          <select
            value={currentTheme}
            onChange={(e) =>
              onThemeChange(e.target.value as 'dark' | 'light' | 'system')
            }
            className="text-xs rounded-lg px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="system">Sistema</option>
            <option value="dark">Modo Escuro</option>
            <option value="light">Modo Claro</option>
          </select>
        </div>

        {/* País padrão */}
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe size={14} className="text-sky-500" />
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                País padrão
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300">
                Região geográfica pré-selecionada
              </span>
            </div>
          </div>
          <select
            value={settings.defaultCountry}
            onChange={(e) => onSettingsChange({ defaultCountry: e.target.value })}
            className="text-xs rounded-lg px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Período padrão */}
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-amber-500" />
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Período padrão
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300">
                Intervalo de tempo analisado
              </span>
            </div>
          </div>
          <select
            value={settings.defaultPeriod}
            onChange={(e) => onSettingsChange({ defaultPeriod: e.target.value })}
            className="text-xs rounded-lg px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Resultados por página */}
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListFilter size={14} className="text-teal-600" />
            <div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Resultados por página
              </span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300">
                Itens por painel na aba Sugestões
              </span>
            </div>
          </div>
          <select
            value={String(settings.resultsPerPage)}
            onChange={(e) => onSettingsChange({ resultsPerPage: Number(e.target.value) })}
            className="text-xs rounded-lg px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
        </div>

        {/* Mostrar gráficos */}
        <div className="p-3 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
              Mostrar gráficos
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-300">
              Exibir tendências visuais nos cards
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSettingsChange({ showCharts: !settings.showCharts })}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              settings.showCharts ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                settings.showCharts ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Mostrar Score */}
        <div className="p-3 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
              Mostrar Score
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-300">
              Exibir pontuação de oportunidade (0-100)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSettingsChange({ showScore: !settings.showScore })}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              settings.showScore ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                settings.showScore ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Backend Uber */}
      <div className="rounded-xl border divide-y divide-slate-100 dark:divide-slate-800/80 bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="p-3 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Usar backend Uber</span>
            <span className="text-[10px] text-slate-600 dark:text-slate-300">Consulta endpoints Google Trends via API Uber</span>
          </div>
          <button type="button" onClick={() => onSettingsChange({ useBackend: !settings.useBackend })} className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${settings.useBackend ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.useBackend ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
        <div className="p-3 space-y-2">
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">URL do backend</label>
            <input value={settings.backendUrl || ''} onChange={(e) => onSettingsChange({ backendUrl: e.target.value })} placeholder="https://uber.connectword.online" className="w-full text-xs rounded-lg px-2.5 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">API key (x-uber-key)</label>
            <input value={settings.backendApiKey || ''} onChange={(e) => onSettingsChange({ backendApiKey: e.target.value })} placeholder="Opcional" className="w-full text-xs rounded-lg px-2.5 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl border bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-center space-y-1">
        <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
          <Shield size={12} className="text-emerald-600" />
          TrendFinder + Uber
        </div>
        <div className="text-[10px] text-slate-600 dark:text-slate-300">v1.3.0 · Google Trends endpoints via Uber</div>
        <div className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium">/api/trends/explore · related · regions · suggest · trending</div>
      </div>
    </div>
  );
};