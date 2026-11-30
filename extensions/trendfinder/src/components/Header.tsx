import React from 'react';
import { TrendingUp, Settings, HelpCircle, Sun, Moon } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onOpenHelp,
  isDarkMode,
  onToggleTheme,
}) => {
  return (
    <header className="px-3.5 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between">
      {/* Brand logo & title */}
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-xs">
          <TrendingUp size={14} className="stroke-[2.5]" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
            TrendFinder
          </h1>
          <span className="text-[9px] font-mono px-1 py-0.2 rounded font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            PRO
          </span>
        </div>
      </div>

      {/* Right actions: Theme toggle, Help, Settings */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDarkMode ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Ajuda e Guia de Uso"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <HelpCircle size={15} />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Configurações"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
};
