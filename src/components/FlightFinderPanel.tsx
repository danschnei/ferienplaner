import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Plane,
  Plus,
  TrainFront,
  Trash2,
} from 'lucide-react';
import { formatChf, formatRoughChf } from '../domain/budgetEngine';
import { resolveTripDateRange } from '../domain/icsExport';
import {
  buildGoogleFlightsExploreUrl,
  buildGoogleFlightsUrl,
  buildSbbUrl,
  buildSkyscannerChUrl,
  formatDateToIso,
  getDestinationFlightMeta,
  SavedFlightOption,
  SWISS_DEPARTURE_AIRPORTS,
  SWISS_DEPARTURE_LABELS,
  SwissDepartureAirport,
} from '../domain/flightLinks';

export interface FlightFinderPanelProps {
  destinationId: string;
  destinationName: string;
  year: number;
  month: number;
  days: number;
  startDate?: string;
  travelers: number;
  estimatedFlightChf: number;
  savedFlights?: SavedFlightOption[];
  onUpdateSavedFlights?: (flights: SavedFlightOption[]) => void;
  onApplyFlightPrice?: (priceChf: number) => void;
}

function computeDefaultFlightDates(input: {
  year: number;
  month: number;
  days: number;
  startDate?: string;
}): { outbound: string; inbound: string; isExactDate: boolean } {
  const { start, endExclusive, isExactDate } = resolveTripDateRange(input);
  // Flight return date is the last day of the trip (endExclusive - 1 day, at least start + 1 day)
  const returnDate = new Date(
    endExclusive.getFullYear(),
    endExclusive.getMonth(),
    endExclusive.getDate() - 1
  );
  if (returnDate.getTime() <= start.getTime()) {
    returnDate.setDate(start.getDate() + 1);
  }
  return {
    outbound: formatDateToIso(start),
    inbound: formatDateToIso(returnDate),
    isExactDate,
  };
}

