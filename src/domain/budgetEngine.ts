import {
  ActivityOption,
  CostBreakdown,
  Destination,
  DestinationBaseCosts,
  DestinationVariant,
  FlightTier,
  TravelPace,
} from '../types';

export interface BudgetInput {
  baseCosts: DestinationBaseCosts;
  days: number;
  travelers: number; // 1..8
  comfortLevel: number; // 0..100 fallback / overall preset
  /** Separate non-proportional levers */
  flightTier?: FlightTier; // 'cheap' | 'expensive'
  manualFlightChf?: number | null;
  accommodationLevel?: number; // 0..100 independent from food/flight
  foodLevel?: number; // 0..100 independent from accommodation
  month: number; // 1..12
  variants?: DestinationVariant[];
  variantId?: string;
  seasonMultipliers?: Partial<Record<number, number>>;
  /** Optional explicit per-person cost of chosen activities (replaces generic daily activities estimate when provided) */
  selectedActivitiesCostChf?: number | null;
  /** Optional custom room price per night (from saved hotel/Airbnb) */
  overrideNightlyRoomChf?: number | null;
}

function interpComfort(comfort: number, low: number, mid: number, high: number): number {
  const c = Math.max(0, Math.min(100, comfort));
  if (c <= 50) {
    const t = c / 50;
    return low + (mid - low) * t;
  }
  const t = (c - 50) / 50;
  return mid + (high - mid) * t;
}

export function getComfortLabel(comfort: number): string {
  if (comfort <= 20) return 'Sparsam / Backpacking';
  if (comfort <= 42) return 'Budget+';
  if (comfort <= 62) return 'Mittelklasse';
  if (comfort <= 84) return 'Komfort';
  return 'Luxus / Boutique';
}

function computeRawPerPerson(
  input: BudgetInput,
  overrideTravelers?: number
): Omit<CostBreakdown, 'soloDeltaPercent'> {
  const n = Math.max(1, Math.min(8, Math.round(overrideTravelers ?? input.travelers)));
  const days = Math.max(2, Math.round(input.days));
  const nights = Math.max(1, days - 1);
  const c = Math.max(0, Math.min(100, input.comfortLevel));

  const variant =
    input.variants && input.variants.length > 0
      ? input.variants.find((v) => v.id === input.variantId) ?? input.variants[0]
      : undefined;

  const seasonFactor = input.seasonMultipliers?.[input.month] ?? 1.0;

  // Flight: discrete cheap vs expensive (or exact manual CHF), NOT linearly tied to hotel/food
  const flightSeason = 1 + (seasonFactor - 1) * 0.55;
  let flight: number;
  if (input.manualFlightChf !== undefined && input.manualFlightChf !== null && input.manualFlightChf >= 0) {
    flight = Math.round(input.manualFlightChf);
  } else if (input.flightTier === 'cheap') {
    flight = Math.round(input.baseCosts.flightPerPerson * 0.78 * flightSeason);
  } else if (input.flightTier === 'expensive') {
    flight = Math.round(input.baseCosts.flightPerPerson * 1.32 * flightSeason);
  } else {
    const flightComfort = interpComfort(c, 0.82, 1.0, 1.28);
    flight = Math.round(input.baseCosts.flightPerPerson * flightComfort * flightSeason);
  }

  // Accommodation: independent slider if supplied
  const accomSlider = input.accommodationLevel ?? c;
  const accomComfort =
    interpComfort(accomSlider, 0.52, 1.0, 1.72) * (variant?.accommodationMultiplier ?? 1);
  const baseNightlyRoom =
    input.overrideNightlyRoomChf && input.overrideNightlyRoomChf > 0
      ? input.overrideNightlyRoomChf
      : input.baseCosts.accommodationPerRoomPerNight * accomComfort * seasonFactor;

  const recommendedNightlyRoomChf = Math.round(baseNightlyRoom);
  const roomUnits =
    n === 1 ? 0.85 : n === 2 ? 1.0 : n === 3 ? 1.48 : Math.ceil(n / 2) * 0.92;
  const accommodationTotalGroup = baseNightlyRoom * nights * roomUnits;
  const accommodation = Math.round(accommodationTotalGroup / n);

  // Transport: vehicles (up to 4 people per car/4x4) + individual transit
  const vehicleComfort = interpComfort(accomSlider, 0.85, 1.0, 1.25) * (variant?.transportMultiplier ?? 1);
  const vehiclesNeeded = input.baseCosts.transportPerVehiclePerDay > 0 ? Math.ceil(n / 4) : 0;
  const vehicleTotalGroup =
    input.baseCosts.transportPerVehiclePerDay *
    days *
    vehiclesNeeded *
    vehicleComfort *
    (1 + (seasonFactor - 1) * 0.5);
  const transitPerPerson =
    input.baseCosts.transitPerPersonPerDay * days * interpComfort(accomSlider, 0.85, 1.0, 1.2);
  const transport = Math.round(vehicleTotalGroup / n + transitPerPerson);

  // Food: completely independent slider so user can choose "cheap hotel + great food"
  const foodSlider = input.foodLevel ?? c;
  const foodComfort = interpComfort(foodSlider, 0.58, 1.0, 1.6) * (variant?.foodMultiplier ?? 1);
  const food = Math.round(input.baseCosts.foodPerPersonPerDay * days * foodComfort);

  // Activities: either explicit chosen activities (plus modest small daily incidentals) or default daily formula
  const actComfort = interpComfort(c, 0.6, 1.0, 1.5) * (variant?.activitiesMultiplier ?? 1);
  let activities: number;
  if (
    input.selectedActivitiesCostChf !== undefined &&
    input.selectedActivitiesCostChf !== null
  ) {
    // Base incidentals (~25% of default daily activities) + actual chosen activities scaled lightly by style
    const incidentals = input.baseCosts.activitiesPerPersonPerDay * days * 0.25;
    const activityScaled = input.selectedActivitiesCostChf * interpComfort(c, 0.85, 1.0, 1.25);
    activities = Math.round(incidentals + activityScaled);
  } else {
    activities = Math.round(input.baseCosts.activitiesPerPersonPerDay * days * actComfort);
  }

  const totalPerPerson = flight + accommodation + transport + food + activities;
  const totalGroup = totalPerPerson * n;

  return {
    flight,
    accommodation,
    transport,
    food,
    activities,
    totalPerPerson,
    totalGroup,
    seasonFactor,
    vehiclesNeeded,
    recommendedNightlyRoomChf,
  };
}

