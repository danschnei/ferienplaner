import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Car,
  Plane,
  Check,
  AlertCircle,
  Share2,
  CalendarPlus,
  Sparkles,
  X,
} from 'lucide-react';
import { AppSettings, Destination, DestinationStatus, DurationCategory } from '../types';
import {
  calculateTripBudget,
  findBestFittingComfort,
  formatChf,
} from '../domain/budgetEngine';
import { MONTH_NAMES_DE, MONTH_SHORT_DE } from '../data/swissHolidays';
import { BudgetControlBar } from './BudgetControlBar';

interface DestinationListProps {
  settings: AppSettings;
  destinations: Destination[];
  shortlistDestIds: string[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenDestinationDetail: (dest: Destination) => void;
  onScheduleDestination: (destId: string, year: number, month: number) => void;
  onToggleShortlistDestination: (dest: Destination, variantId?: string) => void;
  onAddCustomDestination: (dest: Destination) => void;
  onUpdateDestinationStatus: (destId: string, status: DestinationStatus) => void;
}

export const DestinationList: React.FC<DestinationListProps> = ({
  settings,
  destinations,
  shortlistDestIds,
  onUpdateSettings,
  onOpenDestinationDetail,
  onScheduleDestination,
  onToggleShortlistDestination,
  onAddCustomDestination,
  onUpdateDestinationStatus,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DurationCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DestinationStatus>('all');
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = all
  const [onlyFittingBudget, setOnlyFittingBudget] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [showAddModal, setShowAddModal] = useState(false);

  // Custom destination form state
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newRegion, setNewRegion] = useState('Europa');
  const [newFlag, setNewFlag] = useState('🌍');
  const [newDays, setNewDays] = useState(7);
  const [newFlight, setNewFlight] = useState(400);
  const [newDaily, setNewDaily] = useState(180);
  const [newRoadtrip, setNewRoadtrip] = useState(true);
  const [newBestMonths, setNewBestMonths] = useState<number[]>([5, 6, 9]);

  const enrichedDestinations = useMemo(() => {
    return destinations.map((dest) => {
      const activeMonth = monthFilter > 0 ? monthFilter : dest.bestMonths[0] ?? 6;
      const variantId = selectedVariants[dest.id] ?? dest.variants?.[0]?.id;
      const budget = calculateTripBudget({
        baseCosts: dest.baseCosts,
        days: dest.defaultDays,
        travelers: settings.defaultTravelers,
        comfortLevel: settings.defaultComfortLevel,
        month: activeMonth,
        variants: dest.variants,
        variantId,
        seasonMultipliers: dest.seasonMultipliers,
      });

      const maxBudget = settings.fixedBudgetFilterChf;
      let budgetFit: 'none' | 'fits' | 'adjustable' | 'over' = 'none';
      let fittingComfort: number | null = null;
      if (maxBudget !== null) {
        if (budget.totalPerPerson <= maxBudget) {
          budgetFit = 'fits';
        } else {
          fittingComfort = findBestFittingComfort(
            {
              baseCosts: dest.baseCosts,
              days: dest.defaultDays,
              travelers: settings.defaultTravelers,
              month: activeMonth,
              variants: dest.variants,
              variantId,
              seasonMultipliers: dest.seasonMultipliers,
            },
            maxBudget
          );
          budgetFit = fittingComfort !== null ? 'adjustable' : 'over';
        }
      }

      return { dest, budget, activeMonth, variantId, budgetFit, fittingComfort };
    });
  }, [destinations, monthFilter, selectedVariants, settings]);

  const filtered = useMemo(() => {
    return enrichedDestinations.filter(({ dest, budgetFit }) => {
      if (categoryFilter !== 'all' && dest.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && dest.status !== statusFilter) return false;
      if (monthFilter > 0 && !dest.bestMonths.includes(monthFilter)) return false;
      if (onlyFittingBudget && settings.fixedBudgetFilterChf !== null && budgetFit === 'over') {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${dest.name} ${dest.subtitle} ${dest.region} ${dest.highlights.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    enrichedDestinations,
    categoryFilter,
    statusFilter,
    monthFilter,
    onlyFittingBudget,
    settings.fixedBudgetFilterChf,
    search,
  ]);

  const fittingCount = useMemo(() => {
    if (settings.fixedBudgetFilterChf === null) return null;
    return enrichedDestinations.filter((x) => x.budgetFit === 'fits').length;
  }, [enrichedDestinations, settings.fixedBudgetFilterChf]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const category: DurationCategory = newDays <= 9 ? 'short' : newDays <= 16 ? 'medium' : 'long';
    const customDest: Destination = {
      id: `custom-${Date.now()}`,
      name: newName.trim(),
      subtitle: newSubtitle.trim() || 'Eigenes Wunschziel',
      region: newRegion.trim() || 'Weltweit',
      flag: newFlag.trim() || '🌍',
      category,
      recommendedDaysMin: Math.max(2, newDays - 2),
      recommendedDaysMax: newDays + 2,
      defaultDays: newDays,
      bestMonths: newBestMonths.length > 0 ? newBestMonths : [5, 6, 9],
      shoulderMonths: [],
      flightHoursFromCH: 'variabel',
      isRoadtrip: newRoadtrip,
      baseCosts: {
        flightPerPerson: newFlight,
        accommodationPerRoomPerNight: Math.round(newDaily * 0.85),
        transportPerVehiclePerDay: newRoadtrip ? Math.round(newDaily * 0.45) : 0,
        transitPerPersonPerDay: newRoadtrip ? 10 : Math.round(newDaily * 0.2),
        foodPerPersonPerDay: Math.round(newDaily * 0.28),
        activitiesPerPersonPerDay: Math.round(newDaily * 0.22),
      },
      routeSummary: 'Individuelle Route – klicke auf Details, um Notizen zu ergänzen.',
      highlights: ['Eigenes Wunschziel'],
      bookingAdvice: 'Flüge & Unterkünfte je nach Saison 3–6 Monate im Voraus vergleichen.',
      defaultChecklist: ['Reisedokumente prüfen', 'Flug & Unterkunft buchen', 'eSIM / Kreditkarte'],
      notes: '',
      status: 'idea',
      custom: true,
    };
    onAddCustomDestination(customDest);
    setShowAddModal(false);
    setNewName('');
    setNewSubtitle('');
  };

  return (
    <div className="space-y-5">
      {/* Continuous Budget Slider + Group Size + Fixed Budget Filter */}
      <BudgetControlBar
        comfortLevel={settings.defaultComfortLevel}
        onComfortChange={(val) => onUpdateSettings({ defaultComfortLevel: val })}
        travelers={settings.defaultTravelers}
        onTravelersChange={(val) => onUpdateSettings({ defaultTravelers: val })}
        fixedBudgetChf={settings.fixedBudgetFilterChf}
        onFixedBudgetChange={(val) => onUpdateSettings({ fixedBudgetFilterChf: val })}
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Land, Region oder Highlight suchen..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-9 pr-3 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(
              [
                ['all', 'Alle'],
                ['short', 'Kurztrips'],
                ['medium', 'Mittel'],
                ['long', 'Gross'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setCategoryFilter(val)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  categoryFilter === val
                    ? 'bg-white text-teal-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | DestinationStatus)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">Alle Status</option>
            <option value="planned">Geplant</option>
            <option value="idea">Wunschliste / Idee</option>
            <option value="done">Erledigt</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value={0}>Alle Reisemonate</option>
            {MONTH_NAMES_DE.map((m, idx) => (
              <option key={m} value={idx + 1}>
                Ideal im {m}
              </option>
            ))}
          </select>

          {settings.fixedBudgetFilterChf !== null && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <input
                type="checkbox"
                checked={onlyFittingBudget}
                onChange={(e) => setOnlyFittingBudget(e.target.checked)}
                className="accent-emerald-600"
              />
              Nur im Budget ({fittingCount} direkt passend)
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" /> Eigenes Ziel
        </button>
      </div>

      {/* Destinations Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(({ dest, budget, variantId, budgetFit, fittingComfort }) => {
          const isOnShortlist = shortlistDestIds.includes(dest.id);
          const total = Math.max(1, budget.totalPerPerson);

          return (
            <article
              key={dest.id}
              className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-2xs transition hover:shadow-md ${
                budgetFit === 'fits'
                  ? 'border-emerald-300 ring-1 ring-emerald-200'
                  : budgetFit === 'over'
                  ? 'border-slate-200 opacity-75'
                  : 'border-slate-200'
              }`}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <span className="text-3xl leading-none">{dest.flag}</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-bold text-slate-900">{dest.name}</h3>
                        {dest.isBonusIdea && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            Zusatzidee
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{dest.subtitle}</p>
                    </div>
                  </div>
                  <select
                    value={dest.status}
                    onChange={(e) =>
                      onUpdateDestinationStatus(dest.id, e.target.value as DestinationStatus)
                    }
                    aria-label="Status"
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold focus:outline-none ${
                      dest.status === 'planned'
                        ? 'bg-teal-100 text-teal-800'
                        : dest.status === 'done'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <option value="idea">Idee</option>
                    <option value="planned">Geplant</option>
                    <option value="done">Erledigt</option>
                  </select>
                </div>

                {/* Meta Pills */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5">
                    <Plane className="h-3 w-3 text-slate-500" /> {dest.flightHoursFromCH}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5">
                    {dest.recommendedDaysMin}–{dest.recommendedDaysMax} Tage
                  </span>
                  {dest.isRoadtrip && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-amber-800">
                      <Car className="h-3 w-3" /> Roadtrip
                    </span>
                  )}
                </div>

                {/* Variant Switcher (Botswana / Lappland) */}
                {dest.variants && dest.variants.length > 0 && (
                  <div className="mt-3 flex gap-1.5">
                    {dest.variants.map((v) => {
                      const active = variantId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() =>
                            setSelectedVariants((prev) => ({ ...prev, [dest.id]: v.id }))
                          }
                          className={`flex-1 rounded-xl border px-2 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-teal-600 bg-teal-50 text-teal-900'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Dynamic Price Box */}
                <div className="mt-4 rounded-2xl bg-slate-50 p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-xl font-extrabold text-teal-700">
                        {formatChf(budget.totalPerPerson)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        p. P. · {dest.defaultDays} Tage · {settings.defaultTravelers}{' '}
                        {settings.defaultTravelers === 1 ? 'Pers.' : 'Pers.'}
                      </div>
                    </div>
                    {budget.soloDeltaPercent !== 0 && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          budget.soloDeltaPercent < 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {budget.soloDeltaPercent > 0 ? '+' : ''}
                        {budget.soloDeltaPercent}% vs. zu zweit
                      </span>
                    )}
                  </div>

                  {/* Stacked Breakdown Bar */}
                  <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="bg-sky-500"
                      style={{ width: `${(budget.flight / total) * 100}%` }}
                      title={`Flug: ${formatChf(budget.flight)}`}
                    />
                    <div
                      className="bg-teal-500"
                      style={{ width: `${(budget.accommodation / total) * 100}%` }}
                      title={`Unterkunft: ${formatChf(budget.accommodation)}`}
                    />
                    <div
                      className="bg-amber-500"
                      style={{ width: `${(budget.transport / total) * 100}%` }}
                      title={`Transport: ${formatChf(budget.transport)}`}
                    />
                    <div
                      className="bg-emerald-500"
                      style={{ width: `${(budget.food / total) * 100}%` }}
                      title={`Essen: ${formatChf(budget.food)}`}
                    />
                    <div
                      className="bg-indigo-500"
                      style={{ width: `${(budget.activities / total) * 100}%` }}
                      title={`Aktivitäten: ${formatChf(budget.activities)}`}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap justify-between text-[10px] text-slate-500">
                    <span>Flug {formatChf(budget.flight)}</span>
                    <span>Unterkunft {formatChf(budget.accommodation)}</span>
                    <span>Auto/ÖV {formatChf(budget.transport)}</span>
                  </div>

                  {/* Fixed Budget Fit Indicator */}
                  {budgetFit === 'fits' && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Check className="h-3.5 w-3.5" /> Passt direkt ins Budget!
                    </div>
                  )}
                  {budgetFit === 'adjustable' && fittingComfort !== null && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Sparkles className="h-3.5 w-3.5" /> Machbar bei Regler ≤ {fittingComfort}%
                    </div>
                  )}
                  {budgetFit === 'over' && (
                    <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" /> Über deinem Fixbudget
                    </div>
                  )}
                </div>

                {/* Best Months Strip */}
                <div className="mt-3 flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-medium text-slate-400">Beste Zeit:</span>
                  {dest.bestMonths.map((m) => (
                    <span
                      key={m}
                      className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800"
                    >
                      {MONTH_SHORT_DE[m - 1]}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card Actions */}
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={() => onOpenDestinationDetail(dest)}
                  className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                >
                  Details & Route
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onScheduleDestination(
                      dest.id,
                      settings.years[0] ?? 2027,
                      dest.bestMonths[0] ?? 5
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                  title="In Mehrjahres-Plan übernehmen"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Planen
                </button>
                <button
                  type="button"
                  onClick={() => onToggleShortlistDestination(dest, variantId)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    isOnShortlist
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                  title="Für Freunde-Abstimmung vormerken"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {isOnShortlist ? 'In Shortlist' : 'Teilen'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add Custom Destination Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateCustom}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Neues Wunschziel hinzufügen</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Name der Destination *
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="z. B. Costa Rica, Madeira, Südafrika"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Flagge</label>
                  <input
                    value={newFlag}
                    onChange={(e) => setNewFlag(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kurzbeschreibung
                  </label>
                  <input
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="z. B. Regenwald & Pazifik"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Region</label>
                  <input
                    value={newRegion}
                    onChange={(e) => setNewRegion(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Dauer (Tage)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={40}
                    value={newDays}
                    onChange={(e) => setNewDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Flug p. P. (CHF)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    step={50}
                    value={newFlight}
                    onChange={(e) => setNewFlight(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tageskosten (CHF)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={1000}
                    step={10}
                    value={newDaily}
                    onChange={(e) => setNewDaily(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Beste Reisemonate
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {MONTH_SHORT_DE.map((m, idx) => {
                    const mNum = idx + 1;
                    const active = newBestMonths.includes(mNum);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setNewBestMonths((prev) =>
                            prev.includes(mNum) ? prev.filter((x) => x !== mNum) : [...prev, mNum]
                          )
                        }
                        className={`rounded-lg py-1 text-xs font-semibold ${
                          active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newRoadtrip}
                  onChange={(e) => setNewRoadtrip(e.target.checked)}
                  className="accent-teal-600"
                />
                Roadtrip-Ziel (Mietwagen wird in Gruppen geteilt)
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Ziel speichern
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
