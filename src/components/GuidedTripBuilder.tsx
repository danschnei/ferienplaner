import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  ArrowLeft,
  Check,
  Plus,
  ExternalLink,
  CalendarPlus,
  Send,
  Dices,
  Clock,
  SlidersHorizontal,
  Users,
  Trash2,
  Building2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityOption,
  AppSettings,
  Destination,
  DestinationTheme,
  DurationCategory,
  FlightTier,
  PlannedTrip,
  SavedAccommodation,
  TravelPace,
  TripType,
} from '../types';
import {
  buildAccommodationLinks,
  calculateRecommendedDuration,
  calculateTripBudget,
  formatChf,
  getComfortLabel,
  getSeasonStatus,
} from '../domain/budgetEngine';
import {
  getActivitiesForDestination,
  getDestinationThemes,
  THEME_LABELS,
} from '../data/activityCatalog';
import {
  estimateOptimalVacationDays,
  MONTH_NAMES_DE,
  MONTH_SHORT_DE,
} from '../data/swissHolidays';

interface GuidedTripBuilderProps {
  settings: AppSettings;
  destinations: Destination[];
  isAdminMode: boolean;
  initialYear?: number;
  initialMonth?: number;
  onSaveTripToPlan: (trip: PlannedTrip, destName: string) => void;
  onCreateInviteFromDraft: (trip: PlannedTrip, dest: Destination) => void;
  onAddCustomDestination: (dest: Destination) => void;
}

const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  nature: 'Natur & Berge',
  culture: 'Kultur & Stadt',
  adventure: 'Abenteuer',
  beach: 'Strand & Ruhe',
  food: 'Kulinarik',
  wildlife: 'Tierwelt',
  roadtrip: 'Roadtrip',
};

const ALL_THEMES: DestinationTheme[] = [
  'roadtrip',
  'adventure',
  'hidden-gem',
  'nature',
  'culture',
  'beach',
  'wildlife',
];

