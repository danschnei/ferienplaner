import {
  ActivityCategory,
  ActivityOption,
  AppSettings,
  CostBreakdown,
  Destination,
  DestinationTheme,
  FlightTier,
  PlannedTrip,
  SwissCantonCode,
  TravelPace,
} from '../types';
import {
  calculateRecommendedDuration,
  calculateTripBudget,
  formatChf,
  formatRoughChf,
  formatRoughRangeChf,
  getSeasonStatus,
} from './budgetEngine';
import { getActivitiesForDestination, getDestinationThemes } from '../data/activityCatalog';
import { estimateOptimalVacationDays, MONTH_NAMES_DE } from '../data/swissHolidays';

export type DiscoveryScope = 'any' | 'city-europe' | 'country-roundtrip' | 'car-from-ch';

export type AssistantInterest =
  | 'nature'
  | 'culture'
  | 'beach'
  | 'roadtrip'
  | 'adventure'
  | 'food'
  | 'wildlife'
  | 'hidden-gem';

export type SeasonChoice = 'flexible' | 'spring' | 'summer' | 'autumn' | 'winter' | 'month';
export type DurationChoice = 'short' | 'medium' | 'long';
export type PriorityAnswer = 'accommodation' | 'balanced' | 'food-experiences';
export type DynamicFollowUpId = 'budget-balance' | 'roadtrip-vs-base' | 'arrival-mode';

export interface DynamicFollowUpOption {
  id: string;
  label: string;
  hint: string;
}

export interface DynamicFollowUpQuestion {
  id: DynamicFollowUpId;
  prompt: string;
  contextNote: string;
  options: DynamicFollowUpOption[];
  defaultOptionId: string;
}

export interface AssistantAnswers {
  // Step 1
  mode: 'specific' | 'open';
  selectedDestinationIds: string[];
  discoveryScope: DiscoveryScope;
  // Step 2
  interests: AssistantInterest[];
  freeTextWish: string;
  // Step 3
  maxBudgetPerPersonChf: number | null;
  travelers: number;
  // Step 4
  year: number;
  seasonChoice: SeasonChoice;
  exactMonth: number;
  durationChoice: DurationChoice;
  pace: TravelPace;
  priority: PriorityAnswer;
  dynamicFollowUpAnswer?: string;
}

export interface ItineraryPhase {
  dayRange: string;
  title: string;
  details: string;
  category: ActivityCategory | 'travel';
}

export interface GeneratedTripExample {
  id: string;
  badge: string;
  title: string;
  destination: Destination;
  year: number;
  month: number;
  days: number;
  travelers: number;
  comfortLevel: number;
  accommodationLevel: number;
  foodLevel: number;
  flightTier: FlightTier;
  pace: TravelPace;
  variantId?: string;
  seasonStatus: 'best' | 'shoulder' | 'off';
  vacationEstimate: {
    vacationDays: number;
    savedByHolidays: number;
    holidayNames: string[];
  };
  rationale: string;
  highlightsMatched: string[];
  selectedActivities: ActivityOption[];
  phases: ItineraryPhase[];
  budget: CostBreakdown;
  roughTotalLabel: string;
  roughBreakdown: {
    arrivalLabel: string;
    arrivalChf: number;
    arrivalFormatted: string;
    accommodationChf: number;
    accommodationFormatted: string;
    onSiteChf: number;
    onSiteFormatted: string;
  };
  fitsBudget: boolean;
}

export const INTEREST_OPTIONS: { id: AssistantInterest; label: string; shortHint: string }[] = [
  { id: 'nature', label: 'Natur & Berge', shortHint: 'Wandern, Seen & Pässe' },
  { id: 'culture', label: 'Stadt & Kultur', shortHint: 'Altstädte, Architektur & Flair' },
  { id: 'beach', label: 'Strand & Meer', shortHint: 'Buchten, Inseln & Sonne' },
  { id: 'roadtrip', label: 'Roadtrip', shortHint: 'Panoramastrassen & Freiheit' },
  { id: 'adventure', label: 'Abenteuer', shortHint: 'Trekking, Outdoor & Action' },
  { id: 'food', label: 'Kulinarik', shortHint: 'Wein, Märkte & lokale Küche' },
  { id: 'wildlife', label: 'Tierwelt', shortHint: 'Safari, Wale & Naturwunder' },
  { id: 'hidden-gem', label: 'Hidden Gems', shortHint: 'Weniger überlaufen & authentisch' },
];

export const DISCOVERY_SCOPE_OPTIONS: { id: DiscoveryScope; label: string; hint: string }[] = [
  { id: 'any', label: 'Egal — überrasch mich', hint: 'Alle 56 Ziele weltweit' },
  { id: 'city-europe', label: 'Städtetrip Europa', hint: '3–5 Tage, kurz erreichbar' },
  { id: 'country-roundtrip', label: 'Länder & Rundreisen', hint: 'Natur, Kultur & Roadtrips' },
  { id: 'car-from-ch', label: 'Autoreise ab CH', hint: 'Ohne Flug direkt ab der Schweiz' },
];

export const BUDGET_PRESETS: { value: number | null; label: string }[] = [
  { value: 800, label: 'bis 800 CHF' },
  { value: 1500, label: "bis 1'500 CHF" },
  { value: 2500, label: "bis 2'500 CHF" },
  { value: 4000, label: "bis 4'000 CHF" },
  { value: null, label: 'Offen' },
];

