import React, { useState } from 'react';
import {
  Calendar,
  Plus,
  Trash2,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Share2,
  Settings2,
} from 'lucide-react';
import { AppSettings, Destination, PlannedTrip } from '../types';
import {
  calculateTripBudget,
  formatChf,
  getComfortLabel,
  getSeasonStatus,
} from '../domain/budgetEngine';
import {
  estimateOptimalVacationDays,
  MONTH_NAMES_DE,
  MONTH_SHORT_DE,
  SWISS_CANTONS,
} from '../data/swissHolidays';

interface MultiYearPlannerProps {
  settings: AppSettings;
  destinations: Destination[];
  trips: PlannedTrip[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddTrip: (destId: string, year: number, month: number) => void;
  onUpdateTrip: (updated: PlannedTrip) => void;
  onDeleteTrip: (tripId: string) => void;
  onOpenTripDetail: (trip: PlannedTrip) => void;
  onAddYear: () => void;
  onApplyGlobalStyleToAll: (travelers: number, comfortLevel: number) => void;
  onAddToShortlist: (destId: string, month: number, days: number, variantId?: string) => void;
}

export const MultiYearPlanner: React.FC<MultiYearPlannerProps> = ({
  settings,
  destinations,
  trips,
  onUpdateSettings,
  onAddTrip,
  onUpdateTrip,
  onDeleteTrip,
  onOpenTripDetail,
  onAddYear,
  onApplyGlobalStyleToAll,
  onAddToShortlist,
}) => {
  const [addingYear, setAddingYear] = useState<number | null>(null);
  const [selectedDestId, setSelectedDestId] = useState<string>(destinations[0]?.id ?? '');
  const [selectedMonth, setSelectedMonth] = useState<number>(5);

  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const cantonInfo = SWISS_CANTONS.find((c) => c.code === settings.canton);

  // Compute global KPIs
  let totalAllYearsCost = 0;
  let totalAllYearsVacDays = 0;
  let totalSavedByHolidays = 0;

  const yearSummaries = settings.years.map((year) => {
    const yearTrips = trips
      .filter((t) => t.year === year)
      .sort((a, b) => a.month - b.month);

    let yearCost = 0;
    let yearVacDays = 0;
    let yearSavedDays = 0;

    const enriched = yearTrips.map((trip) => {
      const dest = destMap.get(trip.destinationId);
      if (!dest) return null;
      const budget = calculateTripBudget({
        baseCosts: dest.baseCosts,
        days: trip.days,
        travelers: trip.travelers,
        comfortLevel: trip.comfortLevel,
        month: trip.month,
        variants: dest.variants,
        variantId: trip.variantId,
        seasonMultipliers: dest.seasonMultipliers,
      });
      const vac = estimateOptimalVacationDays(trip.year, trip.month, trip.days, settings.canton);
      const effectiveVacDays =
        trip.manualVacationDays !== null && trip.manualVacationDays !== undefined
          ? trip.manualVacationDays
          : vac.vacationDays;
      const season = getSeasonStatus(trip.month, dest.bestMonths, dest.shoulderMonths);

      yearCost += budget.totalPerPerson;
      yearVacDays += effectiveVacDays;
      yearSavedDays += vac.savedByHolidays;

      return { trip, dest, budget, vac, effectiveVacDays, season };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    totalAllYearsCost += yearCost;
    totalAllYearsVacDays += yearVacDays;
    totalSavedByHolidays += yearSavedDays;

    return { year, enriched, yearCost, yearVacDays, yearSavedDays };
  });

  const avgAnnualCost =
    settings.years.length > 0 ? Math.round(totalAllYearsCost / settings.years.length) : 0;

  return (
    <div className="space-y-6">
      {/* Top KPI & Global Planner Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">Geplante Reisen</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">{trips.length}</div>
            <div className="text-[11px] text-slate-500">
              über {settings.years.length} Jahre ({settings.years[0]}–{settings.years[settings.years.length - 1]})
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">Ø Budget / Jahr (p. P.)</div>
            <div
              className={`mt-1 text-2xl font-extrabold ${
                avgAnnualCost > settings.annualBudgetChf ? 'text-amber-600' : 'text-teal-700'
              }`}
            >
              {formatChf(avgAnnualCost)}
            </div>
            <div className="text-[11px] text-slate-500">
              Ziel: {formatChf(settings.annualBudgetChf)} / Jahr
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">Ø Ferientage / Jahr</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {settings.years.length > 0
                ? (totalAllYearsVacDays / settings.years.length).toFixed(1)
                : 0}{' '}
              T.
            </div>
            <div className="text-[11px] text-slate-500">
              Kontingent: {settings.annualVacationDays} Tage
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-2xs">
            <div className="text-xs font-medium text-emerald-800">Feiertags-Bonus ({settings.canton})</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700">
              −{totalSavedByHolidays} T.
            </div>
            <div className="text-[11px] text-emerald-700">
              gespart durch {cantonInfo?.name ?? settings.canton}
            </div>
          </div>
        </div>

        {/* Global Target & Quick Apply Box */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
              <Settings2 className="h-3.5 w-3.5 text-teal-600" />
              Jahresziele & Globale Gruppe
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500">Jahresbudget (CHF)</label>
              <input
                type="number"
                step={250}
                min={1000}
                max={30000}
                value={settings.annualBudgetChf}
                onChange={(e) =>
                  onUpdateSettings({ annualBudgetChf: Math.max(500, Number(e.target.value)) })
                }
                className="mt-0.5 w-full rounded-xl border border-slate-300 px-2.5 py-1 text-sm font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500">Ferientage / Jahr</label>
              <input
                type="number"
                min={10}
                max={50}
                value={settings.annualVacationDays}
                onChange={(e) =>
                  onUpdateSettings({ annualVacationDays: Math.max(5, Number(e.target.value)) })
                }
                className="mt-0.5 w-full rounded-xl border border-slate-300 px-2.5 py-1 text-sm font-bold text-slate-900"
              />
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <span className="text-[11px] text-slate-500">
              Standard: {settings.defaultTravelers} Pers. · {getComfortLabel(settings.defaultComfortLevel)}
            </span>
            <button
              type="button"
              onClick={() =>
                onApplyGlobalStyleToAll(settings.defaultTravelers, settings.defaultComfortLevel)
              }
              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
              title="Wendet deine globale Gruppengrösse & Komfortstufe auf alle geplanten Reisen an"
            >
              <SlidersHorizontal className="h-3 w-3" /> Auf alle Trips anwenden
            </button>
          </div>
        </div>
      </div>

      {/* Years Timeline */}
      <div className="space-y-5">
        {yearSummaries.map(({ year, enriched, yearCost, yearVacDays, yearSavedDays }) => {
          const budgetPct = Math.min(100, Math.round((yearCost / settings.annualBudgetChf) * 100));
          const budgetOver = yearCost > settings.annualBudgetChf;
          const vacPct = Math.min(100, Math.round((yearVacDays / settings.annualVacationDays) * 100));
          const vacOver = yearVacDays > settings.annualVacationDays;

          return (
            <section
              key={year}
              className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            >
              {/* Year Header */}
              <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-16 items-center justify-center rounded-2xl bg-teal-700 text-lg font-extrabold text-white shadow-xs">
                    {year}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Reisejahr {year}{' '}
                      <span className="text-sm font-normal text-slate-500">
                        ({enriched.length} {enriched.length === 1 ? 'Reise' : 'Reisen'})
                      </span>
                    </h2>
                    {yearSavedDays > 0 && (
                      <p className="text-xs font-medium text-emerald-700">
                        <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                        Brückentage ({settings.canton}) sparen bis zu {yearSavedDays}{' '}
                        {yearSavedDays === 1 ? 'Ferientag' : 'Ferientage'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Progress Bars */}
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-xl">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Budget p. P.</span>
                      <span
                        className={`font-bold ${budgetOver ? 'text-rose-600' : 'text-slate-900'}`}
                      >
                        {formatChf(yearCost)} / {formatChf(settings.annualBudgetChf)}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          budgetOver
                            ? 'bg-rose-500'
                            : budgetPct > 85
                            ? 'bg-amber-500'
                            : 'bg-teal-600'
                        }`}
                        style={{ width: `${budgetPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Ferientage</span>
                      <span className={`font-bold ${vacOver ? 'text-rose-600' : 'text-slate-900'}`}>
                        {yearVacDays} / {settings.annualVacationDays} Tage
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          vacOver ? 'bg-rose-500' : vacPct > 85 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${vacPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (addingYear === year) {
                      setAddingYear(null);
                    } else {
                      setAddingYear(year);
                      const firstDest = destinations[0];
                      if (firstDest) {
                        setSelectedDestId(firstDest.id);
                        setSelectedMonth(firstDest.bestMonths[0] ?? 5);
                      }
                    }
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" /> Reise hinzufügen
                </button>
              </div>

              {/* Inline Add Trip Form */}
              {addingYear === year && (
                <div className="flex flex-wrap items-end gap-3 border-b border-teal-100 bg-teal-50/70 px-5 py-3.5">
                  <div className="min-w-[200px] flex-1">
                    <label className="mb-1 block text-xs font-semibold text-teal-900">
                      Destination wählen
                    </label>
                    <select
                      value={selectedDestId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedDestId(id);
                        const d = destMap.get(id);
                        if (d && d.bestMonths.length > 0) setSelectedMonth(d.bestMonths[0]);
                      }}
                      className="w-full rounded-xl border border-teal-300 bg-white px-3 py-2 text-sm font-semibold"
                    >
                      {destinations.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.flag} {d.name} ({d.defaultDays} T.)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-40">
                    <label className="mb-1 block text-xs font-semibold text-teal-900">
                      Reisemonat
                    </label>
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                      className="w-full rounded-xl border border-teal-300 bg-white px-3 py-2 text-sm font-semibold"
                    >
                      {MONTH_NAMES_DE.map((m, idx) => (
                        <option key={m} value={idx + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedDestId) {
                          onAddTrip(selectedDestId, year, selectedMonth);
                          setAddingYear(null);
                        }
                      }}
                      className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                    >
                      Speichern
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingYear(null)}
                      className="rounded-xl bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50"
                    >
                      Abbrechen
                    </button>
                  </div>
                </div>
              )}

              {/* Planned Trips List */}
              <div className="divide-y divide-slate-100">
                {enriched.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-slate-400">
                    Noch keine Reise für {year} eingeplant. Klicke auf „Reise hinzufügen“.
                  </div>
                ) : (
                  enriched.map(({ trip, dest, budget, vac, effectiveVacDays, season }) => (
                    <div
                      key={trip.id}
                      className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50/70 md:flex-row md:items-center md:justify-between"
                    >
                      {/* Left: Destination & Season */}
                      <div className="flex items-start gap-3.5 md:max-w-md">
                        <span className="text-3xl leading-none">{dest.flag}</span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenTripDetail(trip)}
                              className="text-left text-base font-bold text-slate-900 hover:text-teal-700 hover:underline"
                            >
                              {dest.name}
                            </button>
                            {season === 'best' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" /> Beste Saison
                              </span>
                            )}
                            {season === 'shoulder' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" /> Übergang
                              </span>
                            )}
                            {season === 'off' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                <XCircle className="h-3 w-3" /> Nebensaison
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {dest.subtitle} · Flug: {dest.flightHoursFromCH}
                          </p>
                          {dest.variants && dest.variants.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {dest.variants.map((v) => {
                                const isActive =
                                  (trip.variantId ?? dest.variants![0].id) === v.id;
                                return (
                                  <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => onUpdateTrip({ ...trip, variantId: v.id })}
                                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                                      isActive
                                        ? 'bg-teal-700 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    {v.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Middle: Inline Month / Days / Travelers / Comfort */}
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={trip.month}
                          onChange={(e) =>
                            onUpdateTrip({ ...trip, month: Number(e.target.value) })
                          }
                          aria-label="Monat"
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          {MONTH_SHORT_DE.map((m, idx) => (
                            <option key={m} value={idx + 1}>
                              {m}
                            </option>
                          ))}
                        </select>

                        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs">
                          <input
                            type="number"
                            min={2}
                            max={45}
                            value={trip.days}
                            onChange={(e) =>
                              onUpdateTrip({ ...trip, days: Math.max(2, Number(e.target.value)) })
                            }
                            aria-label="Reisetage"
                            className="w-9 text-center font-bold text-slate-900 focus:outline-none"
                          />
                          <span className="text-slate-500">T.</span>
                        </div>

                        <select
                          value={trip.travelers}
                          onChange={(e) =>
                            onUpdateTrip({ ...trip, travelers: Number(e.target.value) })
                          }
                          aria-label="Personen"
                          className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'Pers.' : 'Pers.'}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                          <span className="text-[11px] font-medium text-slate-500">Stil</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={10}
                            value={trip.comfortLevel}
                            onChange={(e) =>
                              onUpdateTrip({ ...trip, comfortLevel: Number(e.target.value) })
                            }
                            aria-label="Komfort"
                            className="w-16 accent-teal-600"
                          />
                          <span className="w-7 text-right text-[11px] font-bold text-teal-700">
                            {trip.comfortLevel}%
                          </span>
                        </div>
                      </div>

                      {/* Right: Cost, Vacation Days & Actions */}
                      <div className="flex items-center justify-between gap-4 md:justify-end">
                        <div className="text-right">
                          <div className="text-base font-extrabold text-teal-700">
                            {formatChf(budget.totalPerPerson)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {effectiveVacDays} Ferientage
                            {vac.savedByHolidays > 0 && trip.manualVacationDays === null && (
                              <span className="ml-1 font-semibold text-emerald-700">
                                (−{vac.savedByHolidays})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onAddToShortlist(dest.id, trip.month, trip.days, trip.variantId)
                            }
                            className="rounded-xl p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
                            title="Auf Freunde-Shortlist setzen"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenTripDetail(trip)}
                            className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-teal-600 hover:text-white"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTrip(trip.id)}
                            className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Reise entfernen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Another Year */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onAddYear}
          className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-teal-500 hover:text-teal-700"
        >
          <Calendar className="h-4 w-4" />
          Weiteres Reisejahr ({(settings.years[settings.years.length - 1] ?? 2032) + 1}) hinzufügen
        </button>
      </div>
    </div>
  );
};
