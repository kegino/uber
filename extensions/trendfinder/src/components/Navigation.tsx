import React from 'react';
import { Search, Lightbulb, Clock, Settings } from 'lucide-react';

export type TabType = 'search' | 'suggest' | 'history' | 'settings';

interface NavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
}) => {
  const tabs: { id: TabType; label: string; icon: React.FC<{ size: number; className?: string }> }[] = [
    { id: 'search', label: 'Pesquisar', icon: Search },
    { id: 'suggest', label: 'Sugestões', icon: Lightbulb },
    { id: 'history', label: 'Histórico', icon: Clock },
    { id: 'settings', label: 'Ajustes', icon: Settings },
  ];

  return (
    <nav className="border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2 py-1.5 sticky bottom-0 z-30">
      <div className="grid grid-cols-4 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'text-emerald-600 font-bold bg-emerald-500/10'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Icon
                size={16}
                className={isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}
              />
              <span className="text-[10px] mt-0.5 tracking-tight font-medium">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
