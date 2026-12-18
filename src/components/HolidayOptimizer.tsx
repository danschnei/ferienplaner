import React, { useMemo, useState } from 'react';
import { Calendar, Sparkles, CalendarPlus } from 'lucide-react';
import { AppSettings, Destination, SwissCantonCode } from '../types';
import { formatChf, calculateTripBudget } from '../domain/budgetEngine';
import {
  formatChDate,
  getBridgeWindows,
  getPublicHolidays,
  MONTH_NAMES_DE,
  SWISS_CANTONS,
} from '../data/swissHolidays';

interface HolidayOptimizerProps {
  settings: AppSettings;
  destinations: Destination[];
  onChangeCanton: (canton: SwissCantonCode) => void;
  onStartTripForMonth: (year: number, month: number) => void;
}

const WEEKDAY_NAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export const HolidayOptimizer: React.FC<HolidayOptimizerProps> = ({
  settings,
  destinations,
  onChangeCanton,
  onStartTripForMonth,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(settings.years[0] ?? 2027);

  const cantonInfo = SWISS_CANTONS.find((c) => c.code === settings.canton);
  const holidays = useMemo(
    () => getPublicHolidays(selectedYear, settings.canton),
    [selectedYear, settings.canton]
  );
  const bridgeWindows = useMemo(
    () => getBridgeWindows(selectedYear, settings.canton),
    [selectedYear, settings.canton]
  );

  const weekdayHolidayCount = holidays.filter((h) => h.isWeekday).length;

  return (
    <div className="space-y-6">
      {/* Header & Canton/Year Controls */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
              Schweizer Feiertage · {cantonInfo?.name}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#18181B]">
              Brückentage & optimale Reisefenster
            </h2>
            <p className="mt-1 text-xs text-[#6B6A66]">{cantonInfo?.specialNote}</p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#8A867E]">
                Kanton
              </label>
              <select
                value={settings.canton}
                onChange={(e) => onChangeCanton(e.target.value as SwissCantonCode)}
                className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold text-[#18181B]"
              >
                {SWISS_CANTONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[#8A867E]">
                Jahr
              </label>
              <div className="flex flex-wrap gap-1">
                {settings.years.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setSelectedYear(y)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      selectedYear === y
                        ? 'bg-[#18181B] text-white'
                        : 'border border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332]'
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bridge Windows */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#18181B]">
            <Sparkles className="h-4 w-4 text-[#1B4332]" />
            Brückentag-Fenster {selectedYear} ({settings.canton})
          </h3>
          <span className="text-xs text-[#6B6A66]">
            {weekdayHolidayCount} Werktags-Feiertage
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bridgeWindows.map((win) => {
            const matchingDests = destinations
              .filter(
                (d) =>
                  d.bestMonths.includes(win.month) &&
                  d.recommendedDaysMin <= win.totalDaysOff + 2
              )
              .slice(0, 2);

            return (
              <div
                key={win.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-[#1B4332]">
                        {MONTH_NAMES_DE[win.month - 1]} {selectedYear}
                      </span>
                      <h4 className="mt-0.5 text-base font-bold text-[#18181B]">{win.title}</h4>
                      <p className="text-xs text-[#6B6A66]">
                        {formatChDate(win.startDate)} – {formatChDate(win.endDate)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#EDF3F0] px-3 py-2 text-right tabular-nums">
                      <div className="text-base font-extrabold text-[#1B4332]">
                        {win.totalDaysOff} Tage frei
                      </div>
                      <div className="text-[11px] font-semibold text-[#1B4332]/80">
                        für nur {win.vacationDaysNeeded}{' '}
                        {win.vacationDaysNeeded === 1 ? 'Ferientag' : 'Ferientage'} (
                        {win.ratio.toFixed(1)}×)
                      </div>
                    </div>
                  </div>

                  {matchingDests.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {matchingDests.map((d) => {
                        const est = calculateTripBudget({
                          baseCosts: d.baseCosts,
                          days: Math.min(d.recommendedDaysMax, Math.max(d.recommendedDaysMin, win.totalDaysOff)),
                          travelers: settings.defaultTravelers,
                          comfortLevel: settings.defaultComfortLevel,
                          month: win.month,
                          variants: d.variants,
                          seasonMultipliers: d.seasonMultipliers,
                        });
                        return (
                          <span
                            key={d.id}
                            className="rounded-lg bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#57534E] ring-1 ring-[#ECEAE3]"
                          >
                            {d.flag} {d.name} (~{formatChf(est.totalPerPerson)})
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-[#F0EFEA] pt-3">
                  <button
                    type="button"
                    onClick={() => onStartTripForMonth(selectedYear, win.month)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" /> Reise für {MONTH_NAMES_DE[win.month - 1]} {selectedYear} planen →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Public Holidays List */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#18181B]">
          <Calendar className="h-4 w-4 text-[#1B4332]" />
          Alle berechneten Feiertage {selectedYear} ({cantonInfo?.name})
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {holidays.map((h) => (
            <div
              key={`${h.iso}-${h.name}`}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                h.isWeekday
                  ? 'border-[#DCE5DF] bg-[#EDF3F0]/40'
                  : 'border-[#ECEAE3] bg-[#FAF9F6] opacity-70'
              }`}
            >
              <div>
                <div className="font-semibold text-[#18181B]">{h.name}</div>
                <div className="text-[11px] text-[#6B6A66]">
                  {WEEKDAY_NAMES[h.date.getDay()]}, {formatChDate(h.date)}
                </div>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  h.isWeekday
                    ? 'bg-white text-[#1B4332] ring-1 ring-[#DCE5DF]'
                    : 'bg-[#ECEAE3] text-[#6B6A66]'
                }`}
              >
                {h.isWeekday ? 'Werktag' : 'Wochenende'}
              </span>
            </div>
          ))}
        </div>
        {settings.canton === 'GL' && (
          <p className="mt-3 text-xs text-[#6B6A66]">
            Kanton Glarus: Die <strong>Näfelser Fahrt</strong> fällt auf den ersten Donnerstag im
            April (bei Karwoche automatisch auf den zweiten Donnerstag).
          </p>
        )}
      </section>
    </div>
  );
};