export const SEASON_OPTIONS: { id: SeasonChoice; label: string; months: number[] }[] = [
  { id: 'flexible', label: 'Flexibel (beste Zeit)', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { id: 'spring', label: 'Frühling (Mär–Mai)', months: [3, 4, 5] },
  { id: 'summer', label: 'Sommer (Jun–Aug)', months: [6, 7, 8] },
  { id: 'autumn', label: 'Herbst (Sep–Nov)', months: [9, 10, 11] },
  { id: 'winter', label: 'Winter (Dez–Feb)', months: [12, 1, 2] },
  { id: 'month', label: 'Genauer Monat', months: [] },
];

export const DURATION_OPTIONS: {
  id: DurationChoice;
  label: string;
  rangeLabel: string;
  minDays: number;
  maxDays: number;
  targetDays: number;
}[] = [
  { id: 'short', label: 'Kurztrip', rangeLabel: '3–5 Tage', minDays: 3, maxDays: 6, targetDays: 4 },
  { id: 'medium', label: '1–2 Wochen', rangeLabel: '7–14 Tage', minDays: 7, maxDays: 14, targetDays: 10 },
  { id: 'long', label: '2.5–4 Wochen', rangeLabel: '16–28 Tage', minDays: 16, maxDays: 28, targetDays: 20 },
];

const TRAIN_OR_CAR_FRIENDLY_IDS = new Set([
  'suedtirol-dolomiten',
  'slowenien-soca',
  'piemont-ligurien',
  'city-wien',
  'city-rom',
  'city-prag',
  'city-amsterdam',
  'city-budapest',
  'italien-amalfi',
  'kroatien',
]);

function isTrainOrCarFriendly(dest: Destination): boolean {
  return Boolean(dest.reachableByCarFromCH) || TRAIN_OR_CAR_FRIENDLY_IDS.has(dest.id);
}

function isNearbyEuropean(dest: Destination): boolean {
  if (dest.tripType === 'city') return true;
  if (isTrainOrCarFriendly(dest)) return true;
  const reg = dest.region.toLowerCase();
  if (reg.includes('europa') && dest.category === 'short') return true;
  return false;
}

function getAllowedMonths(answers: AssistantAnswers): number[] {
  if (answers.seasonChoice === 'month') {
    return [Math.max(1, Math.min(12, answers.exactMonth))];
  }
  const found = SEASON_OPTIONS.find((s) => s.id === answers.seasonChoice);
  return found && found.months.length > 0 ? found.months : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
}

function getDurationBounds(duration: DurationChoice): { min: number; max: number; target: number } {
  const opt = DURATION_OPTIONS.find((d) => d.id === duration) ?? DURATION_OPTIONS[1];
  return { min: opt.minDays, max: opt.maxDays, target: opt.targetDays };
}

function filterPoolByStep1(
  destinations: Destination[],
  answers: Pick<AssistantAnswers, 'mode' | 'selectedDestinationIds' | 'discoveryScope'>
): Destination[] {
  if (answers.mode === 'specific' && answers.selectedDestinationIds.length > 0) {
    const idSet = new Set(answers.selectedDestinationIds);
    const chosen = destinations.filter((d) => idSet.has(d.id));
    if (chosen.length > 0) return chosen;
  }

  switch (answers.discoveryScope) {
    case 'city-europe':
      return destinations.filter((d) => d.tripType === 'city');
    case 'country-roundtrip':
      return destinations.filter((d) => (d.tripType ?? 'country') === 'country');
    case 'car-from-ch': {
      const carExact = destinations.filter((d) => d.reachableByCarFromCH);
      if (carExact.length >= 3) return carExact;
      return destinations.filter((d) => isTrainOrCarFriendly(d));
    }
    case 'any':
    default:
      return destinations;
  }
}

function getFreeTextTokens(freeText: string): string[] {
  return freeText
    .toLowerCase()
    .split(/[\s,;/+]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

function destinationMatchesInterest(
  dest: Destination,
  themes: DestinationTheme[],
  activities: ActivityOption[],
  interest: AssistantInterest
): boolean {
  if (interest === 'food') {
    return (
      activities.some((a) => a.category === 'food') ||
      /wein|küche|food|kulinarik|tapas|trüffel|streetfood|whisky|kaffee|pasta/i.test(
        `${dest.subtitle} ${dest.highlights.join(' ')} ${dest.notes}`
      )
    );
  }
  if (interest === 'hidden-gem') {
    return themes.includes('hidden-gem');
  }
  return (
    themes.includes(interest) ||
    activities.some((a) => a.category === interest)
  );
}

function countFreeTextHits(
  dest: Destination,
  activities: ActivityOption[],
  tokens: string[]
): { hits: number; matchedLabels: string[] } {
  if (tokens.length === 0) return { hits: 0, matchedLabels: [] };
  const hay = [
    dest.name,
    dest.subtitle,
    dest.region,
    dest.routeSummary,
    dest.notes,
    ...dest.highlights,
    ...activities.map((a) => `${a.title} ${a.description}`),
  ]
    .join(' ')
    .toLowerCase();

  let hits = 0;
  const matchedLabels: string[] = [];
  for (const token of tokens) {
    if (hay.includes(token)) {
      hits++;
      matchedLabels.push(token);
    }
  }
  return { hits, matchedLabels };
}

/**
 * Generates a single, genuinely contextual follow-up question (Gegenfrage)
 * based on the user's answers in Steps 1–3.
 */
export function generateDynamicFollowUp(
  answers: Pick<
    AssistantAnswers,
    | 'mode'
    | 'selectedDestinationIds'
    | 'discoveryScope'
    | 'interests'
    | 'freeTextWish'
    | 'maxBudgetPerPersonChf'
    | 'travelers'
  >,
  destinations: Destination[],
  settings: AppSettings
): DynamicFollowUpQuestion {
  const pool = filterPoolByStep1(destinations, answers);
  const travelers = Math.max(1, Math.min(8, answers.travelers || settings.defaultTravelers));

  // Estimate realistic mid-comfort cost for the candidate pool
  const sampleCosts = pool.map((dest) => {
    const est = calculateTripBudget({
      baseCosts: dest.baseCosts,
      days: dest.defaultDays,
      travelers,
      comfortLevel: 50,
      flightTier: 'cheap',
      month: dest.bestMonths[0] ?? 5,
      variants: dest.variants,
      seasonMultipliers: dest.seasonMultipliers,
    });
    return { dest, cost: est.totalPerPerson };
  });

  const sortedCosts = [...sampleCosts].sort((a, b) => a.cost - b.cost);
  const minCost = sortedCosts[0]?.cost ?? 1200;
  const medianCost = sortedCosts[Math.floor(sortedCosts.length / 2)]?.cost ?? 1800;

  const targetDesc =
    answers.mode === 'specific' && pool.length > 0 && pool.length <= 3
      ? pool.map((d) => d.name).join(' / ')
      : answers.discoveryScope === 'city-europe'
      ? 'einen europäischen Städtetrip'
      : answers.discoveryScope === 'car-from-ch'
      ? 'eine Autoreise ab der Schweiz'
      : answers.discoveryScope === 'country-roundtrip'
      ? 'eine Länder-Rundreise'
      : 'deine Wunsch-Kombination';

  // 1) Tight budget check relative to chosen or top-matching destinations
  const budgetCap = answers.maxBudgetPerPersonChf;
  const isBudgetTight =
    budgetCap !== null &&
    ((answers.mode === 'specific' && medianCost > budgetCap * 0.95) ||
      (answers.mode === 'open' && minCost > budgetCap * 0.9) ||
      (answers.mode === 'open' &&
        answers.discoveryScope === 'country-roundtrip' &&
        budgetCap <= 1500));

  if (isBudgetTight && budgetCap !== null) {
    return {
      id: 'budget-balance',
      prompt: `Dein Richtwert von ${formatChf(budgetCap)} p. P. ist für ${targetDesc} eher sportlich. Wie sollen wir das am besten ausbalancieren?`,
      contextNote: `Bei typischer Mittelklasse-Planung liegen vergleichbare Reisen aktuell bei ca. ${formatRoughChf(
        answers.mode === 'specific' ? medianCost : minCost
      )} p. P.`,
      defaultOptionId: 'cheaper-stay',
      options: [
        {
          id: 'shorter',
          label: 'Kürzere Dauer',
          hint: 'Kompakter planen (2–3 Tage kürzer) und dafür vor Ort nicht sparen.',
        },
        {
          id: 'cheaper-stay',
          label: 'Günstigere Unterkunft',
          hint: 'Smarte Hotels, Guesthouses oder Airbnb – Budget bleibt für Erlebnisse.',
        },
        {
          id: 'off-season',
          label: 'Nebensaison nutzen',
          hint: 'Übergangsmonate mit spürbar tieferen Flug- & Unterkunftspreisen wählen.',
        },
        {
          id: 'raise-budget',
          label: 'Budget leicht erhöhen',
          hint: 'Volles Programm & beste Reisezeit – ca. 15–25 % mehr Spielraum einrechnen.',
        },
      ],
    };
  }

  // 2) European city trip or nearby destinations reachable by train/car from Switzerland
  const nearbyRatio =
    pool.length > 0 ? pool.filter((d) => isNearbyEuropean(d)).length / pool.length : 0;
  const isCityOrNearby =
    answers.discoveryScope === 'city-europe' ||
    answers.discoveryScope === 'car-from-ch' ||
    (answers.mode === 'specific' && nearbyRatio >= 0.6);

  if (isCityOrNearby) {
    return {
      id: 'arrival-mode',
      prompt: `Für ${targetDesc} ab der Schweiz gibt es zwei gute Optionen. Wie reist du am liebsten an?`,
      contextNote:
        'Je nach Anreise passen wir die Ziel-Auswahl, die Reisedauer und den ersten Reisetag an.',
      defaultOptionId: answers.discoveryScope === 'car-from-ch' ? 'train-car' : 'direct-flight',
      options: [
        {
          id: 'train-car',
          label: 'Entspannt per Zug / Auto ab CH',
          hint: 'Kein Flughafen-Stress, flexibles Gepäck und entspannter Start direkt ab der Schweiz.',
        },
        {
          id: 'direct-flight',
          label: 'Schnell per Direktflug',
          hint: 'Maximale Zeit vor Ort dank kurzem Flug ab Zürich, Basel oder Genf.',
        },
      ],
    };
  }

  // 3) Roadtrip / nature / country-trip style question
  const wantsRoadtrip =
    answers.interests.includes('roadtrip') ||
    answers.interests.includes('nature') ||
    pool.some((d) => d.isRoadtrip);

  return {
    id: 'roadtrip-vs-base',
    prompt: wantsRoadtrip
      ? `Wie möchtest du ${targetDesc} unterwegs am liebsten erleben?`
      : `Lieber unterwegs mit mehreren Stopps oder entspannt von einer Basis aus?`,
    contextNote:
      'Das bestimmt, wie wir deinen Tagesplan und die Etappen zwischen den Regionen aufbauen.',
    defaultOptionId: answers.interests.includes('roadtrip') ? 'roadtrip-stops' : 'fixed-base',
    options: [
      {
        id: 'roadtrip-stops',
        label: 'Selbstfahren & mehrere Stopps (Roadtrip)',
        hint: 'Mit Mietwagen oder Bahn von Highlight zu Highlight – maximal abwechslungsreich.',
      },
      {
        id: 'fixed-base',
        label: 'Feste Basis mit Tagesausflügen',
        hint: 'Weniger Kofferpacken: 1–2 schöne Standorte als Anker und gezielte Ausflüge.',
      },
    ],
  };
}

function pickOptimalMonth(
  dest: Destination,
  allowedMonths: number[],
  year: number,
  days: number,
  canton: SwissCantonCode,
  preferOffSeason: boolean
): number {
  let bestMonth = allowedMonths[0] ?? dest.bestMonths[0] ?? 5;
  let bestScore = -9999;

  for (const m of allowedMonths) {
    const status = getSeasonStatus(m, dest.bestMonths, dest.shoulderMonths);
    const seasonMult = dest.seasonMultipliers?.[m] ?? 1.0;
    const vac = estimateOptimalVacationDays(year, m, days, canton);

    let score = 0;
    if (preferOffSeason) {
      if (status === 'shoulder') score += 45;
      else if (status === 'best') score += 28;
      else score -= 18;
      score += (1.15 - seasonMult) * 45;
    } else {
      if (status === 'best') score += 50;
      else if (status === 'shoulder') score += 22;
      else score -= 35;
      score += (1.1 - seasonMult) * 18;
    }

    // Bonus for Canton holiday savings
    score += vac.savedByHolidays * 8;

    if (score > bestScore) {
      bestScore = score;
      bestMonth = m;
    }
  }

  return bestMonth;
}

function selectTailoredActivities(
  dest: Destination,
  answers: AssistantAnswers,
  targetDays: number,
  extraRich = false
): ActivityOption[] {
  const all = getActivitiesForDestination(dest);
  if (all.length === 0) return [];

  const tokens = getFreeTextTokens(answers.freeTextWish);

  const scored = all.map((act, idx) => {
    let score = 10 - idx * 0.4; // keep gentle preference for flagship order
    if (answers.interests.includes(act.category as AssistantInterest)) {
      score += 24;
    }
    if (answers.priority === 'food-experiences' && (act.category === 'food' || act.category === 'adventure')) {
      score += 8;
    }
    const hay = `${act.title} ${act.description}`.toLowerCase();
    for (const token of tokens) {
      if (hay.includes(token)) score += 30;
    }
    return { act, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick activities whose combined recommended days fit nicely within targetDays
  const travelOverhead = dest.tripType === 'city' ? 0.5 : dest.category === 'long' ? 2 : 1;
  const availableActDays = Math.max(1.5, targetDays - travelOverhead);
  const chosen: ActivityOption[] = [];
  let accDays = 0;
  const maxItems = extraRich ? Math.min(5, all.length) : Math.min(4, all.length);

  for (const item of scored) {
    if (chosen.length >= maxItems) break;
    if (chosen.length === 0 || accDays + item.act.recommendedDays <= availableActDays * 1.15) {
      chosen.push(item.act);
      accDays += item.act.recommendedDays;
    }
  }

  // Ensure at least 2 activities when catalog has >=2 and trip >=4 days
  if (chosen.length < 2 && scored.length >= 2 && targetDays >= 4) {
    const second = scored.find((s) => !chosen.some((c) => c.id === s.act.id));
    if (second) chosen.push(second.act);
  }

  return chosen;
}

function formatDayRange(startDay: number, endDay: number): string {
  if (endDay <= startDay) return `Tag ${startDay}`;
  return `Tag ${startDay}–${endDay}`;
}

function buildItineraryPhases(
  dest: Destination,
  activities: ActivityOption[],
  totalDays: number,
  answers: AssistantAnswers,
  followUpId: DynamicFollowUpId
): ItineraryPhase[] {
  const days = Math.max(3, Math.round(totalDays));
  const useTrainCar =
    (followUpId === 'arrival-mode' && answers.dynamicFollowUpAnswer === 'train-car') ||
    (answers.mode === 'open' && answers.discoveryScope === 'car-from-ch') ||
    Boolean(dest.reachableByCarFromCH);
  const isFixedBase =
    followUpId === 'roadtrip-vs-base' && answers.dynamicFollowUpAnswer === 'fixed-base';

  const arrivalText = useTrainCar && isTrainOrCarFriendly(dest)
    ? `Entspannte Anreise per Zug oder Auto ab der Schweiz nach ${dest.name}. Check-in & erster Abendspaziergang.`
    : `Anreise ab der Schweiz (${dest.flightHoursFromCH}) nach ${dest.name}. ${
        dest.isRoadtrip && !isFixedBase
          ? 'Mietwagen übernehmen, ankommen & erste Etappe.'
          : 'Transfer zur Unterkunft, ankommen & entspannter Einstieg.'
      }`;

  const phases: ItineraryPhase[] = [];

  if (days <= 4 && activities.length > 0) {
    // Compact city/short-trip day-by-day plan
    const first = activities[0];
    phases.push({
      dayRange: 'Tag 1',
      title: `Anreise & ${first.title}`,
      details: `${useTrainCar && isTrainOrCarFriendly(dest) ? 'Anreise per Zug/Auto ab CH' : `Kurze Anreise (${dest.flightHoursFromCH})`}, Check-in und direkt eintauchen: ${first.description}.`,
      category: first.category,
    });

    const middleActivities = activities.slice(1);
    let currentDay = 2;
    const remainingMiddleDays = days - 2; // reserve last day for wrap-up + return

    if (remainingMiddleDays > 0) {
      for (let i = 0; i < remainingMiddleDays; i++) {
        const act = middleActivities[i];
        if (act) {
          phases.push({
            dayRange: `Tag ${currentDay}`,
            title: act.title,
            details: act.description,
            category: act.category,
          });
        } else {
          phases.push({
            dayRange: `Tag ${currentDay}`,
            title: isFixedBase ? `Tagesausflug & lokales Flair` : `Freie Entdeckung in ${dest.name}`,
            details: dest.highlights[i % dest.highlights.length]
              ? `Zeit für ${dest.highlights[i % dest.highlights.length]}, Cafés & eigene Entdeckungen.`
              : 'Genügend Puffer für spontane Lieblingsorte und gute Küche.',
            category: 'culture',
          });
        }
        currentDay++;
      }
    }

    const lastAct = middleActivities[remainingMiddleDays];
    phases.push({
      dayRange: `Tag ${days}`,
      title: lastAct ? `${lastAct.title} & Rückreise` : `Ausklang & Rückreise in die Schweiz`,
      details: lastAct
        ? `Vormittags ${lastAct.description.toLowerCase()}, danach entspannte Rückreise in die Schweiz.`
        : `Gemütliches Frühstück, letzte Eindrücke in ${dest.name} und Rückreise in die Schweiz.`,
      category: 'travel',
    });

    return phases;
  }

  // Standard medium/long trip phase builder (5+ days)
  phases.push({
    dayRange: 'Tag 1',
    title: `Anreise & Ankommen in ${dest.name}`,
    details: arrivalText,
    category: 'travel',
  });

  const coreDays = Math.max(2, days - 2); // Tag 2 .. Tag (days - 1)
  const actsToPlace = activities.length > 0 ? activities : getActivitiesForDestination(dest).slice(0, 3);
  const weightSum = actsToPlace.reduce((s, a) => s + Math.max(0.5, a.recommendedDays), 0) || 1;

  // Allocate integer days across activities so sum equals coreDays
  const rawAlloc = actsToPlace.map((a) => (Math.max(0.5, a.recommendedDays) / weightSum) * coreDays);
  const intAlloc = rawAlloc.map((v) => Math.max(1, Math.floor(v)));
  let allocated = intAlloc.reduce((s, v) => s + v, 0);

  // If too many activities for coreDays, trim activities list
  while (allocated > coreDays && intAlloc.length > 1) {
    intAlloc.pop();
    allocated = intAlloc.reduce((s, v) => s + v, 0);
  }
  if (allocated > coreDays) {
    intAlloc[0] = coreDays;
    allocated = coreDays;
  }

  // Distribute leftover days to highest-remainder items
  const remainders = rawAlloc
    .slice(0, intAlloc.length)
    .map((v, idx) => ({ idx, rem: v - intAlloc[idx] }))
    .sort((a, b) => b.rem - a.rem);

  let remIdx = 0;
  while (allocated < coreDays && remainders.length > 0) {
    intAlloc[remainders[remIdx % remainders.length].idx] += 1;
    allocated++;
    remIdx++;
  }

  let cursor = 2;
  for (let i = 0; i < intAlloc.length; i++) {
    const span = intAlloc[i];
    const act = actsToPlace[i];
    const end = cursor + span - 1;
    const stylePrefix =
      isFixedBase && i > 0
        ? 'Als Tagesausflug ab deiner Basis: '
        : dest.isRoadtrip && !isFixedBase && i > 0
        ? 'Weiterfahrt & Etappe: '
        : '';

    phases.push({
      dayRange: formatDayRange(cursor, end),
      title: act.title,
      details: `${stylePrefix}${act.description}.`,
      category: act.category,
    });
    cursor = end + 1;
  }

  phases.push({
    dayRange: `Tag ${days}`,
    title: `Ausklang & Rückreise in die Schweiz`,
    details:
      useTrainCar && isTrainOrCarFriendly(dest)
        ? `Gemütliche Rückfahrt in die Schweiz – ohne Zeitdruck.`
        : `Letzter Morgen vor Ort, Rückgabe Mietwagen/Transfer und Rückflug in die Schweiz.`,
    category: 'travel',
  });

  return phases;
}

interface VariantPreset {
  badge: string;
  labelPrefix: string;
  comfortBias: number; // -25..+20
  daysBias: number; // -2..+2
  preferOffSeason: boolean;
  preferCheapVariant?: boolean;
  extraRich?: boolean;
}

function buildSingleExample(params: {
  index: number;
  dest: Destination;
  answers: AssistantAnswers;
  settings: AppSettings;
  followUp: DynamicFollowUpQuestion;
  preset: VariantPreset;
}): GeneratedTripExample {
  const { index, dest, answers, settings, followUp, preset } = params;
  const bounds = getDurationBounds(answers.durationChoice);
  const followUpAnswer = answers.dynamicFollowUpAnswer ?? followUp.defaultOptionId;

  // Base comfort from priority & budget strategy
  let comfort = 50 + preset.comfortBias;
  let accomLevel = comfort;
  let foodLevel = comfort;
  let flightTier: FlightTier = 'cheap';

  if (answers.priority === 'accommodation') {
    accomLevel = Math.min(85, comfort + 15);
    foodLevel = Math.max(25, comfort - 10);
  } else if (answers.priority === 'food-experiences') {
    accomLevel = Math.max(20, comfort - 15);
    foodLevel = Math.min(85, comfort + 15);
  }

  let preferOffSeason = preset.preferOffSeason;
  let daysShift = preset.daysBias;

  if (followUp.id === 'budget-balance') {
    if (followUpAnswer === 'shorter') {
      daysShift -= 2;
    } else if (followUpAnswer === 'cheaper-stay') {
      accomLevel = Math.max(15, accomLevel - 22);
      comfort = Math.round((accomLevel + foodLevel) / 2);
    } else if (followUpAnswer === 'off-season') {
      preferOffSeason = true;
    } else if (followUpAnswer === 'raise-budget') {
      comfort = Math.min(75, comfort + 8);
      accomLevel = Math.min(80, accomLevel + 8);
      foodLevel = Math.min(80, foodLevel + 8);
    }
  } else if (followUp.id === 'arrival-mode' && followUpAnswer === 'direct-flight') {
    flightTier = comfort >= 65 ? 'expensive' : 'cheap';
  }

  comfort = Math.max(15, Math.min(85, Math.round(comfort)));
  accomLevel = Math.max(15, Math.min(85, Math.round(accomLevel)));
  foodLevel = Math.max(15, Math.min(85, Math.round(foodLevel)));

  // Pick sensible duration aligned with both destination and user's duration choice
  const clampedDefault = Math.max(bounds.min, Math.min(bounds.max, dest.defaultDays));
  let targetDays = Math.round((clampedDefault + bounds.target) / 2) + daysShift;
  if (answers.pace === 'relaxed') targetDays += 1;
  if (answers.pace === 'compact') targetDays -= 1;
  targetDays = Math.max(
    Math.max(3, Math.min(bounds.min, dest.recommendedDaysMin)),
    Math.min(Math.max(bounds.max, dest.recommendedDaysMax), targetDays)
  );
  // Keep within reasonable bounds of user choice
  targetDays = Math.max(bounds.min, Math.min(bounds.max, targetDays));

  // Select tailored activities
  const selectedActivities = selectTailoredActivities(dest, answers, targetDays, preset.extraRich);
  const recDuration = calculateRecommendedDuration(dest, selectedActivities, answers.pace);
  // Blend recommended duration lightly without breaking user's chosen duration bucket
  const finalDays = Math.max(
    bounds.min,
    Math.min(bounds.max, Math.round((targetDays * 2 + recDuration.recommendedDays) / 3))
  );

  // Pick optimal month within user's season choice
  const allowedMonths = getAllowedMonths(answers);
  const month = pickOptimalMonth(
    dest,
    allowedMonths,
    answers.year,
    finalDays,
    settings.canton,
    preferOffSeason
  );

  // Variant selection (e.g. Malediven local vs resort, Botswana selfdrive vs lodges)
  let variantId = dest.variants?.[0]?.id;
  if (dest.variants && dest.variants.length > 1) {
    if (preset.preferCheapVariant || (answers.maxBudgetPerPersonChf !== null && answers.maxBudgetPerPersonChf <= 2500)) {
      const cheapest = [...dest.variants].sort(
        (a, b) => a.accommodationMultiplier - b.accommodationMultiplier
      )[0];
      variantId = cheapest?.id;
    } else if (preset.comfortBias > 0) {
      const nicer = [...dest.variants].sort(
        (a, b) => b.accommodationMultiplier - a.accommodationMultiplier
      )[0];
      variantId = nicer?.id;
    }
  }

  const chosenActivitiesCost =
    selectedActivities.length > 0
      ? selectedActivities.reduce((sum, a) => sum + a.extraCostChf, 0)
      : null;

  const travelers = Math.max(1, Math.min(8, answers.travelers));
  let budget = calculateTripBudget({
    baseCosts: dest.baseCosts,
    days: finalDays,
    travelers,
    comfortLevel: comfort,
    flightTier,
    accommodationLevel: accomLevel,
    foodLevel,
    month,
    variants: dest.variants,
    variantId,
    seasonMultipliers: dest.seasonMultipliers,
    selectedActivitiesCostChf: chosenActivitiesCost,
  });

  // If budget-tip variant still exceeds cap and we haven't lowered accomLevel to minimum, nudge gently
  if (
    answers.maxBudgetPerPersonChf !== null &&
    budget.totalPerPerson > answers.maxBudgetPerPersonChf &&
    (preset.comfortBias < 0 || followUpAnswer === 'cheaper-stay')
  ) {
    accomLevel = Math.max(15, accomLevel - 15);
    foodLevel = Math.max(20, foodLevel - 10);
    comfort = Math.round((accomLevel + foodLevel) / 2);
    budget = calculateTripBudget({
      baseCosts: dest.baseCosts,
      days: finalDays,
      travelers,
      comfortLevel: comfort,
      flightTier: 'cheap',
      accommodationLevel: accomLevel,
      foodLevel,
      month,
      variants: dest.variants,
      variantId,
      seasonMultipliers: dest.seasonMultipliers,
      selectedActivitiesCostChf: chosenActivitiesCost,
    });
  }

  const seasonStatus = getSeasonStatus(month, dest.bestMonths, dest.shoulderMonths);
  const vacRaw = estimateOptimalVacationDays(answers.year, month, finalDays, settings.canton);
  const holidayNames = vacRaw.holidaysInMonth.map((h) => h.name);

  const phases = buildItineraryPhases(dest, selectedActivities, finalDays, answers, followUp.id);

  // Build natural German rationale
  const monthName = MONTH_NAMES_DE[month - 1] ?? `${month}`;
  const rationaleParts: string[] = [];

  if (seasonStatus === 'best') {
    rationaleParts.push(`${monthName} zählt zur besten Reisezeit für ${dest.name}.`);
  } else if (seasonStatus === 'shoulder') {
    rationaleParts.push(
      `${monthName} ist eine clevere Übergangszeit mit weniger Andrang und meist faireren Preisen.`
    );
  } else {
    rationaleParts.push(
      `Im ${monthName} liegt ${dest.name} ausserhalb der Hauptsaison – dafür sehr ruhig und oft günstiger.`
    );
  }

  if (vacRaw.savedByHolidays > 0 && holidayNames.length > 0) {
    rationaleParts.push(
      `Im Kanton ${settings.canton} sparst du dank ${holidayNames[0]} ca. ${vacRaw.savedByHolidays} Ferientag${
        vacRaw.savedByHolidays > 1 ? 'e' : ''
      } (nur ca. ${vacRaw.vacationDays} Ferientage nötig).`
    );
  } else {
    rationaleParts.push(
      `Für ${finalDays} Tage brauchst du im Kanton ${settings.canton} ca. ${vacRaw.vacationDays} Ferientage.`
    );
  }

  const fitsBudget =
    answers.maxBudgetPerPersonChf === null ||
    budget.totalPerPerson <= answers.maxBudgetPerPersonChf * 1.08;

  if (answers.maxBudgetPerPersonChf !== null) {
    if (budget.totalPerPerson <= answers.maxBudgetPerPersonChf) {
      rationaleParts.push(
        `Passt gut in dein grobes Budget von ${formatChf(answers.maxBudgetPerPersonChf)} p. P.`
      );
    } else if (budget.totalPerPerson <= answers.maxBudgetPerPersonChf * 1.15) {
      rationaleParts.push(
        `Liegt knapp an deinem Richtwert von ${formatChf(answers.maxBudgetPerPersonChf)} p. P.`
      );
    } else {
      rationaleParts.push(
        `Liegt über ${formatChf(answers.maxBudgetPerPersonChf)} p. P. – lässt sich über einfachere Unterkünfte oder kürzere Dauer weiter drücken.`
      );
    }
  }

  // Highlight matched interests or free-text wish
  const matchedLabels: string[] = [];
  const themes = getDestinationThemes(dest);
  for (const intr of answers.interests) {
    if (destinationMatchesInterest(dest, themes, selectedActivities, intr)) {
      const found = INTEREST_OPTIONS.find((o) => o.id === intr);
      if (found) matchedLabels.push(found.label);
    }
  }
  const freeHits = countFreeTextHits(dest, selectedActivities, getFreeTextTokens(answers.freeTextWish));
  if (freeHits.hits > 0 && answers.freeTextWish.trim()) {
    matchedLabels.push(`Wunsch „${answers.freeTextWish.trim()}“`);
  }

  const onSiteChf = budget.transport + budget.food + budget.activities;
  const arrivalIsGround =
    Boolean(dest.reachableByCarFromCH) ||
    (followUp.id === 'arrival-mode' &&
      followUpAnswer === 'train-car' &&
      isTrainOrCarFriendly(dest));

  const subtitleHook =
    selectedActivities[0]?.title.split('(')[0].split('&')[0].trim() || dest.subtitle.split(',')[0];
  const shortTitle =
    subtitleHook.toLowerCase().includes(dest.name.toLowerCase()) ||
    dest.name.toLowerCase().includes(subtitleHook.toLowerCase())
      ? `${dest.name} (${finalDays} Tage)`
      : `${dest.name} & ${subtitleHook} (${finalDays} Tage)`;

  return {
    id: `example-${index + 1}-${dest.id}-${month}-${finalDays}`,
    badge: `Beispiel ${index + 1} · ${preset.badge}`,
    title: `Beispiel ${index + 1}: ${preset.labelPrefix} · ${shortTitle}`,
    destination: dest,
    year: answers.year,
    month,
    days: finalDays,
    travelers,
    comfortLevel: comfort,
    accommodationLevel: accomLevel,
    foodLevel,
    flightTier,
    pace: answers.pace,
    variantId,
    seasonStatus,
    vacationEstimate: {
      vacationDays: vacRaw.vacationDays,
      savedByHolidays: vacRaw.savedByHolidays,
      holidayNames,
    },
    rationale: rationaleParts.join(' '),
    highlightsMatched: matchedLabels.slice(0, 4),
    selectedActivities,
    phases,
    budget,
    roughTotalLabel: formatRoughRangeChf(budget.totalPerPerson),
    roughBreakdown: {
      arrivalLabel: arrivalIsGround ? 'Anreise (Zug / Auto)' : 'Anreise / Flug',
      arrivalChf: budget.flight,
      arrivalFormatted: formatRoughChf(budget.flight),
      accommodationChf: budget.accommodation,
      accommodationFormatted: formatRoughChf(budget.accommodation),
      onSiteChf,
      onSiteFormatted: formatRoughChf(onSiteChf),
    },
    fitsBudget,
  };
}

function scoreDestinationForOpenDiscovery(
  dest: Destination,
  answers: AssistantAnswers,
  settings: AppSettings,
  followUp: DynamicFollowUpQuestion
): { dest: Destination; score: number; roughCost: number } {
  const themes = getDestinationThemes(dest);
  const activities = getActivitiesForDestination(dest);
  const bounds = getDurationBounds(answers.durationChoice);
  const allowedMonths = getAllowedMonths(answers);
  const followUpAnswer = answers.dynamicFollowUpAnswer ?? followUp.defaultOptionId;
  const preferOffSeason = followUp.id === 'budget-balance' && followUpAnswer === 'off-season';

  let score = 0;

  // 1) Interest match
  for (const intr of answers.interests) {
    if (destinationMatchesInterest(dest, themes, activities, intr)) {
      score += 22;
    }
  }

  // 2) Free-text wish match
  const freeTokens = getFreeTextTokens(answers.freeTextWish);
  const freeHits = countFreeTextHits(dest, activities, freeTokens);
  score += freeHits.hits * 38;

  // 3) Duration compatibility
  if (dest.defaultDays >= bounds.min && dest.defaultDays <= bounds.max) {
    score += 24;
  } else if (
    dest.recommendedDaysMin <= bounds.max &&
    dest.recommendedDaysMax >= bounds.min
  ) {
    score += 12;
  } else {
    score -= 22;
  }

  // 4) Season & Canton holidays
  const daysForCalc = Math.max(bounds.min, Math.min(bounds.max, dest.defaultDays));
  const bestMonth = pickOptimalMonth(
    dest,
    allowedMonths,
    answers.year,
    daysForCalc,
    settings.canton,
    preferOffSeason
  );
  const season = getSeasonStatus(bestMonth, dest.bestMonths, dest.shoulderMonths);
  if (season === 'best') score += 26;
  else if (season === 'shoulder') score += preferOffSeason ? 28 : 12;
  else score -= 24;

  const vac = estimateOptimalVacationDays(answers.year, bestMonth, daysForCalc, settings.canton);
  score += vac.savedByHolidays * 5;

  // 5) Budget match
  const comfortForScore =
    followUp.id === 'budget-balance' && followUpAnswer === 'cheaper-stay' ? 30 : 50;
  const est = calculateTripBudget({
    baseCosts: dest.baseCosts,
    days: daysForCalc,
    travelers: Math.max(1, Math.min(8, answers.travelers)),
    comfortLevel: comfortForScore,
    flightTier: 'cheap',
    month: bestMonth,
    variants: dest.variants,
    seasonMultipliers: dest.seasonMultipliers,
  });

  if (answers.maxBudgetPerPersonChf !== null) {
    const ratio = est.totalPerPerson / answers.maxBudgetPerPersonChf;
    if (ratio <= 0.92) score += 28;
    else if (ratio <= 1.08) score += 16;
    else if (ratio <= 1.25) score -= followUpAnswer === 'raise-budget' ? 2 : 18;
    else score -= 45;
  }

  // 6) Dynamic follow-up preference
  if (followUp.id === 'arrival-mode') {
    if (followUpAnswer === 'train-car') {
      score += isTrainOrCarFriendly(dest) ? 26 : -14;
    } else if (followUpAnswer === 'direct-flight') {
      score += dest.tripType === 'city' || dest.region.includes('Europa') ? 10 : 0;
    }
  } else if (followUp.id === 'roadtrip-vs-base') {
    if (followUpAnswer === 'roadtrip-stops') {
      score += dest.isRoadtrip ? 18 : -8;
    } else {
      score += !dest.isRoadtrip || dest.tripType === 'city' ? 14 : 0;
    }
  }

  return { dest, score, roughCost: est.totalPerPerson };
}

/**
 * Generates 2 to 3 concrete, tailored trip examples matching ALL answers.
 */
export function generateTripExamples(
  answers: AssistantAnswers,
  destinations: Destination[],
  settings: AppSettings
): GeneratedTripExample[] {
  const followUp = generateDynamicFollowUp(answers, destinations, settings);

  // Case A: User picked 1–3 specific destinations
  if (answers.mode === 'specific' && answers.selectedDestinationIds.length > 0) {
    const chosen = answers.selectedDestinationIds
      .map((id) => destinations.find((d) => d.id === id))
      .filter((d): d is Destination => Boolean(d))
      .slice(0, 3);

    if (chosen.length === 1) {
      const mainDest = chosen[0];
      const examples: GeneratedTripExample[] = [
        buildSingleExample({
          index: 0,
          dest: mainDest,
          answers,
          settings,
          followUp,
          preset: {
            badge: 'Klassiker',
            labelPrefix: 'Klassiker',
            comfortBias: 0,
            daysBias: 0,
            preferOffSeason: false,
          },
        }),
        buildSingleExample({
          index: 1,
          dest: mainDest,
          answers,
          settings,
          followUp,
          preset: {
            badge: 'Budget-Tipp',
            labelPrefix: 'Budget-Tipp',
            comfortBias: -22,
            daysBias: -1,
            preferOffSeason: true,
            preferCheapVariant: true,
          },
        }),
      ];

      // 3rd example: either a strong matching alternative destination OR a relaxed/deeper version
      const others = destinations.filter((d) => d.id !== mainDest.id);
      const scoredAlts = others
        .map((d) => scoreDestinationForOpenDiscovery(d, answers, settings, followUp))
        .sort((a, b) => b.score - a.score);

      const bestAlt = scoredAlts[0];
      if (bestAlt && bestAlt.score >= 30) {
        examples.push(
          buildSingleExample({
            index: 2,
            dest: bestAlt.dest,
            answers,
            settings,
            followUp,
            preset: {
              badge: 'Smarte Alternative',
              labelPrefix: 'Alternative',
              comfortBias: 0,
              daysBias: 0,
              preferOffSeason: false,
            },
          })
        );
      } else {
        examples.push(
          buildSingleExample({
            index: 2,
            dest: mainDest,
            answers,
            settings,
            followUp,
            preset: {
              badge: 'Komfort & Genuss',
              labelPrefix: 'Genuss-Variante',
              comfortBias: 18,
              daysBias: 1,
              preferOffSeason: false,
              extraRich: true,
            },
          })
        );
      }
      return examples;
    }

    if (chosen.length === 2) {
      return [
        buildSingleExample({
          index: 0,
          dest: chosen[0],
          answers,
          settings,
          followUp,
          preset: {
            badge: 'Klassiker',
            labelPrefix: 'Klassiker',
            comfortBias: 0,
            daysBias: 0,
            preferOffSeason: false,
          },
        }),
        buildSingleExample({
          index: 1,
          dest: chosen[1],
          answers,
          settings,
          followUp,
          preset: {
            badge: 'Vergleichs-Option',
            labelPrefix: 'Option B',
            comfortBias: 0,
            daysBias: 0,
            preferOffSeason: false,
          },
        }),
        buildSingleExample({
          index: 2,
          dest: chosen[0].baseCosts.flightPerPerson <= chosen[1].baseCosts.flightPerPerson
            ? chosen[0]
            : chosen[1],
          answers,
          settings,
          followUp,
          preset: {
            badge: 'Budget-Tipp',
            labelPrefix: 'Budget-Tipp',
            comfortBias: -22,
            daysBias: -1,
            preferOffSeason: true,
            preferCheapVariant: true,
          },
        }),
      ];
    }

    // 3 specific destinations
    return chosen.map((dest, idx) =>
      buildSingleExample({
        index: idx,
        dest,
        answers,
        settings,
        followUp,
        preset: {
          badge: idx === 0 ? 'Favorit' : idx === 1 ? 'Alternative' : 'Erlebnis-Tipp',
          labelPrefix: idx === 0 ? 'Favorit' : idx === 1 ? 'Option 2' : 'Option 3',
          comfortBias: 0,
          daysBias: 0,
          preferOffSeason: false,
        },
      })
    );
  }

  // Case B: Open discovery across matching scope
  const pool = filterPoolByStep1(destinations, answers);
  const scored = pool
    .map((dest) => scoreDestinationForOpenDiscovery(dest, answers, settings, followUp))
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];

  // 1) Top Match
  const first = scored[0];
  const pickedIds = new Set<string>([first.dest.id]);

  // 2) Best value / Budget-Tipp among top 12 candidates
  const topCandidates = scored.slice(0, Math.min(12, scored.length)).filter((s) => !pickedIds.has(s.dest.id));
  const budgetCandidate =
    [...topCandidates].sort((a, b) => a.roughCost - b.roughCost)[0] ??
    scored.find((s) => !pickedIds.has(s.dest.id));

  if (budgetCandidate) pickedIds.add(budgetCandidate.dest.id);

  // 3) Geheimtipp or diverse region among top 14 candidates
  const remainingTop = scored
    .slice(0, Math.min(14, scored.length))
    .filter((s) => !pickedIds.has(s.dest.id));
  const hiddenGemCandidate =
    remainingTop.find((s) => getDestinationThemes(s.dest).includes('hidden-gem')) ??
    remainingTop.find((s) => s.dest.region !== first.dest.region) ??
    remainingTop[0];

  const results: GeneratedTripExample[] = [
    buildSingleExample({
      index: 0,
      dest: first.dest,
      answers,
      settings,
      followUp,
      preset: {
        badge: 'Top-Match',
        labelPrefix: 'Top-Match',
        comfortBias: 0,
        daysBias: 0,
        preferOffSeason: false,
      },
    }),
  ];

  if (budgetCandidate) {
    results.push(
      buildSingleExample({
        index: 1,
        dest: budgetCandidate.dest,
        answers,
        settings,
        followUp,
        preset: {
          badge: 'Budget-Tipp',
          labelPrefix: 'Budget-Tipp',
          comfortBias: -15,
          daysBias: 0,
          preferOffSeason: true,
          preferCheapVariant: true,
        },
      })
    );
  }

  if (hiddenGemCandidate) {
    const isGem = getDestinationThemes(hiddenGemCandidate.dest).includes('hidden-gem');
    results.push(
      buildSingleExample({
        index: 2,
        dest: hiddenGemCandidate.dest,
        answers,
        settings,
        followUp,
        preset: {
          badge: isGem ? 'Geheimtipp' : 'Entdecker-Alternative',
          labelPrefix: isGem ? 'Geheimtipp' : 'Alternative',
          comfortBias: 5,
          daysBias: 0,
          preferOffSeason: false,
          extraRich: true,
        },
      })
    );
  }

  return results;
}

/**
 * Converts a generated trip example directly into a valid PlannedTrip object
 * ready for saving into the private Ferienplan or sharing as a single-trip invite.
 */
export function convertExampleToPlannedTrip(example: GeneratedTripExample): PlannedTrip {
  const now = Date.now();
  const phaseLines = example.phases.map((p) => `${p.dayRange}: ${p.title} — ${p.details}`);
  const notes = [
    `${example.title}`,
    example.rationale,
    '',
    'Phasen- & Tagesplan:',
    ...phaseLines,
  ].join('\n');

  const checklistTexts = [
    ...example.destination.defaultChecklist,
    ...example.selectedActivities.map((a) => `Aktivität planen: ${a.title}`),
  ];

  const monthName = MONTH_NAMES_DE[example.month - 1] ?? `${example.month}`;

  return {
    id: `trip-${now}-${Math.random().toString(36).slice(2, 6)}`,
    destinationId: example.destination.id,
    year: example.year,
    month: example.month,
    days: example.days,
    travelers: example.travelers,
    comfortLevel: example.comfortLevel,
    variantId: example.variantId,
    manualVacationDays: null,
    notes,
    checklist: checklistTexts.map((text, idx) => ({
      id: `chk-${now}-${idx}`,
      text,
      done: false,
    })),
    selectedActivities: example.selectedActivities,
    pace: example.pace,
    accommodations: [],
    inviteMessage: `Hey! Hättest du Lust im ${monthName} ${example.year} (${example.days} Tage) mit nach ${example.destination.name} zu kommen? Ich habe schon einen ersten Vorschlag zusammengestellt.`,
    rsvps: [],
  };
}
