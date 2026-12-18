import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Compass,
  ExternalLink,
  Home,
  Info,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { SavedAccommodation } from '../types';
import { formatRoughChf } from '../domain/budgetEngine';
import { resolveTripDateRange } from '../domain/icsExport';

export interface HotelFinderPanelProps {
  destinationName: string;
  year: number;
  month: number;
  days: number;
  startDate?: string;
  travelers: number;
  recommendedNightlyRoomChf: number;
  accommodations: SavedAccommodation[];
  useSavedAccomPrice: boolean;
  onToggleUseSavedPrice: (use: boolean) => void;
  onAddAccommodation: (acc: SavedAccommodation) => void;
  onRemoveAccommodation: (id: string) => void;
}

export interface GoogleHotelsUrlOptions {
  destinationName: string;
  checkin: string; // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
  travelers?: number;
  tierHint?: string;
}

type HotelCategoryId = 'all' | 'budget' | 'three-star' | 'four-star' | 'boutique';

interface HotelCategoryOption {
  id: HotelCategoryId;
  label: string;
  tierHint: string;
  priceMultiplier: number;
}

const HOTEL_CATEGORIES: HotelCategoryOption[] = [
  { id: 'all', label: 'Alle', tierHint: '', priceMultiplier: 1.0 },
  {
    id: 'budget',
    label: 'Budget / Hostel',
    tierHint: 'günstig Hostel Budget',
    priceMultiplier: 0.65,
  },
  {
    id: 'three-star',
    label: '3★ Solide',
    tierHint: '3 Sterne Hotel',
    priceMultiplier: 1.0,
  },
  {
    id: 'four-star',
    label: '4★+ Komfort',
    tierHint: '4 Sterne Komfort Hotel',
    priceMultiplier: 1.45,
  },
  {
    id: 'boutique',
    label: 'Boutique / Airbnb',
    tierHint: 'Boutique Hotel Ferienwohnung',
    priceMultiplier: 1.2,
  },
];

const PROVIDER_LABELS: Record<SavedAccommodation['provider'], string> = {
  hotel: 'Google Hotels',
  booking: 'Booking',
  airbnb: 'Airbnb',
  other: 'Direkt',
};

function formatDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateYmd(ymd: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function addDays(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

function diffNights(checkinYmd: string, checkoutYmd: string): number {
  const start = parseDateYmd(checkinYmd);
  const end = parseDateYmd(checkoutYmd);
  if (!start || !end) return 1;
  const msPerDay = 24 * 60 * 60 * 1000;
  const diff = Math.round((end.getTime() - start.getTime()) / msPerDay);
  return Math.max(1, diff);
}

function normalizeUrl(raw: string, fallbackUrl: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallbackUrl;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Builds a pre-filled Google Hotels search URL in German (hl=de) and Swiss Francs (curr=CHF).
 */
export function buildGoogleHotelsUrl({
  destinationName,
  checkin,
  checkout,
  travelers,
  tierHint,
}: GoogleHotelsUrlOptions): string {
  const dest = destinationName.trim();
  const cleanHint = tierHint?.trim() ?? '';
  const query = cleanHint ? `${dest} ${cleanHint}` : dest;
  const guestSuffix =
    travelers && travelers > 0 ? `&adults=${Math.max(1, Math.round(travelers))}` : '';

  return `https://www.google.com/travel/hotels/${encodeURIComponent(dest)}?q=${encodeURIComponent(
    query
  )}&hl=de&curr=CHF&checkin=${encodeURIComponent(checkin)}&checkout=${encodeURIComponent(
    checkout
  )}${guestSuffix}`;
}

/**
 * Builds a Google Travel destination overview URL in German (hl=de) and Swiss Francs (curr=CHF).
 */
export function buildGoogleTravelUrl(destinationName: string): string {
  const dest = destinationName.trim();
  return `https://www.google.com/travel/things-to-do?dest_src=ut&q=${encodeURIComponent(
    dest
  )}&hl=de&curr=CHF`;
}

function computeInitialDates(params: {
  year: number;
  month: number;
  days: number;
  startDate?: string;
}): { checkin: string; checkout: string; isExactDate: boolean } {
  const { start, isExactDate } = resolveTripDateRange({
    year: params.year,
    month: params.month,
    days: params.days,
    startDate: params.startDate,
  });
  const nights = Math.max(1, Math.round(params.days) - 1);
  const checkoutDate = addDays(start, nights);
  return {
    checkin: formatDateYmd(start),
    checkout: formatDateYmd(checkoutDate),
    isExactDate,
  };
}

export const HotelFinderPanel: React.FC<HotelFinderPanelProps> = ({
  destinationName,
  year,
  month,
  days,
  startDate,
  travelers,
  recommendedNightlyRoomChf,
  accommodations,
  useSavedAccomPrice,
  onToggleUseSavedPrice,
  onAddAccommodation,
  onRemoveAccommodation,
}) => {
  const initialDates = useMemo(
    () => computeInitialDates({ year, month, days, startDate }),
    [year, month, days, startDate]
  );

  const [checkin, setCheckin] = useState<string>(initialDates.checkin);
  const [checkout, setCheckout] = useState<string>(initialDates.checkout);
  const [datesEditedManually, setDatesEditedManually] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<HotelCategoryId>('all');

  // Inline bookmark form state
  const [accName, setAccName] = useState('');
  const [accProvider, setAccProvider] = useState<SavedAccommodation['provider']>('hotel');
  const [accPrice, setAccPrice] = useState('');
  const [accUrl, setAccUrl] = useState('');

  // Keep dates synchronized when parent trip timing changes
  useEffect(() => {
    setCheckin(initialDates.checkin);
    setCheckout(initialDates.checkout);
    setDatesEditedManually(false);
  }, [initialDates.checkin, initialDates.checkout]);

  const activeCategory = useMemo(
    () => HOTEL_CATEGORIES.find((cat) => cat.id === selectedCategory) ?? HOTEL_CATEGORIES[0],
    [selectedCategory]
  );

  const safeTravelers = Math.max(1, Math.round(travelers || 1));
  const safeRecommendedNightly = Math.max(40, Math.round(recommendedNightlyRoomChf || 140));
  const categoryOrientedNightly = Math.max(
    40,
    Math.round(safeRecommendedNightly * activeCategory.priceMultiplier)
  );
  const nightsCount = useMemo(() => diffNights(checkin, checkout), [checkin, checkout]);

  const links = useMemo(() => {
    const dest = destinationName.trim();
    const encodedDest = encodeURIComponent(dest);
    const googleHotelsUrl = buildGoogleHotelsUrl({
      destinationName: dest,
      checkin,
      checkout,
      travelers: safeTravelers,
      tierHint: activeCategory.tierHint,
    });
    const googleTravelUrl = buildGoogleTravelUrl(dest);
    const bookingUrl = `https://www.booking.com/searchresults.de.html?ss=${encodedDest}&checkin=${encodeURIComponent(
      checkin
    )}&checkout=${encodeURIComponent(
      checkout
    )}&group_adults=${safeTravelers}&selected_currency=CHF`;
    const airbnbUrl = `https://www.airbnb.ch/s/${encodedDest}/homes?checkin=${encodeURIComponent(
      checkin
    )}&checkout=${encodeURIComponent(
      checkout
    )}&adults=${safeTravelers}&price_max=${categoryOrientedNightly}&currency=CHF`;

    return {
      googleHotelsUrl,
      googleTravelUrl,
      bookingUrl,
      airbnbUrl,
    };
  }, [
    destinationName,
    checkin,
    checkout,
    safeTravelers,
    activeCategory.tierHint,
    categoryOrientedNightly,
  ]);

  const averageSavedNightlyChf = useMemo(() => {
    if (accommodations.length === 0) return null;
    const total = accommodations.reduce((sum, item) => sum + item.pricePerNightChf, 0);
    return Math.round(total / accommodations.length);
  }, [accommodations]);

  const handleCheckinChange = (nextCheckin: string) => {
    setCheckin(nextCheckin);
    setDatesEditedManually(true);
    const startDt = parseDateYmd(nextCheckin);
    const endDt = parseDateYmd(checkout);
    if (startDt && (!endDt || endDt <= startDt)) {
      setCheckout(formatDateYmd(addDays(startDt, Math.max(1, nightsCount))));
    }
  };

  const handleCheckoutChange = (nextCheckout: string) => {
    const startDt = parseDateYmd(checkin);
    const endDt = parseDateYmd(nextCheckout);
    if (startDt && endDt && endDt <= startDt) {
      setCheckout(formatDateYmd(addDays(startDt, 1)));
    } else {
      setCheckout(nextCheckout);
    }
    setDatesEditedManually(true);
  };

  const handleSubmitAccommodation = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = accName.trim();
    if (!cleanName) return;

    const parsedPrice = Number(accPrice);
    const pricePerNightChf =
      Number.isFinite(parsedPrice) && parsedPrice > 0
        ? Math.round(parsedPrice)
        : categoryOrientedNightly;

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    onAddAccommodation({
      id,
      name: cleanName,
      provider: accProvider,
      pricePerNightChf,
      url: normalizeUrl(accUrl, links.googleHotelsUrl),
    });

    setAccName('');
    setAccPrice('');
    setAccUrl('');
  };

  return (
    <section
      aria-label={`Hotels & Unterkünfte für ${destinationName}`}
      className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EFEA] pb-4">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
            <Building2 className="h-3.5 w-3.5" />
            Unterkünfte &amp; Live-Preise
          </p>
          <h3 className="mt-1 text-base font-bold tracking-tight text-[#18181B]">
            Hotels in {destinationName} vergleichen
          </h3>
          <p className="mt-0.5 text-xs text-[#6B6A66]">
            Direkt vorgefiltert in CHF —{' '}
            <span className="inline-flex items-center gap-1 font-medium text-[#18181B]">
              <Users className="h-3 w-3 text-[#1B4332]" />
              {safeTravelers} {safeTravelers === 1 ? 'Person' : 'Personen'}
            </span>{' '}
            · {nightsCount} {nightsCount === 1 ? 'Nacht' : 'Nächte'}
            {!initialDates.isExactDate && !datesEditedManually && (
              <span className="ml-1 text-[#8A867E]">(Richtdatum)</span>
            )}
          </p>
        </div>

        {/* Rough Nightly Orientation Badge */}
        <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6A66]">
            Richtwert Zimmer
          </div>
          <div className="mt-0.5 tabular-nums text-sm font-bold text-[#18181B]">
            {formatRoughChf(safeRecommendedNightly)}
            <span className="text-xs font-normal text-[#6B6A66]">/Nacht</span>
          </div>
        </div>
      </div>

      {/* Editable Check-in & Check-out Dates */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hotel-finder-checkin"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]"
          >
            <Calendar className="h-3 w-3 text-[#1B4332]" />
            Check-in
          </label>
          <input
            id="hotel-finder-checkin"
            type="date"
            value={checkin}
            onChange={(e) => handleCheckinChange(e.target.value)}
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold tabular-nums text-[#18181B] transition focus:border-[#1B4332] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="hotel-finder-checkout"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]"
          >
            <Calendar className="h-3 w-3 text-[#1B4332]" />
            Check-out
          </label>
          <input
            id="hotel-finder-checkout"
            type="date"
            value={checkout}
            min={checkin}
            onChange={(e) => handleCheckoutChange(e.target.value)}
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold tabular-nums text-[#18181B] transition focus:border-[#1B4332] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Hotel Category Quick Filter Pills */}
      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#57534E]">Hotel-Kategorie</span>
          <span className="text-[11px] tabular-nums text-[#6B6A66]">
            Orientierung:{' '}
            <strong className="font-semibold text-[#18181B]">
              {formatRoughChf(
                selectedCategory === 'all' ? safeRecommendedNightly : categoryOrientedNightly
              )}
              /Nacht
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {HOTEL_CATEGORIES.map((category) => {
            const isActive = category.id === selectedCategory;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#1B4332] text-white shadow-2xs'
                    : 'border border-[#E6E4DD] bg-[#FAF9F6] text-[#57534E] hover:border-[#1B4332] hover:bg-white hover:text-[#18181B]'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary CTA: Google Hotels */}
      <div className="mt-5 rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <a
            href={links.googleHotelsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#143326]"
          >
            <Building2 className="h-4 w-4" />
            Live-Hotels auf Google Hotels prüfen
            <ExternalLink className="h-3.5 w-3.5 opacity-85" />
          </a>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={links.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
            >
              Booking.com
              <ExternalLink className="h-3 w-3 text-[#8A867E]" />
            </a>
            <a
              href={links.airbnbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
            >
              <Home className="h-3 w-3 text-[#1B4332]" />
              Airbnb.ch
              <ExternalLink className="h-3 w-3 text-[#8A867E]" />
            </a>
            <a
              href={links.googleTravelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
            >
              <Compass className="h-3 w-3 text-[#1B4332]" />
              Google Travel
              <ExternalLink className="h-3 w-3 text-[#8A867E]" />
            </a>
          </div>
        </div>

        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#6B6A66]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#8A867E]" />
          <span>
            Google Hotels öffnet live in einem neuen Tab, da Google eingebettete iFrame-Ansichten
            technisch blockiert.
          </span>
        </p>
      </div>

      {/* Inline Bookmark Form: Save Accommodation for this Trip */}
      <div className="mt-5 border-t border-[#F0EFEA] pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-[#18181B]">
            Hotel / Unterkunft für diese Reise vormerken
          </h4>
          {accommodations.length > 0 && (
            <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-semibold text-[#57534E] ring-1 ring-[#E6E4DD]">
              {accommodations.length} vorgemerkt
            </span>
          )}
        </div>

        <form
          onSubmit={handleSubmitAccommodation}
          className="grid grid-cols-1 gap-2 rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            value={accName}
            onChange={(e) => setAccName(e.target.value)}
            placeholder="Name (z. B. Hotel Alpenblick)"
            aria-label="Name des Hotels oder der Unterkunft"
            className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-2 text-xs text-[#18181B] placeholder:text-[#9A968E] focus:border-[#1B4332] focus:outline-none sm:col-span-4"
          />

          <select
            value={accProvider}
            onChange={(e) => setAccProvider(e.target.value as SavedAccommodation['provider'])}
            aria-label="Anbieter"
            className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-2 text-xs font-medium text-[#18181B] focus:border-[#1B4332] focus:outline-none sm:col-span-2"
          >
            <option value="hotel">Google Hotels</option>
            <option value="booking">Booking</option>
            <option value="airbnb">Airbnb</option>
            <option value="other">Direkt</option>
          </select>

          <input
            type="number"
            min={15}
            step={5}
            value={accPrice}
            onChange={(e) => setAccPrice(e.target.value)}
            placeholder={`ca. ${categoryOrientedNightly} CHF/N.`}
            aria-label="Grober Preis pro Nacht in CHF"
            className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-2 text-xs font-semibold tabular-nums text-[#18181B] placeholder:font-normal placeholder:text-[#9A968E] focus:border-[#1B4332] focus:outline-none sm:col-span-2"
          />

          <input
            type="text"
            value={accUrl}
            onChange={(e) => setAccUrl(e.target.value)}
            placeholder="Link (leer = Google Hotels)"
            aria-label="Link zur Unterkunft (optional)"
            className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-2 text-xs text-[#18181B] placeholder:text-[#9A968E] focus:border-[#1B4332] focus:outline-none sm:col-span-2"
          />

          <button
            type="submit"
            disabled={!accName.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1B4332] disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            Vormerken
          </button>
        </form>

        {/* Saved Accommodations List & Budget Override Toggle */}
        {accommodations.length > 0 && (
          <div className="mt-3 space-y-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] px-3 py-2 text-xs text-[#18181B] transition hover:border-[#1B4332]">
              <input
                type="checkbox"
                checked={useSavedAccomPrice}
                onChange={(e) => onToggleUseSavedPrice(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#1B4332]"
              />
              <span className="font-medium">
                Durchschnittspreis ({averageSavedNightlyChf ? formatRoughChf(averageSavedNightlyChf) : ''}/Nacht)
                in die grobe Kostenübersicht übernehmen
              </span>
            </label>

            <ul className="space-y-1.5">
              {accommodations.map((acc) => {
                const targetUrl = acc.url?.trim() ? acc.url : links.googleHotelsUrl;
                return (
                  <li
                    key={acc.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs transition hover:border-[#D6D3C8]"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1 truncate font-semibold text-[#18181B] underline-offset-2 hover:text-[#1B4332] hover:underline"
                      >
                        <span className="truncate">{acc.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#8A867E]" />
                      </a>
                      <span className="rounded-md bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B6A66] ring-1 ring-[#E6E4DD]">
                        {PROVIDER_LABELS[acc.provider] ?? acc.provider}
                      </span>
                      <span className="tabular-nums font-semibold text-[#1B4332]">
                        {formatRoughChf(acc.pricePerNightChf)}/Nacht
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveAccommodation(acc.id)}
                      aria-label={`${acc.name} entfernen`}
                      className="shrink-0 rounded-lg p-1 text-[#8A867E] transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};
