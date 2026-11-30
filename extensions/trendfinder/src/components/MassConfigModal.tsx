import React, { useState } from 'react';
import { X, Wand2, Sparkles, Lightbulb, Hash, Type } from 'lucide-react';
import {
  MASS_MIN_TARGET,
  MASS_MAX_TARGET,
  MASS_TARGET_STEP,
  MASS_DEFAULT_TARGET,
} from '../lib/trends';

interface MassConfigModalProps {
  seed: string;
  onStart: (target: number, seed: string) => void;
  onClose: () => void;
}

const PRESETS = [100, 150, 200, 300];

const clampTarget = (value: number): number => {
  const rounded = Math.round(value / MASS_TARGET_STEP) * MASS_TARGET_STEP;
  return Math.min(MASS_MAX_TARGET, Math.max(MASS_MIN_TARGET, rounded));
};

export const MassConfigModal: React.FC<MassConfigModalProps> = ({
  seed,
  onStart,
  onClose,
}) => {
  const [target, setTarget] = useState(MASS_DEFAULT_TARGET);
  const [central, setCentral] = useState(seed);

  const safeTarget = clampTarget(target);
  const canStart = central.trim().length > 0;

  // Estimativa: expansão ≈ 3 req/expansão (até 60) + análise 2 req/lote de 5;
  // ~10s/req no ritmo humanizado (gaps sorteados + cooldowns de 60-120s)
  const expansions = Math.min(60, Math.ceil(safeTarget / 10) + 5);
  const discoveryRequests = expansions * 3;
  const analysisRequests = Math.ceil(safeTarget / 5) * 2;
  const totalRequests = discoveryRequests + analysisRequests;
  const totalMinutes = Math.max(1, Math.round((totalRequests * 10) / 60));

  const handleStart = () => {
    if (!canStart) return;
    onStart(safeTarget, central.trim());
  };

  const handleTargetText = (text: string) => {
    const parsed = Number.parseInt(text, 10);
    if (Number.isNaN(parsed)) {
      setTarget(MASS_MIN_TARGET);
      return;
    }
    setTarget(parsed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-sm rounded-2xl border p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white min-w-0">
            <Wand2 size={15} className="text-emerald-600 shrink-0" />
            <span className="truncate">Análise em massa</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <Type size={11} />
            Palavra central
          </label>
          <input
            type="text"
            value={central}
            onChange={(event) => setCentral(event.target.value)}
            placeholder="Ex.: criar site"
            className="w-full px-2.5 py-2 rounded-lg border text-xs font-medium bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <Hash size={11} />
            Quantidade de keywords
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={MASS_MIN_TARGET}
              max={MASS_MAX_TARGET}
              step={MASS_TARGET_STEP}
              value={Number.isNaN(target) ? '' : target}
              onChange={(event) => handleTargetText(event.target.value)}
              onBlur={() => setTarget(clampTarget(target))}
              className="w-20 px-2.5 py-2 rounded-lg border text-xs font-bold bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <input
              type="range"
              min={MASS_MIN_TARGET}
              max={MASS_MAX_TARGET}
              step={MASS_TARGET_STEP}
              value={safeTarget}
              onChange={(event) => setTarget(Number(event.target.value))}
              className="flex-1 accent-emerald-600 cursor-pointer"
            />
            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 w-12 text-right">
              {safeTarget}
            </span>
          </div>
          <div className="flex gap-1.5">
            {PRESETS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTarget(value)}
                className={`flex-1 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                  safeTarget === value
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-50/60 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 border-slate-200/60 dark:border-slate-800/70 text-slate-600 dark:text-slate-300'
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 dark:text-slate-300">
            De {MASS_MIN_TARGET} a {MASS_MAX_TARGET}, passo {MASS_TARGET_STEP}.
          </p>
        </div>

        <p className="text-[10px] text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
          <Lightbulb size={12} className="text-amber-500 shrink-0 mt-0.5" />
          Estimativa: ~{totalRequests} requests ao Google (expansão em cascata + séries de
          5 em 5) · ~{totalMinutes} min em ritmo humanizado (pausas de 60–120s). Em caso
          de cota esgotada, a análise para e você pode continuar depois.
        </p>

        <button
          type="button"
          onClick={handleStart}
          disabled={!canStart}
          className="w-full py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Sparkles size={13} />
          Iniciar com {safeTarget} keywords
        </button>
      </div>
    </div>
  );
};
