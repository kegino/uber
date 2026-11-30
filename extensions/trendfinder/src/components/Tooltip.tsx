import React, { useState } from 'react';
import { Info } from 'lucide-react';

interface TooltipProps {
  content: string;
  children?: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
        onClick={(e) => {
          e.stopPropagation();
          setIsVisible((prev) => !prev);
        }}
        className="text-slate-600 dark:text-slate-300 hover:text-slate-200 transition-colors cursor-help p-0.5 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500"
        aria-label="Mais informações"
      >
        {children || <Info size={13} className="shrink-0" />}
      </button>

      {isVisible && (
        <div
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 p-2.5 text-xs rounded-lg shadow-xl text-left font-normal border transition-all animate-in fade-in zoom-in-95 pointer-events-none bg-slate-900/95 dark:bg-slate-900/95 text-slate-100 border-slate-700/80 backdrop-blur-md"
        >
          {content}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-800" />
        </div>
      )}
    </div>
  );
};