export const FlightFinderPanel: React.FC<FlightFinderPanelProps> = ({
  destinationId,
  destinationName,
  year,
  month,
  days,
  startDate,
  travelers,
  estimatedFlightChf,
  savedFlights,
  onUpdateSavedFlights,
  onApplyFlightPrice,
}) => {
  const meta = useMemo(() => getDestinationFlightMeta(destinationId), [destinationId]);

  const [departureAirport, setDepartureAirport] = useState<SwissDepartureAirport>('ZRH');
  const [selectedDestIata, setSelectedDestIata] = useState<string>(meta?.iata ?? '');

  const initialDates = useMemo(
    () => computeDefaultFlightDates({ year, month, days, startDate }),
    [year, month, days, startDate]
  );

  const [outboundDate, setOutboundDate] = useState<string>(initialDates.outbound);
  const [returnDate, setReturnDate] = useState<string>(initialDates.inbound);
  const [nonstopOnly, setNonstopOnly] = useState<boolean>(Boolean(meta?.directFromZrh));

  // Uncontrolled fallback when parent does not manage savedFlights
  const [localSavedFlights, setLocalSavedFlights] = useState<SavedFlightOption[]>([]);
  const activeSavedFlights = savedFlights ?? localSavedFlights;

  // Quick inline save form state
  const [showSaveForm, setShowSaveForm] = useState<boolean>(false);
  const [formAirline, setFormAirline] = useState<string>('');
  const [formIsDirect, setFormIsDirect] = useState<boolean>(Boolean(meta?.directFromZrh));
  const [formDuration, setFormDuration] = useState<string>('');
  const [formPrice, setFormPrice] = useState<string>('');
  const [formUrl, setFormUrl] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [appliedFlightId, setAppliedFlightId] = useState<string | null>(null);

  // Sync destination IATA & direct default when destination changes
  useEffect(() => {
    setSelectedDestIata(meta?.iata ?? '');
    setNonstopOnly(Boolean(meta?.directFromZrh));
    setFormIsDirect(Boolean(meta?.directFromZrh));
  }, [destinationId, meta]);

  // Keep dates synchronized when trip year/month/days/startDate props change
  useEffect(() => {
    setOutboundDate(initialDates.outbound);
    setReturnDate(initialDates.inbound);
  }, [initialDates.outbound, initialDates.inbound]);

  const activeIata = selectedDestIata || meta?.iata || '';
  const hasDirectAvailable = Boolean(meta?.directFromZrh);

  const googleFlightsUrl = useMemo(
    () =>
      buildGoogleFlightsUrl({
        departureAirport,
        destinationIata: activeIata || undefined,
        destinationName,
        outboundDate,
        returnDate,
        travelers,
        nonstopOnly: hasDirectAvailable && nonstopOnly,
      }),
    [
      departureAirport,
      activeIata,
      destinationName,
      outboundDate,
      returnDate,
      travelers,
      hasDirectAvailable,
      nonstopOnly,
    ]
  );

  const googleExploreUrl = useMemo(
    () =>
      buildGoogleFlightsExploreUrl({
        departureAirport,
        destinationName,
        month,
        year,
      }),
    [departureAirport, destinationName, month, year]
  );

  const skyscannerUrl = useMemo(
    () =>
      buildSkyscannerChUrl({
        departureAirport,
        destinationIata: activeIata || undefined,
        outboundDate,
        returnDate,
        travelers,
        nonstopOnly: hasDirectAvailable && nonstopOnly,
      }),
    [departureAirport, activeIata, outboundDate, returnDate, travelers, hasDirectAvailable, nonstopOnly]
  );

  const sbbUrl = useMemo(() => {
    if (!meta?.trainAlternative) return null;
    return meta.trainAlternative.url || buildSbbUrl(destinationName);
  }, [meta, destinationName]);

  const commitFlights = (next: SavedFlightOption[]) => {
    if (onUpdateSavedFlights) {
      onUpdateSavedFlights(next);
    } else {
      setLocalSavedFlights(next);
    }
  };

  const handleOpenSaveForm = () => {
    if (!showSaveForm) {
      setFormUrl(googleFlightsUrl);
      setFormIsDirect(hasDirectAvailable ? nonstopOnly : false);
      if (!formAirline && meta?.typicalAirlinesFromCH?.[0]) {
        setFormAirline(meta.typicalAirlinesFromCH[0]);
      }
      if (!formPrice && estimatedFlightChf > 0) {
        setFormPrice(String(Math.round(estimatedFlightChf)));
      }
    }
    setShowSaveForm((prev) => !prev);
  };

  const handleSaveFlight = (e: React.FormEvent) => {
    e.preventDefault();
    const airline = formAirline.trim() || 'Flugoption';
    const parsedPrice = formPrice.trim() ? Number(formPrice) : undefined;
    const cleanPrice =
      parsedPrice !== undefined && !Number.isNaN(parsedPrice) && parsedPrice > 0
        ? Math.round(parsedPrice)
        : undefined;

    const newFlight: SavedFlightOption = {
      id: `flt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      departureAirport,
      destinationIata: activeIata || destinationName.slice(0, 3).toUpperCase(),
      airline,
      isDirect: formIsDirect,
      durationText: formDuration.trim() || undefined,
      pricePerPersonChf: cleanPrice,
      googleFlightsUrl: formUrl.trim() || googleFlightsUrl,
      notes: formNotes.trim() || undefined,
    };

    commitFlights([...activeSavedFlights, newFlight]);
    setFormAirline('');
    setFormDuration('');
    setFormPrice('');
    setFormNotes('');
    setFormUrl(googleFlightsUrl);
    setShowSaveForm(false);
  };

  const handleDeleteFlight = (id: string) => {
    commitFlights(activeSavedFlights.filter((f) => f.id !== id));
    if (appliedFlightId === id) setAppliedFlightId(null);
  };

  const handleApplyPrice = (flight: SavedFlightOption) => {
    if (!flight.pricePerPersonChf || !onApplyFlightPrice) return;
    onApplyFlightPrice(flight.pricePerPersonChf);
    setAppliedFlightId(flight.id);
    window.setTimeout(() => {
      setAppliedFlightId((curr) => (curr === flight.id ? null : curr));
    }, 2400);
  };

  const handleOutboundChange = (nextOutbound: string) => {
    setOutboundDate(nextOutbound);
    if (/^\d{4}-\d{2}-\d{2}$/.test(nextOutbound) && returnDate && nextOutbound >= returnDate) {
      const [y, m, d] = nextOutbound.split('-').map(Number);
      const adjusted = new Date(y, m - 1, d + Math.max(1, days - 1));
      setReturnDate(formatDateToIso(adjusted));
    }
  };

  const iataChoices = useMemo(() => {
    if (!meta) return [];
    return [meta.iata, ...(meta.alternateIatas ?? [])];
  }, [meta]);

  return (
    <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-2xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0EFEA] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
            <Plane className="h-3.5 w-3.5" /> Flugsuche &amp; Google Flights
          </span>
          <h3 className="mt-1 text-base font-bold text-[#18181B]">
            Verbindungen ab der Schweiz nach {destinationName}
          </h3>
        </div>
        <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] px-3 py-1.5 text-right">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8A867E]">
            Richtwert Flug p. P.
          </div>
          <div className="tabular-nums text-sm font-bold text-[#18181B]">
            {formatRoughChf(estimatedFlightChf)}
          </div>
        </div>
      </div>

      {/* Swiss Departure Selector + Route Strip */}
      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#57534E]">Abflughafen wählen</span>
            <span className="text-[11px] text-[#8A867E]">
              {travelers} {travelers === 1 ? 'Person' : 'Personen'} · Preise in CHF
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SWISS_DEPARTURE_AIRPORTS.map((airport) => {
              const active = departureAirport === airport.code;
              return (
                <button
                  key={airport.code}
                  type="button"
                  onClick={() => setDepartureAirport(airport.code)}
                  title={airport.shortNote}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-[#18181B] bg-[#18181B] text-white shadow-2xs'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#57534E] hover:border-[#1B4332] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{airport.code}</span>
                    {airport.code === 'ZRH' && (
                      <span
                        className={`text-[10px] font-medium ${
                          active ? 'text-emerald-200' : 'text-[#1B4332]'
                        }`}
                      >
                        Standard
                      </span>
                    )}
                  </div>
                  <div
                    className={`truncate text-[11px] ${active ? 'text-stone-300' : 'text-[#78716C]'}`}
                  >
                    {airport.city}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Route & Connection Overview Card */}
        <div className="rounded-xl border border-[#ECEAE3] bg-[#F8F7F4] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div>
                <div className="text-lg font-extrabold tracking-tight text-[#18181B]">
                  {departureAirport}
                </div>
                <div className="text-[11px] text-[#6B6A66]">
                  {SWISS_DEPARTURE_LABELS[departureAirport].split(' ')[0]}
                </div>
              </div>

              <div className="flex flex-col items-center px-1">
                <div className="flex items-center gap-1 text-[#1B4332]">
                  <span className="h-px w-5 bg-[#D6D3C9] sm:w-8" />
                  <Plane className="h-3.5 w-3.5" />
                  <span className="h-px w-5 bg-[#D6D3C9] sm:w-8" />
                </div>
                <span
                  className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    hasDirectAvailable
                      ? 'bg-[#E9F2EC] text-[#1B4332]'
                      : 'bg-[#EFECE4] text-[#6B6A66]'
                  }`}
                >
                  {hasDirectAvailable ? 'Direktflug ab ZRH möglich' : 'Meist 1+ Stopp ab CH'}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-extrabold tracking-tight text-[#18181B]">
                    {activeIata || 'Ziel'}
                  </span>
                  {iataChoices.length > 1 && (
                    <div className="flex items-center gap-1">
                      {iataChoices.map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedDestIata(code)}
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${
                            activeIata === code
                              ? 'bg-[#1B4332] text-white'
                              : 'border border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332]'
                          }`}
                          title={`Zielflughafen ${code} wählen`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-[11px] text-[#6B6A66]">
                  {meta ? meta.airportName : `Flughafensuche für ${destinationName}`}
                </div>
              </div>
            </div>
          </div>

          {/* Typical Airlines from CH */}
          {meta && meta.typicalAirlinesFromCH.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E6E4DD]/80 pt-3">
              <span className="mr-1 text-[11px] font-medium text-[#6B6A66]">
                Typische Airlines ab CH:
              </span>
              {meta.typicalAirlinesFromCH.map((airline) => (
                <span
                  key={airline}
                  className="rounded-full border border-[#E6E4DD] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B]"
                >
                  {airline}
                </span>
              ))}
            </div>
          )}

          {/* Optional SBB Train Alternative */}
          {meta?.trainAlternative && sbbUrl && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8E5DD] bg-[#F2F7F4] px-3 py-2 text-xs text-[#1B4332]">
              <div className="flex items-start gap-2">
                <TrainFront className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Zug-Alternative:</strong> {meta.trainAlternative.note}
                </span>
              </div>
              <a
                href={sbbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold underline decoration-[#1B4332]/40 underline-offset-2 hover:decoration-[#1B4332]"
              >
                SBB Fahrplan <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Date & Preference Controls */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
            Hinflug {!initialDates.isExactDate && <span className="font-normal text-[#8A867E]">(Vorschlag)</span>}
          </label>
          <input
            type="date"
            value={outboundDate}
            onChange={(e) => handleOutboundChange(e.target.value)}
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
            Rückflug ({days} Tage)
          </label>
          <input
            type="date"
            min={outboundDate}
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          {hasDirectAvailable ? (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]">
              <span>Nur Direktflüge</span>
              <input
                type="checkbox"
                checked={nonstopOnly}
                onChange={(e) => setNonstopOnly(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
          ) : (
            <div className="rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] px-3 py-2 text-[11px] text-[#6B6A66]">
              Verbindung ab CH meist mit 1 Zwischenstopp
            </div>
          )}
        </div>
      </div>

      {/* Primary & Secondary Launch Actions */}
      <div className="mt-4 space-y-2.5">
        <a
          href={googleFlightsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#143326]"
        >
          <Plane className="h-4 w-4" />
          Live-Flüge auf Google Flights prüfen
          <ExternalLink className="h-3.5 w-3.5 opacity-80" />
        </a>

        <p className="text-center text-[11px] text-[#8A867E]">
          Google Flights öffnet live in einem neuen Tab mit vorausgefüllter Route &amp; CHF-Preisen (Google blockiert eingebettete Ansichten).
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <a
            href={googleExploreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:bg-white"
          >
            <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
            Flexible Preise (Google Kalender)
          </a>
          <a
            href={skyscannerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:bg-white"
          >
            Skyscanner.ch
            <ExternalLink className="h-3.5 w-3.5 text-[#6B6A66]" />
          </a>
          {sbbUrl && (
            <a
              href={sbbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8E5DD] bg-[#F2F7F4] px-3 py-2 text-xs font-semibold text-[#1B4332] transition hover:border-[#1B4332]"
            >
              <TrainFront className="h-3.5 w-3.5" />
              SBB Zug prüfen
            </a>
          )}
        </div>
      </div>

      {/* Saved Flight Selection Section */}
      <div className="mt-5 border-t border-[#F0EFEA] pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Bookmark className="h-3.5 w-3.5 text-[#1B4332]" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
              Flug für diese Reise vormerken
            </h4>
            {activeSavedFlights.length > 0 && (
              <span className="rounded-full bg-[#ECEAE3] px-2 py-0.5 text-[10px] font-bold text-[#18181B]">
                {activeSavedFlights.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleOpenSaveForm}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:bg-white"
          >
            {showSaveForm ? (
              <>
                Schliessen <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 text-[#1B4332]" /> Flug vormerken{' '}
                <ChevronDown className="h-3.5 w-3.5 text-[#8A867E]" />
              </>
            )}
          </button>
        </div>

        {/* Collapsible Quick Inline Save Form */}
        {showSaveForm && (
          <form
            onSubmit={handleSaveFlight}
            className="mt-3 space-y-3 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3.5"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Airline
                </label>
                <input
                  type="text"
                  required
                  value={formAirline}
                  onChange={(e) => setFormAirline(e.target.value)}
                  placeholder="z. B. SWISS, Edelweiss, easyJet"
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Verbindung
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#E6E4DD] bg-white p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setFormIsDirect(true)}
                    className={`rounded-md py-1 transition ${
                      formIsDirect ? 'bg-[#1B4332] text-white' : 'text-[#57534E]'
                    }`}
                  >
                    Direkt
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsDirect(false)}
                    className={`rounded-md py-1 transition ${
                      !formIsDirect ? 'bg-[#18181B] text-white' : 'text-[#57534E]'
                    }`}
                  >
                    1+ Stopp
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Preis (CHF)
                </label>
                <input
                  type="number"
                  min={20}
                  step={10}
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  placeholder="z. B. 260"
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#18181B] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Dauer (opt.)
                </label>
                <input
                  type="text"
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  placeholder="2h 45m"
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            {meta && meta.typicalAirlinesFromCH.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-[#8A867E]">Schnellwahl:</span>
                {meta.typicalAirlinesFromCH.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setFormAirline(a)}
                    className="rounded-md border border-[#E6E4DD] bg-white px-2 py-0.5 text-[10px] font-medium text-[#57534E] hover:border-[#1B4332] hover:text-[#1B4332]"
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Google Flights Link (vorausgefüllt)
                </label>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://www.google.com/travel/flights..."
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#57534E] focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-semibold text-[#57534E]">
                  Notiz (optional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="z. B. Abflug 07:15, inkl. Gepäck"
                  className="w-full rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#6B6A66] hover:text-[#18181B]"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1B4332]"
              >
                <Check className="h-3.5 w-3.5" /> Flug speichern
              </button>
            </div>
          </form>
        )}

        {/* Saved Flights List */}
        {activeSavedFlights.length > 0 ? (
          <div className="mt-3 space-y-2">
            {activeSavedFlights.map((flight) => {
              const wasApplied = appliedFlightId === flight.id;
              return (
                <div
                  key={flight.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-extrabold text-[#18181B] ring-1 ring-[#E6E4DD]">
                        {flight.departureAirport}
                        <ArrowRight className="h-3 w-3 text-[#8A867E]" />
                        {flight.destinationIata}
                      </span>
                      <span className="text-xs font-bold text-[#18181B]">{flight.airline}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          flight.isDirect
                            ? 'bg-[#E9F2EC] text-[#1B4332]'
                            : 'bg-[#ECEAE3] text-[#57534E]'
                        }`}
                      >
                        {flight.isDirect ? 'Direktflug' : 'Mit Stopp'}
                      </span>
                      {flight.durationText && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#6B6A66]">
                          <Clock className="h-3 w-3" /> {flight.durationText}
                        </span>
                      )}
                    </div>

                    {flight.notes && (
                      <p className="text-[11px] text-[#6B6A66]">{flight.notes}</p>
                    )}

                    <a
                      href={flight.googleFlightsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B4332] hover:underline"
                    >
                      Auf Google Flights ansehen <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {flight.pricePerPersonChf !== undefined && (
                      <div className="text-right">
                        <div className="tabular-nums text-sm font-extrabold text-[#18181B]">
                          {formatChf(flight.pricePerPersonChf)}
                        </div>
                        <div className="text-[10px] text-[#8A867E]">pro Person</div>
                      </div>
                    )}

                    {flight.pricePerPersonChf !== undefined && onApplyFlightPrice && (
                      <button
                        type="button"
                        onClick={() => handleApplyPrice(flight)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          wasApplied
                            ? 'bg-[#1B4332] text-white'
                            : 'border border-[#1B4332]/30 bg-white text-[#1B4332] hover:bg-[#1B4332] hover:text-white'
                        }`}
                      >
                        {wasApplied ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Übernommen
                          </>
                        ) : (
                          'Preis übernehmen'
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteFlight(flight.id)}
                      aria-label="Gemerkten Flug entfernen"
                      className="rounded-lg p-1.5 text-[#8A867E] transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !showSaveForm && (
            <p className="mt-2 text-xs text-[#8A867E]">
              Noch kein Flug vorgemerkt. Prüfe live auf Google Flights und speichere deinen Favoriten inklusive Preis direkt für diese Reise.
            </p>
          )
        )}
      </div>
    </section>
  );
};
