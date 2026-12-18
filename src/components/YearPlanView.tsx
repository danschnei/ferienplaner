import React, { useMemo, useState } from 'react';
import {
  Plus,
  Send,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Users,
  Calendar,
  Sparkles,
  FileText,
  Eraser,
  RotateCcw,
} from 'lucide-react';
import { AppSettings, Destination, PlannedTrip } from '../types';
import {
  calculateTripBudget,
  formatChf,
  getSeasonStatus,
} from '../domain/budgetEngine';
import {
  estimateOptimalVacationDays,
  getPublicHolidays,
  MONTH_NAMES_DE,
  MONTH_SHORT_DE,
} from '../data/swissHolidays';

interface YearPlanViewProps {
  settings: AppSettings;
  destinations: Destination[];
  trips: PlannedTrip[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateTrip: (updated: PlannedTrip) => void;
  onDeleteTrip: (tripId: string) => void;
  onOpenTripDetail: (trip: PlannedTrip) => void;
  onOpenTripInvite: (trip: PlannedTrip) => void;
  onStartNewTripForMonth: (year: number, month: number) => void;
  onAddYear: () => void;
  onClearAllTrips: () => void;
  onLoadExampleTrips: () => void;
}

export const YearPlanView: React.FC<YearPlanViewProps> = ({
  settings,
  destinations,
  trips,
  onUpdateSettings,
  onUpdateTrip,
  onDeleteTrip,
  onOpenTripDetail,
  onOpenTripInvite,
  onStartNewTripForMonth,
  onAddYear,
  onClearAllTrips,
  onLoadExampleTrips,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(settings.years[0] ?? 2027);
  const destMap = useMemo(() => new Map(destinations.map((d) => [d.id, d])), [destinations]);

  const yearHolidays = useMemo(
    () => getPublicHolidays(selectedYear, settings.canton),
    [selectedYear, settings.canton]
  );

  const enrichedYearTrips = useMemo(() => {
    return trips
      .filter((t) => t.year === selectedYear)
      .sort((a, b) => a.month - b.month)
      .map((trip) => {
        const dest = destMap.get(trip.destinationId);
        if (!dest) return null;
        const activitiesCost =
          trip.selectedActivities && trip.selectedActivities.length > 0
            ? trip.selectedActivities.reduce((s, a) => s + a.extraCostChf, 0)
            : null;
        const budget = calculateTripBudget({
          baseCosts: dest.baseCosts,
          days: trip.days,
          travelers: trip.travelers,
          comfortLevel: trip.comfortLevel,
          month: trip.month,
          variants: dest.variants,
          variantId: trip.variantId,
          seasonMultipliers: dest.seasonMultipliers,
          selectedActivitiesCostChf: activitiesCost,
        });
        const vac = estimateOptimalVacationDays(trip.year, trip.month, trip.days, settings.canton);
        const effectiveVac =
          trip.manualVacationDays !== null && trip.manualVacationDays !== undefined
            ? trip.manualVacationDays
            : vac.vacationDays;
        const season = getSeasonStatus(trip.month, dest.bestMonths, dest.shoulderMonths);
        const yesCount = (trip.rsvps ?? []).filter((r) => r.status === 'yes').length;
        const maybeCount = (trip.rsvps ?? []).filter((r) => r.status === 'maybe').length;
        return { trip, dest, budget, vac, effectiveVac, season, yesCount, maybeCount };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [trips, selectedYear, destMap, settings.canton]);

  const yearTotalCost = enrichedYearTrips.reduce((s, x) => s + x.budget.totalPerPerson, 0);
  const yearTotalVac = enrichedYearTrips.reduce((s, x) => s + x.effectiveVac, 0);
  const yearTotalSaved = enrichedYearTrips.reduce((s, x) => s + x.vac.savedByHolidays, 0);
  const monthlySavings = Math.round(yearTotalCost / 12);

  const budgetPct = Math.min(100, Math.round((yearTotalCost / Math.max(1, settings.annualBudgetChf)) * 100));
  const vacPct = Math.min(100, Math.round((yearTotalVac / Math.max(1, settings.annualVacationDays)) * 100));

  // Total across all years for the calm top overview
  const allYearsSummary = useMemo(() => {
    return settings.years.map((y) => {
      const count = trips.filter((t) => t.year === y).length;
      return { year: y, count };
    });
  }, [settings.years, trips]);

  return (
    <div className="space-y-6">
      {/* Year Selector + Clean Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {allYearsSummary.map(({ year, count }) => (
            <button
              key={year}
              type="button"
              onClick={() => setSelectedYear(year)}
              className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                selectedYear === year
                  ? 'bg-[#18181B] text-white shadow-xs'
                  : 'border border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332] hover:text-[#18181B]'
              }`}
            >
              {year}
              {count > 0 && (
                <span
                  className={`ml-1.5 text-xs font-medium ${
                    selectedYear === year ? 'text-white/70' : 'text-[#8A867E]'
                  }`}
                >
                  · {count}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={onAddYear}
            className="rounded-xl border border-dashed border-[#D4D1C8] bg-transparent px-3 py-2 text-xs font-semibold text-[#6B6A66] hover:border-[#1B4332] hover:text-[#1B4332]"
          >
            + Jahr
          </button>
        </div>

        <div className="flex items-center gap-2">
          {trips.length > 0 ? (
            <button
              type="button"
              onClick={onClearAllTrips}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#6B6A66] hover:border-rose-300 hover:text-rose-700"
              title="Alle Beispiel-Trips entfernen und komplett leer starten"
            >
              <Eraser className="h-3.5 w-3.5" /> Leer starten
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadExampleTrips}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#57534E] hover:border-[#1B4332] hover:text-[#1B4332]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 6-Jahres-Vorlage laden
            </button>
          )}
          <button
            type="button"
            onClick={() => onStartNewTripForMonth(selectedYear, 5)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
          >
            <Plus className="h-4 w-4" /> Neue Reise für {selectedYear}
          </button>
        </div>
      </div>

      {/* Grundbilanz (4 calm, high-clarity metrics) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6B6A66]">
            <span>Budget-Bilanz {selectedYear}</span>
            <input
              type="number"
              step={250}
              min={500}
              value={settings.annualBudgetChf}
              onChange={(e) =>
                onUpdateSettings({ annualBudgetChf: Math.max(500, Number(e.target.value)) })
              }
              aria-label="Jahresbudget Ziel CHF"
              className="w-20 rounded border border-transparent bg-[#FAF9F6] px-1.5 py-0.5 text-right tabular-nums text-xs font-semibold text-[#57534E] hover:border-[#E6E4DD] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              title="Jahresbudget-Ziel anpassen"
            />
          </div>
          <div
            className={`mt-1.5 tabular-nums text-2xl font-extrabold ${
              yearTotalCost > settings.annualBudgetChf ? 'text-rose-700' : 'text-[#18181B]'
            }`}
          >
            {formatChf(yearTotalCost)}
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#ECEAE3]">
            <div
              className={`h-full rounded-full transition-all ${
                yearTotalCost > settings.annualBudgetChf ? 'bg-rose-600' : 'bg-[#1B4332]'
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#8A867E]">
            {yearTotalCost <= settings.annualBudgetChf
              ? `Noch ${formatChf(settings.annualBudgetChf - yearTotalCost)} Spielraum`
              : `${formatChf(yearTotalCost - settings.annualBudgetChf)} über Jahresziel`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#6B6A66]">
            <span>Ferientage {selectedYear}</span>
            <input
              type="number"
              min={5}
              max={50}
              value={settings.annualVacationDays}
              onChange={(e) =>
                onUpdateSettings({ annualVacationDays: Math.max(5, Number(e.target.value)) })
              }
              aria-label="Ferientage Kontingent"
              className="w-14 rounded border border-transparent bg-[#FAF9F6] px-1.5 py-0.5 text-right tabular-nums text-xs font-semibold text-[#57534E] hover:border-[#E6E4DD] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              title="Ferientage-Kontingent anpassen"
            />
          </div>
          <div
            className={`mt-1.5 tabular-nums text-2xl font-extrabold ${
              yearTotalVac > settings.annualVacationDays ? 'text-rose-700' : 'text-[#18181B]'
            }`}
          >
            {yearTotalVac}{' '}
            <span className="text-sm font-medium text-[#8A867E]">
              / {settings.annualVacationDays} T.
            </span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#ECEAE3]">
            <div
              className={`h-full rounded-full transition-all ${
                yearTotalVac > settings.annualVacationDays ? 'bg-rose-600' : 'bg-[#18181B]'
              }`}
              style={{ width: `${vacPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#1B4332]">
            {yearTotalSaved > 0
              ? `−${yearTotalSaved} ${yearTotalSaved === 1 ? 'Tag' : 'Tage'} gespart durch ${settings.canton}-Feiertage`
              : `${Math.max(0, settings.annualVacationDays - yearTotalVac)} Tage noch frei`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
          <div className="text-xs font-medium text-[#6B6A66]">Monatliche Reise-Sparrate</div>
          <div className="mt-1.5 tabular-nums text-2xl font-extrabold text-[#1B4332]">
            {formatChf(monthlySavings)}
            <span className="text-sm font-normal text-[#8A867E]"> / Mt.</span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#6B6A66]">
            Damit ist dein komplettes Reisejahr {selectedYear} entspannt vorfinanziert.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
          <div className="text-xs font-medium text-[#6B6A66]">Reisen in {selectedYear}</div>
          <div className="mt-1.5 tabular-nums text-2xl font-extrabold text-[#18181B]">
            {enrichedYearTrips.length}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#6B6A66]">
            Klicke unten auf einen freien Monat, um direkt eine neue Reise einzuplanen.
          </p>
        </div>
      </section>

      {/* Interactive 12-Month Visual Year Strip (Ferienplan) */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#18181B]">
            <Calendar className="h-4 w-4 text-[#1B4332]" />
            Jahreskalender {selectedYear} (inkl. Feiertage {settings.canton})
          </h3>
          <span className="text-[11px] text-[#8A867E]">
            Klick auf freien Monat → direkt Reise planen
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {MONTH_SHORT_DE.map((mShort, idx) => {
            const mNum = idx + 1;
            const monthTrips = enrichedYearTrips.filter((x) => x.trip.month === mNum);
            const monthHols = yearHolidays.filter((h) => h.month === mNum && h.isWeekday);

            return (
              <div
                key={mShort}
                className={`flex min-h-[86px] flex-col justify-between rounded-xl border p-2.5 transition ${
                  monthTrips.length > 0
                    ? 'border-[#1B4332]/40 bg-[#EDF3F0]/55'
                    : 'border-[#ECEAE3] bg-[#FAF9F6] hover:border-[#1B4332]/40 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B]">{mShort}</span>
                  {monthTrips.length === 0 && (
                    <button
                      type="button"
                      onClick={() => onStartNewTripForMonth(selectedYear, mNum)}
                      className="rounded p-0.5 text-[#8A867E] hover:bg-[#EDF3F0] hover:text-[#1B4332]"
                      title={`Reise im ${MONTH_NAMES_DE[idx]} ${selectedYear} planen`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-1.5 space-y-1">
                  {monthTrips.map(({ trip, dest }) => (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={() => onOpenTripDetail(trip)}
                      className="block w-full truncate rounded-md bg-white px-1.5 py-1 text-left text-[11px] font-semibold text-[#18181B] shadow-2xs ring-1 ring-[#DCE5DF] hover:text-[#1B4332]"
                    >
                      {dest.flag} {dest.name}
                    </button>
                  ))}
                  {monthHols.length > 0 && (
                    <div className="truncate text-[10px] font-medium text-[#1B4332]">
                      <Sparkles className="mr-0.5 inline h-2.5 w-2.5" />
                      {monthHols[0].name}
                      {monthHols.length > 1 ? ` +${monthHols.length - 1}` : ''}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trips List for Selected Year */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-[#18181B]">
          Geplante Reisen {selectedYear} ({enrichedYearTrips.length})
        </h3>

        {enrichedYearTrips.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8D5CC] bg-white p-10 text-center">
            <p className="text-sm font-semibold text-[#18181B]">
              Noch keine Reise für {selectedYear} eingeplant.
            </p>
            <p className="mt-1 text-xs text-[#6B6A66]">
              Starte den Aktivitäten-Planer und stelle dir dein Wunschziel ganz frei zusammen.
            </p>
            <button
              type="button"
              onClick={() => onStartNewTripForMonth(selectedYear, 5)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
            >
              <Plus className="h-4 w-4" /> Erste Reise planen
            </button>
          </div>
        ) : (
          enrichedYearTrips.map(
            ({ trip, dest, budget, vac, effectiveVac, season, yesCount, maybeCount }) => (
              <article
                key={trip.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E6E4DD] bg-white p-5 transition hover:border-[#C9C6BC] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <span className="text-3xl leading-none">{dest.flag}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTripDetail(trip)}
                        className="text-base font-bold text-[#18181B] hover:text-[#1B4332] hover:underline"
                      >
                        {dest.name}
                      </button>
                      <span
                        className={`text-xs font-semibold ${
                          season === 'best'
                            ? 'text-[#1B4332]'
                            : season === 'shoulder'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        ·{' '}
                        {season === 'best'
                          ? 'Beste Saison'
                          : season === 'shoulder'
                          ? 'Übergang'
                          : 'Nebensaison'}
                      </span>
                      {(yesCount > 0 || maybeCount > 0) && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#EDF3F0] px-2 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                          <Users className="h-3 w-3" /> {yesCount} dabei
                          {maybeCount > 0 ? `, ${maybeCount} evtl.` : ''}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 text-xs text-[#6B6A66]">
                      {MONTH_NAMES_DE[trip.month - 1]} {trip.year} · {trip.days} Tage ·{' '}
                      {trip.travelers} {trip.travelers === 1 ? 'Person' : 'Personen'} ·{' '}
                      {effectiveVac} Ferientage
                      {vac.savedByHolidays > 0 && trip.manualVacationDays === null && (
                        <span className="ml-1 font-semibold text-[#1B4332]">
                          (−{vac.savedByHolidays} dank {settings.canton})
                        </span>
                      )}
                    </p>

                    {trip.selectedActivities && trip.selectedActivities.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {trip.selectedActivities.slice(0, 4).map((a) => (
                          <span
                            key={a.id}
                            className="rounded-md bg-[#F3F2EE] px-2 py-0.5 text-[11px] font-medium text-[#57534E]"
                          >
                            {a.title}
                          </span>
                        ))}
                        {trip.selectedActivities.length > 4 && (
                          <span className="text-[11px] text-[#8A867E]">
                            +{trip.selectedActivities.length - 4} weitere
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Controls & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EFEA] pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                  {/* Shift Month Left/Right */}
                  <div className="flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-1">
                    <button
                      type="button"
                      disabled={trip.month <= 1}
                      onClick={() => onUpdateTrip({ ...trip, month: Math.max(1, trip.month - 1) })}
                      className="rounded-lg p-1 text-[#57534E] hover:bg-white disabled:opacity-30"
                      title="Einen Monat früher"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-xs font-bold text-[#18181B]">
                      {MONTH_SHORT_DE[trip.month - 1]}
                    </span>
                    <button
                      type="button"
                      disabled={trip.month >= 12}
                      onClick={() => onUpdateTrip({ ...trip, month: Math.min(12, trip.month + 1) })}
                      className="rounded-lg p-1 text-[#57534E] hover:bg-white disabled:opacity-30"
                      title="Einen Monat später"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="text-lg font-extrabold text-[#18181B]">
                      {formatChf(budget.totalPerPerson)}
                    </div>
                    <div className="text-[11px] text-[#8A867E]">p. P.</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenTripInvite(trip)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                      title="Einzelne Reise an Freunde schicken und fragen, wer dabei ist"
                    >
                      <Send className="h-3.5 w-3.5" /> Freunde fragen
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTripDetail(trip)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]"
                    >
                      <FileText className="h-3.5 w-3.5" /> Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip.id)}
                      className="rounded-xl p-2 text-[#8A867E] hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Reise löschen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            )
          )
        )}
      </section>
    </div>
  );
};
