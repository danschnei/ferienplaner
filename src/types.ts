import type { SavedFlightOption } from './domain/flightLinks';
export type { SavedFlightOption };

export type DurationCategory = 'short' | 'medium' | 'long';
export type TripType = 'city' | 'country';
export type FlightTier = 'cheap' | 'expensive';
export type DestinationTheme =
  | 'roadtrip'
  | 'adventure'
  | 'hidden-gem'
  | 'nature'
  | 'culture'
  | 'beach'
  | 'wildlife';
export type DestinationStatus = 'idea' | 'planned' | 'done';
export type SwissCantonCode =
  | 'GL'
  | 'ZH'
  | 'BE'
  | 'LU'
  | 'AG'
  | 'SG'
  | 'SZ'
  | 'ZG'
  | 'BS'
  | 'GR'
  | 'VD'
  | 'GE'
  | 'TI'
  | 'CH';

export type ActivityCategory =
  | 'nature'
  | 'culture'
  | 'adventure'
  | 'beach'
  | 'food'
  | 'wildlife'
  | 'roadtrip';

export type TravelPace = 'compact' | 'balanced' | 'relaxed';

export interface ActivityOption {
  id: string;
  title: string;
  description: string;
  category: ActivityCategory;
  recommendedDays: number; // e.g. 1, 1.5, 2, 3
  extraCostChf: number; // per person cost for tickets/tours/gear
  lat?: number;
  lng?: number;
  custom?: boolean;
}

export interface SavedAccommodation {
  id: string;
  name: string;
  provider: 'booking' | 'airbnb' | 'hotel' | 'other';
  pricePerNightChf: number; // per room / unit
  url: string;
  notes?: string;
}

export interface CostBreakdown {
  flight: number;
  accommodation: number;
  transport: number;
  food: number;
  activities: number;
  totalPerPerson: number;
  totalGroup: number;
  seasonFactor: number;
  vehiclesNeeded: number;
  soloDeltaPercent: number;
  recommendedNightlyRoomChf: number;
}

export interface DestinationVariant {
  id: string;
  label: string;
  description: string;
  accommodationMultiplier: number;
  transportMultiplier: number;
  foodMultiplier: number;
  activitiesMultiplier: number;
}

export interface DestinationBaseCosts {
  flightPerPerson: number;
  accommodationPerRoomPerNight: number;
  transportPerVehiclePerDay: number;
  transitPerPersonPerDay: number;
  foodPerPersonPerDay: number;
  activitiesPerPersonPerDay: number;
}

export interface Destination {
  id: string;
  name: string;
  subtitle: string;
  region: string;
  flag: string;
  category: DurationCategory;
  tripType?: TripType;
  isBonusIdea?: boolean;
  recommendedDaysMin: number;
  recommendedDaysMax: number;
  defaultDays: number;
  bestMonths: number[]; // 1..12
  shoulderMonths: number[]; // 1..12
  flightHoursFromCH: string;
  isRoadtrip: boolean;
  reachableByCarFromCH?: boolean;
  themes?: DestinationTheme[];
  coords?: { lat: number; lng: number };
  baseCosts: DestinationBaseCosts;
  variants?: DestinationVariant[];
  seasonMultipliers?: Partial<Record<number, number>>;
  routeSummary: string;
  highlights: string[];
  bookingAdvice: string;
  defaultChecklist: string[];
  notes: string;
  status: DestinationStatus;
  custom?: boolean;
  activities?: ActivityOption[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export type RsvpStatus = 'yes' | 'maybe' | 'no';

export interface TripRsvpResponse {
  v: 1;
  tripId: string;
  friendName: string;
  status: RsvpStatus;
  maxBudgetChf: number | null;
  preferredComfort: number;
  favoriteActivities: string[];
  adjustmentTopics?: string[];
  comment: string;
  submittedAt: string;
}

export interface SingleTripInvitePayload {
  v: 1;
  tripId: string;
  hostName: string;
  inviteMessage: string;
  year: number;
  month: number;
  days: number;
  startDate?: string;
  travelers: number;
  comfortLevel: number;
  destination: {
    id: string;
    name: string;
    subtitle: string;
    region: string;
    flag: string;
    flightHoursFromCH: string;
    isRoadtrip: boolean;
    bestMonths: number[];
    shoulderMonths: number[];
    coords?: { lat: number; lng: number };
    routeSummary: string;
    highlights: string[];
    baseCosts: DestinationBaseCosts;
    variants?: DestinationVariant[];
    variantId?: string;
    seasonMultipliers?: Partial<Record<number, number>>;
  };
  selectedActivities: {
    id: string;
    title: string;
    category: ActivityCategory;
    recommendedDays: number;
    extraCostChf: number;
  }[];
  accommodations?: SavedAccommodation[];
  savedFlights?: SavedFlightOption[];
}

export interface PlannedTrip {
  id: string;
  destinationId: string;
  year: number;
  month: number; // 1..12
  days: number;
  startDate?: string; // optional YYYY-MM-DD for exact ICS export
  travelers: number; // 1..8
  comfortLevel: number; // 0..100
  variantId?: string;
  manualVacationDays?: number | null;
  notes: string;
  checklist: ChecklistItem[];
  selectedActivities?: ActivityOption[];
  pace?: TravelPace;
  accommodations?: SavedAccommodation[];
  savedFlights?: SavedFlightOption[];
  inviteMessage?: string;
  rsvps?: TripRsvpResponse[];
}

export type VoteChoice = 'top' | 'okay' | 'veto';

export interface FriendOptionPayload {
  destinationId: string;
  name: string;
  subtitle: string;
  flag: string;
  region: string;
  month: number;
  days: number;
  flightHoursFromCH: string;
  isRoadtrip: boolean;
  bestMonths: number[];
  shoulderMonths: number[];
  highlights: string[];
  routeSummary: string;
  baseCosts: DestinationBaseCosts;
  variants?: DestinationVariant[];
  variantId?: string;
  seasonMultipliers?: Partial<Record<number, number>>;
}

export interface FriendShortlistPayload {
  v: 1;
  id: string;
  title: string;
  hostName: string;
  year: number;
  travelers: number;
  comfortLevel: number;
  note: string;
  options: FriendOptionPayload[];
}

export interface FriendVoteResponse {
  v: 1;
  shortlistId: string;
  friendName: string;
  submittedAt: string;
  maxBudgetChf: number | null;
  preferredComfort: number;
  votes: Record<string, VoteChoice>;
  comment: string;
  suggestedDestination?: string;
}

export interface SavedShortlist {
  id: string;
  title: string;
  hostName: string;
  year: number;
  travelers: number;
  comfortLevel: number;
  note: string;
  optionConfigs: {
    destinationId: string;
    month: number;
    days: number;
    variantId?: string;
  }[];
  responses: FriendVoteResponse[];
  createdAt: string;
}

export interface AppSettings {
  canton: SwissCantonCode;
  annualBudgetChf: number;
  annualVacationDays: number;
  defaultTravelers: number;
  defaultComfortLevel: number;
  fixedBudgetFilterChf: number | null;
  hostName: string;
  years: number[];
}

export interface PlannerState {
  version: 2;
  settings: AppSettings;
  destinations: Destination[];
  trips: PlannedTrip[];
  shortlists: SavedShortlist[];
}