export function calculateTripBudget(input: BudgetInput): CostBreakdown {
  const current = computeRawPerPerson(input);
  const pair = computeRawPerPerson(input, 2);
  const soloDeltaPercent =
    pair.totalPerPerson > 0
      ? Math.round(((current.totalPerPerson - pair.totalPerPerson) / pair.totalPerPerson) * 100)
      : 0;

  return {
    ...current,
    soloDeltaPercent,
  };
}

/**
 * Dynamically calculates recommended trip duration based on destination travel overhead,
 * chosen activities, and desired travel pace.
 */
export interface DurationRecommendation {
  recommendedDays: number;
  minDays: number;
  maxDays: number;
  travelOverheadDays: number;
  activityDaysRaw: number;
  paceLabel: string;
}

export function calculateRecommendedDuration(
  destination: Destination,
  selectedActivities: ActivityOption[],
  pace: TravelPace = 'balanced'
): DurationRecommendation {
  // Estimate flight/jetlag travel overhead from CH (European city trips need ~0.5 day travel overhead)
  const travelOverheadDays =
    destination.tripType === 'city'
      ? 0.5
      : destination.category === 'long'
      ? 2.5
      : destination.category === 'medium'
      ? 1.5
      : 1;

  const activityDaysRaw = selectedActivities.reduce(
    (sum, act) => sum + Math.max(0.5, act.recommendedDays),
    0
  );

  const paceMultiplier = pace === 'compact' ? 0.85 : pace === 'relaxed' ? 1.22 : 1.0;
  const paceLabel =
    pace === 'compact'
      ? 'Kompakt & intensiv'
      : pace === 'relaxed'
      ? 'Entspannt mit Puffer'
      : 'Ausgewogen';

  if (selectedActivities.length === 0) {
    return {
      recommendedDays: destination.defaultDays,
      minDays: destination.recommendedDaysMin,
      maxDays: destination.recommendedDaysMax,
      travelOverheadDays,
      activityDaysRaw: 0,
      paceLabel,
    };
  }

  const rawTotal = travelOverheadDays + activityDaysRaw * paceMultiplier;
  const recommendedDays = Math.max(3, Math.round(rawTotal));
  const minDays = Math.max(3, Math.floor(travelOverheadDays + activityDaysRaw * 0.85));
  const maxDays = Math.max(recommendedDays + 1, Math.ceil(travelOverheadDays + activityDaysRaw * 1.25));

  return {
    recommendedDays,
    minDays,
    maxDays,
    travelOverheadDays,
    activityDaysRaw,
    paceLabel,
  };
}