function getOsmEmbedUrl(lat: number, lng: number, zoomDelta = 1.6): string {
  const left = (lng - zoomDelta).toFixed(4);
  const right = (lng + zoomDelta).toFixed(4);
  const bottom = (lat - zoomDelta * 0.65).toFixed(4);
  const top = (lat + zoomDelta * 0.65).toFixed(4);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${lat.toFixed(4)}%2C${lng.toFixed(4)}`;
}

export const GuidedTripBuilder: React.FC<GuidedTripBuilderProps> = ({
  settings,
  destinations,
  isAdminMode,
  initialYear,
  initialMonth,
  onSaveTripToPlan,
  onCreateInviteFromDraft,
  onAddCustomDestination,
}) => {
  // Step 1: Discovery & Filters
  const [search, setSearch] = useState('');
  const [tripTypeFilter, setTripTypeFilter] = useState<'all' | TripType>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | DurationCategory>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | DestinationTheme>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [maxBudgetInput, setMaxBudgetInput] = useState<string>('');
  const [showCustomDestModal, setShowCustomDestModal] = useState(false);

  // Step 2: Selected Destination & Interactive Activity Studio
  const [selectedDestId, setSelectedDestId] = useState<string | null>(null);
  const [selectedActivityIds, setSelectedActivityIds] = useState<string[]>([]);
  const [customActivities, setCustomActivities] = useState<ActivityOption[]>([]);
  const [focusedPin, setFocusedPin] = useState<{ lat: number; lng: number; label: string } | null>(
    null
  );
  const [pace, setPace] = useState<TravelPace>('balanced');
  const [manualDaysOverride, setManualDaysOverride] = useState<number | null>(null);
  const [year, setYear] = useState<number>(initialYear ?? settings.years[0] ?? 2027);
  const [month, setMonth] = useState<number>(initialMonth ?? 5);
  const [travelers, setTravelers] = useState<number>(settings.defaultTravelers);
  const [comfortLevel, setComfortLevel] = useState<number>(settings.defaultComfortLevel);
  // Independent non-proportional budget controls
  const [flightTier, setFlightTier] = useState<FlightTier>('cheap');
  const [manualFlightInput, setManualFlightInput] = useState<string>('');
  const [accommodationLevel, setAccommodationLevel] = useState<number>(settings.defaultComfortLevel);
  const [foodLevel, setFoodLevel] = useState<number>(settings.defaultComfortLevel);
  const [variantId, setVariantId] = useState<string | undefined>(undefined);

  // Custom activity quick form
  const [newActTitle, setNewActTitle] = useState('');
  const [newActDays, setNewActDays] = useState('1.5');
  const [newActCost, setNewActCost] = useState('60');

  // Optional saved accommodations
  const [accommodations, setAccommodations] = useState<SavedAccommodation[]>([]);
  const [useSavedAccomPrice, setUseSavedAccomPrice] = useState(false);
  const [accName, setAccName] = useState('');
  const [accProvider, setAccProvider] = useState<'booking' | 'airbnb' | 'hotel'>('booking');
  const [accPrice, setAccPrice] = useState('');
  const [accUrl, setAccUrl] = useState('');

  // Custom destination modal fields
  const [cName, setCName] = useState('');
  const [cSub, setCSub] = useState('');
  const [cRegion, setCRegion] = useState('Europa');
  const [cFlag, setCFlag] = useState('🌍');
  const [cDays, setCDays] = useState(7);
  const [cFlight, setCFlight] = useState(350);
  const [cDaily, setCDaily] = useState(160);
  const [cRoadtrip, setCRoadtrip] = useState(true);

  const selectedDest = useMemo(
    () => destinations.find((d) => d.id === selectedDestId) ?? null,
    [destinations, selectedDestId]
  );

  const regions = useMemo(() => {
    const unique = Array.from(new Set(destinations.map((d) => d.region))).sort((a, b) =>
      a.localeCompare(b, 'de')
    );
    return unique;
  }, [destinations]);

  const numericMaxBudget = maxBudgetInput.trim() ? Number(maxBudgetInput) : null;

  const filteredDestinations = useMemo(() => {
    return destinations
      .map((dest) => {
        const themes = getDestinationThemes(dest);
        const est = calculateTripBudget({
          baseCosts: dest.baseCosts,
          days: dest.defaultDays,
          travelers: settings.defaultTravelers,
          comfortLevel: settings.defaultComfortLevel,
          month: dest.bestMonths[0] ?? 5,
          variants: dest.variants,
          seasonMultipliers: dest.seasonMultipliers,
        });
        return { dest, themes, est };
      })
      .filter(({ dest, themes, est }) => {
        const destTripType: TripType = dest.tripType ?? 'country';
        if (tripTypeFilter !== 'all' && destTripType !== tripTypeFilter) return false;
        if (durationFilter !== 'all' && dest.category !== durationFilter) return false;
        if (themeFilter !== 'all' && !themes.includes(themeFilter)) return false;
        if (regionFilter !== 'all' && dest.region !== regionFilter) return false;
        if (numericMaxBudget !== null && est.totalPerPerson > numericMaxBudget) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const hay = `${dest.name} ${dest.subtitle} ${dest.region} ${dest.highlights.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.dest.name.localeCompare(b.dest.name, 'de'));
  }, [
    destinations,
    tripTypeFilter,
    durationFilter,
    themeFilter,
    regionFilter,
    numericMaxBudget,
    search,
    settings.defaultTravelers,
    settings.defaultComfortLevel,
  ]);

  const selectDestination = (dest: Destination) => {
    const acts = getActivitiesForDestination(dest);
    setSelectedDestId(dest.id);
    setSelectedActivityIds(acts.slice(0, 2).map((a) => a.id));
    setCustomActivities([]);
    setManualDaysOverride(null);
    setManualFlightInput('');
    setFlightTier('cheap');
    setAccommodationLevel(settings.defaultComfortLevel);
    setFoodLevel(settings.defaultComfortLevel);
    setComfortLevel(settings.defaultComfortLevel);
    setVariantId(dest.variants?.[0]?.id);
    setMonth(initialMonth ?? dest.bestMonths[0] ?? 5);
    setAccommodations([]);
    setUseSavedAccomPrice(false);
    setFocusedPin(dest.coords ? { ...dest.coords, label: dest.name } : null);
  };

  const handleSurpriseMe = () => {
    const pool = filteredDestinations.length > 0 ? filteredDestinations : destinations.map((dest) => ({ dest }));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) selectDestination(pick.dest);
  };

  const allActivities = useMemo(() => {
    if (!selectedDest) return [];
    return [...getActivitiesForDestination(selectedDest), ...customActivities];
  }, [selectedDest, customActivities]);

  const chosenActivities = useMemo(
    () => allActivities.filter((a) => selectedActivityIds.includes(a.id)),
    [allActivities, selectedActivityIds]
  );

  const durationRec = useMemo(() => {
    if (!selectedDest) return null;
    return calculateRecommendedDuration(selectedDest, chosenActivities, pace);
  }, [selectedDest, chosenActivities, pace]);

  const activeDays = manualDaysOverride ?? durationRec?.recommendedDays ?? selectedDest?.defaultDays ?? 7;

  const avgSavedRoomPrice = useMemo(() => {
    if (!useSavedAccomPrice || accommodations.length === 0) return null;
    const sum = accommodations.reduce((acc, a) => acc + a.pricePerNightChf, 0);
    return Math.round(sum / accommodations.length);
  }, [useSavedAccomPrice, accommodations]);

  const chosenActivitiesCost = useMemo(() => {
    if (chosenActivities.length === 0) return null;
    return chosenActivities.reduce((sum, a) => sum + a.extraCostChf, 0);
  }, [chosenActivities]);

  const numericManualFlight = manualFlightInput.trim() ? Number(manualFlightInput) : null;

  const liveBudget = useMemo(() => {
    if (!selectedDest) return null;
    return calculateTripBudget({
      baseCosts: selectedDest.baseCosts,
      days: activeDays,
      travelers,
      comfortLevel,
      flightTier,
      manualFlightChf: numericManualFlight,
      accommodationLevel,
      foodLevel,
      month,
      variants: selectedDest.variants,
      variantId,
      seasonMultipliers: selectedDest.seasonMultipliers,
      selectedActivitiesCostChf: chosenActivitiesCost,
      overrideNightlyRoomChf: avgSavedRoomPrice,
    });
  }, [
    selectedDest,
    activeDays,
    travelers,
    comfortLevel,
    flightTier,
    numericManualFlight,
    accommodationLevel,
    foodLevel,
    month,
    variantId,
    chosenActivitiesCost,
    avgSavedRoomPrice,
  ]);

  const compareBudgets = useMemo(() => {
    if (!selectedDest) return null;
    const calc = (n: number) =>
      calculateTripBudget({
        baseCosts: selectedDest.baseCosts,
        days: activeDays,
        travelers: n,
        comfortLevel,
        flightTier,
        manualFlightChf: numericManualFlight,
        accommodationLevel,
        foodLevel,
        month,
        variants: selectedDest.variants,
        variantId,
        seasonMultipliers: selectedDest.seasonMultipliers,
        selectedActivitiesCostChf: chosenActivitiesCost,
        overrideNightlyRoomChf: avgSavedRoomPrice,
      }).totalPerPerson;
    return { solo: calc(1), pair: calc(2), group4: calc(4) };
  }, [
    selectedDest,
    activeDays,
    comfortLevel,
    flightTier,
    numericManualFlight,
    accommodationLevel,
    foodLevel,
    month,
    variantId,
    chosenActivitiesCost,
    avgSavedRoomPrice,
  ]);

  const buildDraftTrip = (): PlannedTrip | null => {
    if (!selectedDest) return null;
    const checklistItems = [
      ...selectedDest.defaultChecklist,
      ...chosenActivities.map((a) => `Aktivität planen: ${a.title}`),
    ];
    return {
      id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      destinationId: selectedDest.id,
      year,
      month,
      days: activeDays,
      travelers,
      comfortLevel,
      variantId,
      manualVacationDays: null,
      notes:
        chosenActivities.length > 0
          ? `Geplante Schwerpunkte: ${chosenActivities.map((a) => a.title).join(', ')}.`
          : selectedDest.notes,
      checklist: checklistItems.map((text, idx) => ({
        id: `chk-${Date.now()}-${idx}`,
        text,
        done: false,
      })),
      selectedActivities: chosenActivities,
      pace,
      accommodations,
      inviteMessage: `Hey! Hättest du Bock im ${MONTH_NAMES_DE[month - 1]} ${year} (${activeDays} Tage) mit nach ${selectedDest.name} zu kommen?`,
      rsvps: [],
    };
  };

  const handleToggleActivity = (act: ActivityOption) => {
    setManualDaysOverride(null); // Let dynamic duration recalculate cleanly
    setSelectedActivityIds((prev) =>
      prev.includes(act.id) ? prev.filter((id) => id !== act.id) : [...prev, act.id]
    );
    if (act.lat && act.lng) {
      setFocusedPin({ lat: act.lat, lng: act.lng, label: act.title });
    }
  };

  const handleAddCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActTitle.trim()) return;
    const daysNum = Math.max(0.5, Number(newActDays) || 1);
    const costNum = Math.max(0, Number(newActCost) || 0);
    const created: ActivityOption = {
      id: `custom-act-${Date.now()}`,
      title: newActTitle.trim(),
      description: 'Eigene Aktivität',
      category: 'adventure',
      recommendedDays: daysNum,
      extraCostChf: costNum,
      custom: true,
    };
    setCustomActivities((prev) => [...prev, created]);
    setSelectedActivityIds((prev) => [...prev, created.id]);
    setManualDaysOverride(null);
    setNewActTitle('');
    setNewActDays('1.5');
    setNewActCost('60');
  };

  const handleAddAccommodation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim() || !accPrice.trim()) return;
    const item: SavedAccommodation = {
      id: `acc-${Date.now()}`,
      name: accName.trim(),
      provider: accProvider,
      pricePerNightChf: Math.max(10, Number(accPrice) || 100),
      url: accUrl.trim(),
    };
    setAccommodations((prev) => [...prev, item]);
    setUseSavedAccomPrice(true);
    setAccName('');
    setAccPrice('');
    setAccUrl('');
  };

  const handleCreateCustomDest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const category: DurationCategory = cDays <= 7 ? 'short' : cDays <= 16 ? 'medium' : 'long';
    const created: Destination = {
      id: `custom-${Date.now()}`,
      name: cName.trim(),
      subtitle: cSub.trim() || 'Individuelles Reiseziel',
      region: cRegion,
      flag: cFlag.trim() || '🌍',
      category,
      recommendedDaysMin: Math.max(2, cDays - 2),
      recommendedDaysMax: cDays + 2,
      defaultDays: cDays,
      bestMonths: [5, 6, 9, 10],
      shoulderMonths: [4, 7, 8],
      flightHoursFromCH: 'variabel',
      isRoadtrip: cRoadtrip,
      baseCosts: {
        flightPerPerson: cFlight,
        accommodationPerRoomPerNight: Math.round(cDaily * 0.85),
        transportPerVehiclePerDay: cRoadtrip ? Math.round(cDaily * 0.45) : 0,
        transitPerPersonPerDay: cRoadtrip ? 10 : Math.round(cDaily * 0.2),
        foodPerPersonPerDay: Math.round(cDaily * 0.28),
        activitiesPerPersonPerDay: Math.round(cDaily * 0.22),
      },
      routeSummary: 'Individuell zusammengestellte Route.',
      highlights: ['Eigenes Reiseziel'],
      bookingAdvice: 'Flüge & Unterkünfte je nach Saison früh vergleichen.',
      defaultChecklist: ['Reisedokumente prüfen', 'Anreise & Unterkunft buchen'],
      notes: '',
      status: 'idea',
      custom: true,
    };
    onAddCustomDestination(created);
    setShowCustomDestModal(false);
    setCName('');
    setCSub('');
    selectDestination(created);
  };

  // ================= VIEW 1: DESTINATION DISCOVERY =================
  if (!selectedDest) {
    return (
      <div className="space-y-6">
        {/* Clean Editorial Intro + Search */}
        <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-2xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
                Schritt 1 von 2 · Reiseziel finden
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#18181B]">
                Wohin soll deine nächste Reise gehen?
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Wähle nach Dauer ab der Schweiz, Reiseart oder Region – danach stellst du deine
                Aktivitäten zusammen und erhältst automatisch Reisedauer & CHF-Budget.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D5CC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:bg-white"
              >
                <Dices className="h-4 w-4 text-[#1B4332]" /> Überrasch mich
              </button>
              <button
                type="button"
                onClick={() => setShowCustomDestModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#143326]"
              >
                <Plus className="h-4 w-4" /> Eigenes Ziel
              </button>
            </div>
          </div>

          {/* Trip Type (City vs Country), Duration & Category Filters */}
          <div className="mt-5 space-y-3 border-t border-[#F0EFEA] pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-[#8A867E]">Reiseform:</span>
              {(
                [
                  ['all', 'Alle Ziele'],
                  ['city', 'Städtetrips (Europa · 2–4 T.)'],
                  ['country', 'Länder & Rundreisen (Herumdüsen)'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTripTypeFilter(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tripTypeFilter === val
                      ? 'bg-[#1B4332] text-white'
                      : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E8E6DF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-[#8A867E]">Dauer ab CH:</span>
              {(
                [
                  ['all', 'Alle Längen'],
                  ['short', 'Kurztrips (2–9 T.)'],
                  ['medium', 'Mittel (10–16 T.)'],
                  ['long', 'Gross (2.5–4 W.)'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDurationFilter(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    durationFilter === val
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E8E6DF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-[#8A867E]">Kategorie:</span>
              <button
                type="button"
                onClick={() => setThemeFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  themeFilter === 'all'
                    ? 'bg-[#1B4332] text-white'
                    : 'border border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332]/40'
                }`}
              >
                Alle
              </button>
              {ALL_THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setThemeFilter(themeFilter === t ? 'all' : t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    themeFilter === t
                      ? 'bg-[#1B4332] text-white'
                      : 'border border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332]/40'
                  }`}
                >
                  {THEME_LABELS[t]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A867E]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Land, Region oder Stichwort (A–Z)..."
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                >
                  <option value="all">Alle Weltregionen ({destinations.length} Ziele)</option>
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative sm:col-span-3">
                <input
                  type="number"
                  min={300}
                  step={250}
                  value={maxBudgetInput}
                  onChange={(e) => setMaxBudgetInput(e.target.value)}
                  placeholder="Max. Budget CHF"
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 pr-12 text-sm font-medium text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A867E]">
                  CHF
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs font-medium text-[#6B6A66]">
          <span>
            {filteredDestinations.length} passende{' '}
            {filteredDestinations.length === 1 ? 'Destination' : 'Destinationen'} (alphabetisch A–Z)
          </span>
          {(tripTypeFilter !== 'all' ||
            durationFilter !== 'all' ||
            themeFilter !== 'all' ||
            regionFilter !== 'all' ||
            search ||
            maxBudgetInput) && (
            <button
              type="button"
              onClick={() => {
                setTripTypeFilter('all');
                setDurationFilter('all');
                setThemeFilter('all');
                setRegionFilter('all');
                setSearch('');
                setMaxBudgetInput('');
              }}
              className="font-semibold text-[#1B4332] hover:underline"
            >
              Filter zurücksetzen
            </button>
          )}
        </div>

        {/* Clean Editorial Cards Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDestinations.map(({ dest, themes, est }) => {
            const isHiddenGem = themes.includes('hidden-gem');
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => selectDestination(dest)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-white p-5 text-left transition hover:border-[#1B4332] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl leading-none">{dest.flag}</span>
                      <div>
                        <h3 className="text-base font-bold text-[#18181B] group-hover:text-[#1B4332]">
                          {dest.name}
                        </h3>
                        <p className="text-xs text-[#6B6A66]">{dest.region}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {dest.tripType === 'city' && (
                        <span className="rounded-md bg-[#18181B] px-2 py-0.5 text-[10px] font-semibold text-white">
                          Städtetrip
                        </span>
                      )}
                      {isHiddenGem && (
                        <span className="rounded-md bg-[#EDF3F0] px-2 py-0.5 text-[10px] font-semibold text-[#1B4332]">
                          Hidden Gem
                        </span>
                      )}
                      {dest.reachableByCarFromCH && (
                        <span className="rounded-md bg-[#F3F2EE] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]">
                          Auto ab CH
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                    {dest.subtitle}
                  </p>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-[#F0EFEA] pt-3">
                  <div className="space-y-0.5 text-[11px] text-[#6B6A66]">
                    <div>
                      {dest.recommendedDaysMin}–{dest.recommendedDaysMax} Tage · {dest.flightHoursFromCH}
                    </div>
                    <div>
                      Ideal: {dest.bestMonths.slice(0, 4).map((m) => MONTH_SHORT_DE[m - 1]).join(', ')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="tabular-nums text-base font-bold text-[#18181B]">
                      ab {formatChf(est.totalPerPerson)}
                    </div>
                    <div className="text-[11px] font-semibold text-[#1B4332] group-hover:underline">
                      Aktivitäten wählen →
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Destination Modal */}
        {showCustomDestModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4 backdrop-blur-xs">
            <form
              onSubmit={handleCreateCustomDest}
              className="w-full max-w-md rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#18181B]">Eigenes Reiseziel anlegen</h3>
                <button
                  type="button"
                  onClick={() => setShowCustomDestModal(false)}
                  className="rounded-lg p-1 text-[#8A867E] hover:bg-[#F3F2EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  <div className="col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                      Reiseziel *
                    </label>
                    <input
                      required
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      placeholder="z. B. Korsika, Schweden, Laos"
                      className="w-full rounded-xl border border-[#E6E4DD] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">Flagge</label>
                    <input
                      value={cFlag}
                      onChange={(e) => setCFlag(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E4DD] px-2 py-2 text-center text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                      Kurzbeschreibung
                    </label>
                    <input
                      value={cSub}
                      onChange={(e) => setCSub(e.target.value)}
                      placeholder="z. B. Küsten & Berge"
                      className="w-full rounded-xl border border-[#E6E4DD] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">Region</label>
                    <select
                      value={cRegion}
                      onChange={(e) => setCRegion(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-sm"
                    >
                      {['Europa', 'Nordeuropa', 'Asien', 'Amerika', 'Afrika', 'Naher Osten', 'Ozeanien'].map(
                        (r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">Tage</label>
                    <input
                      type="number"
                      min={2}
                      max={40}
                      value={cDays}
                      onChange={(e) => setCDays(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E6E4DD] px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                      Anreise CHF
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={cFlight}
                      onChange={(e) => setCFlight(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E6E4DD] px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                      CHF / Tag
                    </label>
                    <input
                      type="number"
                      min={40}
                      step={10}
                      value={cDaily}
                      onChange={(e) => setCDaily(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E6E4DD] px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-[#57534E]">
                  <input
                    type="checkbox"
                    checked={cRoadtrip}
                    onChange={(e) => setCRoadtrip(e.target.checked)}
                    className="accent-[#1B4332]"
                  />
                  Roadtrip / Mietwagen (wird bei Gruppen geteilt)
                </label>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomDestModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F3F2EE]"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  Ziel öffnen
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ================= VIEW 2: INTERACTIVE ACTIVITY STUDIO =================
  const season = getSeasonStatus(month, selectedDest.bestMonths, selectedDest.shoulderMonths);
  const vacEst = estimateOptimalVacationDays(year, month, activeDays, settings.canton);
  const mapCoords = focusedPin ?? (selectedDest.coords ? { ...selectedDest.coords, label: selectedDest.name } : null);
  const accomLinks = buildAccommodationLinks({
    destinationName: selectedDest.name,
    year,
    month,
    days: activeDays,
    travelers,
    maxNightlyChf: liveBudget?.recommendedNightlyRoomChf ?? 150,
    coords: selectedDest.coords,
  });

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSelectedDestId(null)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
        >
          <ArrowLeft className="h-4 w-4" /> Anderes Reiseziel wählen
        </button>
        <span className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
          Schritt 2 von 2 · Aktivitäten, Dauer & Budget
        </span>
      </div>

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Activities Selection, Map & Accommodations */}
        <div className="space-y-6 lg:col-span-7">
          {/* Destination Header */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="text-4xl leading-none">{selectedDest.flag}</span>
                <div>
                  <h2 className="text-2xl font-bold text-[#18181B]">{selectedDest.name}</h2>
                  <p className="text-sm text-[#57534E]">
                    {selectedDest.subtitle} · Anreise ab CH: {selectedDest.flightHoursFromCH}
                  </p>
                </div>
              </div>
            </div>

            {/* Optional Style Variants (Botswana 4x4 vs Lodges, Lappland Winter vs Summer, Malediven) */}
            {selectedDest.variants && selectedDest.variants.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#F0EFEA] pt-4 sm:grid-cols-2">
                {selectedDest.variants.map((v) => {
                  const active = (variantId ?? selectedDest.variants![0].id) === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariantId(v.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-[#1B4332] bg-[#EDF3F0]/60'
                          : 'border-[#E6E4DD] bg-white hover:border-[#1B4332]/40'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#18181B]">{v.label}</div>
                      <div className="mt-0.5 text-[11px] text-[#57534E]">{v.description}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Activity Picker */}
          <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#18181B]">
                  Was möchtest du in {selectedDest.name} machen?
                </h3>
                <p className="text-xs text-[#6B6A66]">
                  Wähle Aktivitäten aus – Reisedauer und CHF-Budget passen sich sofort an.
                </p>
              </div>
              <span className="rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
                {chosenActivities.length} gewählt
              </span>
            </div>

            <div className="space-y-2.5">
              {allActivities.map((act) => {
                const isSelected = selectedActivityIds.includes(act.id);
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => handleToggleActivity(act)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-[#1B4332] bg-[#EDF3F0]/50'
                        : 'border-[#E6E4DD] bg-white hover:border-[#C9C6BC]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          isSelected
                            ? 'border-[#1B4332] bg-[#1B4332] text-white'
                            : 'border-[#D4D1C8] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#18181B]">{act.title}</span>
                          <span className="rounded bg-[#F3F2EE] px-1.5 py-0.5 text-[10px] font-medium text-[#57534E]">
                            {ACTIVITY_CATEGORY_LABELS[act.category]}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#6B6A66]">{act.description}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <div className="text-xs font-bold text-[#18181B]">
                        +{act.recommendedDays} {act.recommendedDays === 1 ? 'Tag' : 'Tage'}
                      </div>
                      <div className="text-[11px] text-[#6B6A66]">+{formatChf(act.extraCostChf)}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Add Own Activity */}
            <form
              onSubmit={handleAddCustomActivity}
              className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-dashed border-[#D8D5CC] bg-[#FAF9F6] p-3 sm:grid-cols-12"
            >
              <input
                value={newActTitle}
                onChange={(e) => setNewActTitle(e.target.value)}
                placeholder="+ Eigene Aktivität oder Region (z. B. Tauchen, Konzert...)"
                className="rounded-lg border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs sm:col-span-6"
              />
              <div className="flex items-center gap-1 sm:col-span-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="14"
                  value={newActDays}
                  onChange={(e) => setNewActDays(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2 py-1.5 text-xs font-semibold"
                />
                <span className="text-[11px] text-[#6B6A66]">T.</span>
              </div>
              <div className="flex items-center gap-1 sm:col-span-2">
                <input
                  type="number"
                  step="10"
                  min="0"
                  value={newActCost}
                  onChange={(e) => setNewActCost(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2 py-1.5 text-xs font-semibold"
                />
                <span className="text-[11px] text-[#6B6A66]">CHF</span>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B4332] sm:col-span-2"
              >
                Ergänzen
              </button>
            </form>
          </section>

          {/* Interactive OpenStreetMap + Smart Hotel / Airbnb Links (0 CHF) */}
          <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#18181B]">
                <MapPin className="h-4 w-4 text-[#1B4332]" />
                Karte & Unterkunfts-Suche (0 CHF)
              </h3>
              <a
                href={accomLinks.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
              >
                In Google Maps öffnen <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {mapCoords && (
              <div className="overflow-hidden rounded-xl border border-[#E6E4DD]">
                <iframe
                  title={`Karte ${mapCoords.label}`}
                  src={getOsmEmbedUrl(mapCoords.lat, mapCoords.lng, 1.8)}
                  className="h-56 w-full bg-[#F3F2EE]"
                  loading="lazy"
                />
                <div className="flex items-center justify-between bg-[#FAF9F6] px-3 py-1.5 text-[11px] text-[#6B6A66]">
                  <span>Fokus: {mapCoords.label} (Klicke oben auf Aktivitäten zum Zoomen)</span>
                  <span>OpenStreetMap</span>
                </div>
              </div>
            )}

            {/* Pre-filtered Booking / Airbnb / Google Hotels Smart Links */}
            <div className="mt-4 border-t border-[#F0EFEA] pt-4">
              <p className="mb-2.5 text-xs text-[#57534E]">
                Direkt vorgefiltert für <strong>{selectedDest.name}</strong> ({travelers} Pers.,{' '}
                {MONTH_NAMES_DE[month - 1]} {year}, Richtwert ~
                {formatChf(liveBudget?.recommendedNightlyRoomChf ?? 140)}/Nacht):
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={accomLinks.bookingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#1B4332] hover:bg-white"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#1B4332]" /> Booking.com
                  <ExternalLink className="h-3 w-3 text-[#8A867E]" />
                </a>
                <a
                  href={accomLinks.airbnbUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#1B4332] hover:bg-white"
                >
                  Airbnb (max. {formatChf(liveBudget?.recommendedNightlyRoomChf ?? 140)}/N.)
                  <ExternalLink className="h-3 w-3 text-[#8A867E]" />
                </a>
                <a
                  href={accomLinks.googleHotelsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#1B4332] hover:bg-white"
                >
                  Google Hotels
                  <ExternalLink className="h-3 w-3 text-[#8A867E]" />
                </a>
              </div>

              {/* Optional Saved Accommodations */}
              <form
                onSubmit={handleAddAccommodation}
                className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-[#FAF9F6] p-3 sm:grid-cols-12"
              >
                <input
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Gefundenes Hotel / Airbnb merken..."
                  className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
                />
                <select
                  value={accProvider}
                  onChange={(e) =>
                    setAccProvider(e.target.value as 'booking' | 'airbnb' | 'hotel')
                  }
                  className="rounded-lg border border-[#E6E4DD] bg-white px-2 py-1.5 text-xs sm:col-span-2"
                >
                  <option value="booking">Booking</option>
                  <option value="airbnb">Airbnb</option>
                  <option value="hotel">Hotel</option>
                </select>
                <input
                  type="number"
                  min={15}
                  value={accPrice}
                  onChange={(e) => setAccPrice(e.target.value)}
                  placeholder="CHF/Nacht"
                  className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs font-semibold sm:col-span-2"
                />
                <input
                  value={accUrl}
                  onChange={(e) => setAccUrl(e.target.value)}
                  placeholder="Link (optional)"
                  className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#18181B] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1B4332] sm:col-span-2"
                >
                  Merken
                </button>
              </form>

              {accommodations.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1B4332]">
                    <input
                      type="checkbox"
                      checked={useSavedAccomPrice}
                      onChange={(e) => setUseSavedAccomPrice(e.target.checked)}
                      className="accent-[#1B4332]"
                    />
                    Gemerkten Preis/Nacht direkt ins Reisebudget einrechnen
                  </label>
                  {accommodations.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-[#18181B]">
                        {a.name}{' '}
                        <span className="uppercase text-[#8A867E]">({a.provider})</span> ·{' '}
                        <strong>{formatChf(a.pricePerNightChf)}/Nacht</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAccommodations((prev) => prev.filter((x) => x.id !== a.id))
                        }
                        className="text-[#8A867E] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Live Duration & CHF Budget Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-sm">
            {/* Dynamic Recommended Duration */}
            <div className="rounded-xl bg-[#FAF9F6] p-4 ring-1 ring-[#ECEAE3]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                    <Clock className="h-3.5 w-3.5" /> Empfohlene Reisedauer
                  </span>
                  <div className="mt-1 tabular-nums text-3xl font-extrabold text-[#18181B]">
                    {activeDays} Tage
                  </div>
                  {durationRec && chosenActivities.length > 0 && (
                    <p className="mt-0.5 text-xs text-[#6B6A66]">
                      Empfehlung: {durationRec.minDays}–{durationRec.maxDays} T. ({durationRec.travelOverheadDays} T. Anreise + {durationRec.activityDaysRaw} T. Aktivitäten)
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setManualDaysOverride(Math.max(2, activeDays - 1))}
                    className="h-8 w-8 rounded-lg border border-[#E6E4DD] bg-white text-sm font-bold text-[#18181B] hover:border-[#1B4332]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualDaysOverride(Math.min(45, activeDays + 1))}
                    className="h-8 w-8 rounded-lg border border-[#E6E4DD] bg-white text-sm font-bold text-[#18181B] hover:border-[#1B4332]"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Pace Switcher */}
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-[#ECEAE3] p-1 text-[11px] font-semibold">
                {(
                  [
                    ['compact', 'Kompakt'],
                    ['balanced', 'Ausgewogen'],
                    ['relaxed', 'Entspannt'],
                  ] as const
                ).map(([p, label]) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPace(p);
                      setManualDaysOverride(null);
                    }}
                    className={`rounded-md py-1 transition ${
                      pace === p ? 'bg-white text-[#18181B] shadow-2xs' : 'text-[#57534E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* When & Swiss Holidays */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">Jahr</label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold"
                >
                  {settings.years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#57534E]">Monat</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-sm font-semibold"
                >
                  {MONTH_NAMES_DE.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-semibold ${
                  season === 'best'
                    ? 'text-[#1B4332]'
                    : season === 'shoulder'
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                ●{' '}
                {season === 'best'
                  ? 'Beste Reisezeit'
                  : season === 'shoulder'
                  ? 'Übergangssaison'
                  : 'Ungünstige Saison'}
              </span>
              <span className="text-[#57534E]">
                ~<strong>{vacEst.vacationDays}</strong> Ferientage ({settings.canton})
                {vacEst.savedByHolidays > 0 && (
                  <span className="ml-1 font-semibold text-[#1B4332]">
                    (−{vacEst.savedByHolidays} dank Feiertag)
                  </span>
                )}
              </span>
            </div>

            {/* Group Size & Comfort Slider */}
            <div className="space-y-4 border-t border-[#F0EFEA] pt-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#57534E]">
                    <Users className="h-3.5 w-3.5 text-[#1B4332]" /> Gruppengrösse
                  </span>
                  <span className="font-semibold text-[#18181B]">
                    {travelers} {travelers === 1 ? 'Person' : 'Personen'}
                  </span>
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setTravelers(n)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        travelers === n
                          ? 'bg-[#18181B] text-white'
                          : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E6E4DD]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Separate Non-Proportional Budget Controls: Flight (2 tiers + manual), Accommodation, Food */}
              <div className="space-y-3 rounded-xl bg-[#FAF9F6] p-3.5 ring-1 ring-[#ECEAE3]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#1B4332]" />
                    Budget individuell gewichten
                  </span>
                  <span className="text-[10px] text-[#8A867E]">unabhängig einstellbar</span>
                </div>

                {/* 1. Flight: Cheap vs Expensive (no artificial middle ground) + optional exact CHF */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
                    <span>Flug / Anreise</span>
                    <span className="tabular-nums text-[#18181B]">
                      {liveBudget ? formatChf(liveBudget.flight) : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFlightTier('cheap');
                        setManualFlightInput('');
                      }}
                      className={`col-span-4 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        !manualFlightInput && flightTier === 'cheap'
                          ? 'bg-[#1B4332] text-white'
                          : 'border border-[#E6E4DD] bg-white text-[#57534E]'
                      }`}
                    >
                      Günstig / Deal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlightTier('expensive');
                        setManualFlightInput('');
                      }}
                      className={`col-span-4 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        !manualFlightInput && flightTier === 'expensive'
                          ? 'bg-[#18181B] text-white'
                          : 'border border-[#E6E4DD] bg-white text-[#57534E]'
                      }`}
                    >
                      Direkt / Teuer
                    </button>
                    <input
                      type="number"
                      min={0}
                      step={20}
                      value={manualFlightInput}
                      onChange={(e) => setManualFlightInput(e.target.value)}
                      placeholder="Eigener CHF"
                      className="col-span-4 rounded-lg border border-[#E6E4DD] bg-white px-2 py-1 text-[11px] font-semibold text-[#18181B] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. Accommodation independent slider */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
                    <span>Unterkunft</span>
                    <span className="text-[#1B4332]">
                      {getComfortLabel(accommodationLevel)} ({accommodationLevel}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={accommodationLevel}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setAccommodationLevel(v);
                      setComfortLevel(Math.round((v + foodLevel) / 2));
                    }}
                    className="editorial-slider w-full"
                    aria-label="Unterkunft-Niveau"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-[#8A867E]">
                    <span>Hostel / Einfach</span>
                    <span>Solide</span>
                    <span>Boutique / Luxus</span>
                  </div>
                </div>

                {/* 3. Food independent slider */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
                    <span>Essen & Genuss</span>
                    <span className="text-[#1B4332]">
                      {foodLevel <= 25
                        ? 'Streetfood / Selbstversorger'
                        : foodLevel <= 65
                        ? 'Gemischt'
                        : 'Restaurants & Genuss'}{' '}
                      ({foodLevel}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={foodLevel}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setFoodLevel(v);
                      setComfortLevel(Math.round((accommodationLevel + v) / 2));
                    }}
                    className="editorial-slider w-full"
                    aria-label="Essen-Niveau"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-[#8A867E]">
                    <span>Sparsam</span>
                    <span>Gemischt</span>
                    <span>Schlemmen</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Budget Breakdown */}
            {liveBudget && (
              <div className="border-t border-[#F0EFEA] pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6A66]">
                    Geschätztes Budget p. P.
                  </span>
                  <span className="tabular-nums text-2xl font-extrabold text-[#1B4332]">
                    {formatChf(liveBudget.totalPerPerson)}
                  </span>
                </div>
                <div className="mt-0.5 flex justify-between text-[11px] text-[#8A867E]">
                  <span>Gruppe total ({travelers} Pers.): {formatChf(liveBudget.totalGroup)}</span>
                  {compareBudgets && (
                    <span>
                      1 P: {formatChf(compareBudgets.solo)} · 4 P: {formatChf(compareBudgets.group4)}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {[
                    ['Anreise / Flug ab CH', liveBudget.flight],
                    ['Unterkunft', liveBudget.accommodation],
                    ['Transport / Mietwagen', liveBudget.transport],
                    ['Verpflegung', liveBudget.food],
                    [`Aktivitäten (${chosenActivities.length} gewählt)`, liveBudget.activities],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="flex justify-between text-[#57534E]">
                      <span>{label}</span>
                      <span className="tabular-nums font-semibold text-[#18181B]">
                        {formatChf(Number(val))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Primary Actions */}
            <div className="space-y-2 border-t border-[#F0EFEA] pt-4">
              {isAdminMode && (
                <button
                  type="button"
                  onClick={() => {
                    const draft = buildDraftTrip();
                    if (draft) onSaveTripToPlan(draft, selectedDest.name);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#143326]"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Privat in Ferienplan {year} speichern
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const draft = buildDraftTrip();
                  if (draft) onCreateInviteFromDraft(draft, selectedDest);
                }}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  isAdminMode
                    ? 'border border-[#D8D5CC] bg-white text-[#18181B] hover:border-[#1B4332]'
                    : 'bg-[#1B4332] text-white hover:bg-[#143326]'
                }`}
              >
                <Send className="h-4 w-4" />
                Freunde fragen: „Hättest du Bock?“
              </button>
              {!isAdminMode && (
                <p className="flex items-center justify-center gap-1 pt-1 text-[11px] text-[#8A867E]">
                  <Sparkles className="h-3 w-3" /> Öffentliche Benutzeransicht · Private Jahresplanung nur im Admin-Bereich
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
