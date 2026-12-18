import React from 'react';
import { SlidersHorizontal, Users, Wallet, X } from 'lucide-react';
import { getComfortLabel, formatChf } from '../domain/budgetEngine';

interface BudgetControlBarProps {
  comfortLevel: number;
  onComfortChange: (val: number) => void;
  travelers: number;
  onTravelersChange: (val: number) => void;
  fixedBudgetChf: number | null;
  onFixedBudgetChange: (val: number | null) => void;
  compact?: boolean;
}

const BUDGET_PRESETS = [1500, 2500, 4000, 6000];

export const BudgetControlBar: React.FC<BudgetControlBarProps> = ({
  comfortLevel,
  onComfortChange,
  travelers,
  onTravelersChange,
  fixedBudgetChf,
  onFixedBudgetChange,
  compact = false,
}) => {
  const vehicles = Math.ceil(travelers / 4);
  const groupHint =
    travelers === 1
      ? 'Alleinreisend: Roadtrips ~20–35% teurer p. P.'
      : travelers === 2
      ? 'Basis-Richtwert zu zweit (1 Zimmer / 1 Auto)'
      : `${travelers} Pers.: Fixkosten geteilt (${vehicles} ${vehicles === 1 ? 'Auto' : 'Autos'})`;

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
        {/* Continuous Comfort Slider */}
        <div className="lg:col-span-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <SlidersHorizontal className="h-4 w-4 text-teal-600" />
              Reisestil & Budget-Regler
            </label>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
              {getComfortLabel(comfortLevel)} ({comfortLevel}%)
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={comfortLevel}
            onChange={(e) => onComfortChange(Number(e.target.value))}
            className="budget-slider w-full cursor-pointer"
            aria-label="Komfort- und Budget-Regler"
          />
          <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-500">
            <button
              type="button"
              onClick={() => onComfortChange(10)}
              className="hover:text-teal-700"
            >
              Sparsam
            </button>
            <button
              type="button"
              onClick={() => onComfortChange(50)}
              className="hover:text-teal-700"
            >
              Mittelklasse
            </button>
            <button
              type="button"
              onClick={() => onComfortChange(95)}
              className="hover:text-teal-700"
            >
              Komfort / Luxus
            </button>
          </div>
        </div>

        {/* Group Size Selector (1-8) */}
        <div className="lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Users className="h-4 w-4 text-teal-600" />
              Gruppe
            </span>
            <span className="text-xs font-medium text-slate-500">
              {travelers} {travelers === 1 ? 'Person' : 'Personen'}
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onTravelersChange(n)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  travelers === n
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{groupHint}</p>
        </div>

        {/* Fixed Budget Filter (CHF) */}
        <div className="lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Wallet className="h-4 w-4 text-teal-600" />
              Maximalbudget p. P. (CHF)
            </label>
            {fixedBudgetChf !== null && (
              <button
                type="button"
                onClick={() => onFixedBudgetChange(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600"
              >
                <X className="h-3.5 w-3.5" /> Zurücksetzen
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                min={300}
                max={20000}
                step={100}
                placeholder="z. B. 3000"
                value={fixedBudgetChf ?? ''}
                onChange={(e) => {
                  const v = e.target.value;
                  onFixedBudgetChange(v === '' ? null : Math.max(0, Number(v)));
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 pr-12 text-sm font-semibold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                CHF
              </span>
            </div>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {BUDGET_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onFixedBudgetChange(fixedBudgetChf === preset ? null : preset)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                  fixedBudgetChf === preset
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ≤ {formatChf(preset)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
