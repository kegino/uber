import React from 'react';
import { X, HelpCircle, Sparkles, Compass, ShieldCheck } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-2xl border p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <HelpCircle size={15} className="text-emerald-600" />
            <span>Guia da Extensão TrendFinder</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex gap-2">
            <Sparkles size={16} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-white block">
                Score de Oportunidade (0 a 100)
              </strong>
              Índice composto de crescimento, consistência e interesse relativo. Ainda não é calculado: a fonte de dados do Google Trends ainda não foi conectada.
            </div>
          </div>

          <div className="flex gap-2">
            <Compass size={16} className="text-sky-500 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-white block">
                Side Panel do Chrome
              </strong>
              Projetado sob medida para a barra lateral do Google Chrome (largura de 380px a 430px), sem scroll horizontal.
            </div>
          </div>

          <div className="flex gap-2">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-900 dark:text-white block">
                Interface Pronta para Conexão
              </strong>
              Layout 100% visual com arquitetura modular desacoplada para posterior injeção da API do Google Trends.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-lg text-xs font-bold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors cursor-pointer mt-2"
        >
          Entendi
        </button>
      </div>
    </div>
  );
};