export function findBestFittingComfort(
  input: Omit<BudgetInput, 'comfortLevel'>,
  maxBudgetChf: number
): number | null {
  const minCost = calculateTripBudget({ ...input, comfortLevel: 0 }).totalPerPerson;
  if (minCost > maxBudgetChf) return null;

  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 8; i++) {
    const mid = Math.round((lo + hi) / 2);
    const cost = calculateTripBudget({ ...input, comfortLevel: mid }).totalPerPerson;
    if (cost <= maxBudgetChf) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}

export function getSeasonStatus(
  month: number,
  bestMonths: number[],
  shoulderMonths: number[]
): 'best' | 'shoulder' | 'off' {
  if (bestMonths.includes(month)) return 'best';
  if (shoulderMonths.includes(month)) return 'shoulder';
  return 'off';
}

export function formatChf(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return `${formatted} CHF`;
}

/**
 * Rounds an amount to a calm, rough estimate (nearest 50 CHF below 1'000, nearest 100 CHF above).
 */
export function roundRoughChf(amount: number): number {
  if (amount <= 0) return 0;
  if (amount < 250) return Math.max(50, Math.round(amount / 50) * 50);
  if (amount < 1000) return Math.round(amount / 50) * 50;
  return Math.round(amount / 100) * 100;
}

export function formatRoughChf(amount: number): string {
  const rough = roundRoughChf(amount);
  const formatted = rough.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return `ca. ${formatted} CHF`;
}

export function formatRoughRangeChf(amount: number): string {
  if (amount <= 0) return 'ca. 0 CHF';
  const step = amount < 1000 ? 50 : 100;
  const low = Math.max(step, Math.floor((amount * 0.9) / step) * step);
  const high = Math.max(low + step, Math.ceil((amount * 1.1) / step) * step);
  const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  return `ca. ${fmt(low)} – ${fmt(high)} CHF`;
}

/**
 * Generates zero-cost smart search deep links for Booking.com, Airbnb, and Google Hotels/Maps.
 */
export function buildAccommodationLinks(params: {
  destinationName: string;
  year: number;
  month: number;
  days: number;
  travelers: number;
  maxNightlyChf: number;
  coords?: { lat: number; lng: number };
}) {
  const checkinDate = new Date(params.year, params.month - 1, 10);
  const checkoutDate = new Date(params.year, params.month - 1, 10 + Math.max(2, params.days - 1));
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const checkin = fmt(checkinDate);
  const checkout = fmt(checkoutDate);
  const q = encodeURIComponent(params.destinationName);

  const bookingUrl = `https://www.booking.com/searchresults.de.html?ss=${q}&checkin=${checkin}&checkout=${checkout}&group_adults=${params.travelers}&selected_currency=CHF`;
  const airbnbUrl = `https://www.airbnb.ch/s/${q}/homes?checkin=${checkin}&checkout=${checkout}&adults=${params.travelers}&price_max=${Math.round(params.maxNightlyChf)}&currency=CHF`;
  const googleHotelsUrl = `https://www.google.com/travel/hotels/${q}?q=${q}&dates=${checkin}%20to%20${checkout}`;
  const googleMapsUrl = params.coords
    ? `https://www.google.com/maps/search/?api=1&query=${params.coords.lat},${params.coords.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;

  return { bookingUrl, airbnbUrl, googleHotelsUrl, googleMapsUrl };
}
