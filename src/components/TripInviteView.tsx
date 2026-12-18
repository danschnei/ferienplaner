import React, { useState } from 'react';
import {
  ArrowLeft,
  UserCheck,
  PencilLine,
  UserX,
  Users,
  Copy,
  Check,
  MessageCircle,
  MapPin,
  ExternalLink,
  Calendar,
  CalendarPlus,
  Plane,
  Hotel,
  Compass,
} from 'lucide-react';
import {
  RsvpStatus,
  SingleTripInvitePayload,
  TripRsvpResponse,
} from '../types';
import {
  calculateTripBudget,
  formatRoughChf,
  formatRoughRangeChf,
  getComfortLabel,
} from '../domain/budgetEngine';
import { downloadTripIcs, resolveTripDateRange } from '../domain/icsExport';
import { urlHashShareRepository } from '../domain/shareRepository';
import { MONTH_NAMES_DE } from '../data/swissHolidays';

interface TripInviteViewProps {
  payload: SingleTripInvitePayload;
  isHostPreview?: boolean;
  onExit?: () => void;
  onDirectSubmitPreview?: (response: TripRsvpResponse) => void;
}

const ADJUSTMENT_QUICK_TOPICS = [
  'Anderes Datum / anderer Monat',
  'Kürzer oder länger',
  'Günstigeres Budget',
  'Andere Unterkunft',
  'Andere Aktivitäten',
];

export const TripInviteView: React.FC<TripInviteViewProps> = ({
  payload,
  isHostPreview = false,
  onExit,
  onDirectSubmitPreview,
}) => {
  const [friendName, setFriendName] = useState('');
  const [status, setStatus] = useState<RsvpStatus>('yes');
  const [maxBudget, setMaxBudget] = useState('');
  const [favoriteActivities, setFavoriteActivities] = useState<string[]>(
    payload.selectedActivities.map((a) => a.title)
  );
  const [adjustmentTopics, setAdjustmentTopics] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [generated, setGenerated] = useState<TripRsvpResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [icsDownloaded, setIcsDownloaded] = useState(false);

  const activitiesCost =
    payload.selectedActivities.length > 0
      ? payload.selectedActivities.reduce((s, a) => s + a.extraCostChf, 0)
      : null;

  // Read-only rough budget estimate based on what the host planned (no guest reconfiguration)
  const budget = calculateTripBudget({
    baseCosts: payload.destination.baseCosts,
    days: payload.days,
    travelers: payload.travelers,
    comfortLevel: payload.comfortLevel,
    month: payload.month,
    variants: payload.destination.variants,
    variantId: payload.destination.variantId,
    seasonMultipliers: payload.destination.seasonMultipliers,
    selectedActivitiesCostChf: activitiesCost,
  });

  const onSiteCost = budget.transport + budget.food + budget.activities;
  const totalForBars = Math.max(1, budget.flight + budget.accommodation + onSiteCost);
  const flightPct = Math.round((budget.flight / totalForBars) * 100);
  const accomPct = Math.round((budget.accommodation / totalForBars) * 100);
  const onSitePct = Math.max(0, 100 - flightPct - accomPct);

  const dateInfo = resolveTripDateRange({
    year: payload.year,
    month: payload.month,
    days: payload.days,
    startDate: payload.startDate,
  });

  const endInclusive = new Date(dateInfo.endExclusive);
  endInclusive.setDate(endInclusive.getDate() - 1);

  const formattedDateLabel = dateInfo.isExactDate
    ? `${dateInfo.start.toLocaleDateString('de-CH')} – ${endInclusive.toLocaleDateString('de-CH')}`
    : `${MONTH_NAMES_DE[payload.month - 1]} ${payload.year}`;

  const handleDownloadIcs = () => {
    downloadTripIcs({
      tripId: payload.tripId,
      destinationName: payload.destination.name,
      destinationFlag: payload.destination.flag,
      region: payload.destination.region,
      year: payload.year,
      month: payload.month,
      days: payload.days,
      startDate: payload.startDate,
      travelers: payload.travelers,
      hostName: payload.hostName,
      routeSummary: payload.destination.routeSummary,
      activities: payload.selectedActivities,
      estimatedPerPersonChf: budget.totalPerPerson,
    });
    setIcsDownloaded(true);
    setTimeout(() => setIcsDownloaded(false), 3000);
  };

  const toggleAdjustmentTopic = (topic: string) => {
    setAdjustmentTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    const resp: TripRsvpResponse = {
      v: 1,
      tripId: payload.tripId,
      friendName: friendName.trim(),
      status,
      maxBudgetChf: maxBudget.trim() ? Number(maxBudget) : null,
      preferredComfort: payload.comfortLevel,
      favoriteActivities,
      adjustmentTopics: status === 'maybe' ? adjustmentTopics : [],
      comment: comment.trim(),
      submittedAt: new Date().toISOString(),
    };
    setGenerated(resp);
  };

  const rsvpUrl = generated ? urlHashShareRepository.createRsvpUrl(generated) : '';
  const rsvpCode = generated ? urlHashShareRepository.createRsvpCode(generated) : '';
  const statusWord =
    status === 'yes'
      ? 'Ja, ich bin dabei!'
      : status === 'maybe'
      ? 'Ich habe noch Anpassungen'
      : 'Leider nicht dabei';
  const topicsText =
    status === 'maybe' && adjustmentTopics.length > 0
      ? `\nAnpassungspunkte: ${adjustmentTopics.join(', ')}`
      : '';
  const whatsAppText = generated
    ? `Hey ${payload.hostName}! Zu deiner Reise ${payload.destination.flag} ${payload.destination.name} (${formattedDateLabel}): ${statusWord}${topicsText}${comment.trim() ? `\nHinweis: ${comment.trim()}` : ''}\n\nAntwort direkt übernehmen:\n${rsvpUrl}\n\nCode: ${rsvpCode}`
    : '';

  const handleCopy = async () => {
    if (!rsvpUrl) return;
    try {
      await navigator.clipboard.writeText(rsvpUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Antwort-Link kopieren:', rsvpUrl);
    }
  };

  const coords = payload.destination.coords;
  const osmUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(coords.lng - 2.2).toFixed(4)}%2C${(coords.lat - 1.4).toFixed(4)}%2C${(coords.lng + 2.2).toFixed(4)}%2C${(coords.lat + 1.4).toFixed(4)}&layer=mapnik&marker=${coords.lat.toFixed(4)}%2C${coords.lng.toFixed(4)}`
    : null;

  return (
    <div className="min-h-screen bg-[#F8F7F4] pb-16">
      {/* Editorial Header */}
      <header className="border-b border-[#E6E4DD] bg-white">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
          {isHostPreview && onExit && (
            <button
              type="button"
              onClick={onExit}
              className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Vorschau schliessen (zur Admin-Konsole)
            </button>
          )}

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
                Reise-Einladung & Umfrage von {payload.hostName}
              </p>
              <div className="mt-2 flex items-center gap-3.5">
                <span className="text-4xl">{payload.destination.flag}</span>
                <div>
                  <h1 className="text-2xl font-extrabold text-[#18181B] sm:text-3xl">
                    {payload.destination.name}
                  </h1>
                  {payload.destination.subtitle && (
                    <p className="text-xs font-medium text-[#6B6A66]">
                      {payload.destination.subtitle}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Direct Calendar Download (.ics) */}
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-2 rounded-xl border border-[#1B4332]/25 bg-[#EDF3F0] px-4 py-2.5 text-xs font-bold text-[#1B4332] transition hover:bg-[#1B4332] hover:text-white"
              title="Reise als .ics Kalenderdatei herunterladen (Apple Kalender, Outlook, Google Kalender)"
            >
              {icsDownloaded ? (
                <>
                  <Check className="h-4 w-4" /> Kalenderdatei (.ics) geladen
                </>
              ) : (
                <>
                  <CalendarPlus className="h-4 w-4" /> In Kalender speichern (.ics)
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F2EE] px-2.5 py-1 font-semibold text-[#18181B]">
              <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
              {formattedDateLabel} · {payload.days} Tage
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F2EE] px-2.5 py-1 font-semibold text-[#18181B]">
              <Users className="h-3.5 w-3.5 text-[#1B4332]" />
              Eingeplant für {payload.travelers}{' '}
              {payload.travelers === 1 ? 'Person' : 'Personen'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3F2EE] px-2.5 py-1">
              <Plane className="h-3.5 w-3.5 text-[#1B4332]" />
              Ab CH: {payload.destination.flightHoursFromCH}
            </span>
          </div>

          {payload.inviteMessage && (
            <blockquote className="mt-4 rounded-xl border-l-3 border-[#1B4332] bg-[#FAF9F6] px-4 py-3 text-sm text-[#18181B]">
              „{payload.inviteMessage}“
            </blockquote>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Read-only Trip Overview: Details + Rough Budget Plan */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Left: Details & Planned Points */}
          <div className="space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-5 md:col-span-7">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#1B4332]" />
              <h2 className="text-sm font-bold text-[#18181B]">
                So ist die Reise etwa eingeplant
              </h2>
            </div>

            {payload.destination.routeSummary && (
              <p className="text-sm leading-relaxed text-[#57534E]">
                {payload.destination.routeSummary}
              </p>
            )}

            {payload.destination.highlights.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {payload.destination.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-lg bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#57534E] ring-1 ring-[#E6E4DD]"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}

            {payload.selectedActivities.length > 0 && (
              <div className="space-y-2 border-t border-[#F0EFEA] pt-3">
                <p className="text-xs font-semibold text-[#57534E]">
                  Geplante Punkte & Aktivitäten (wähle aus, was dir besonders gefällt):
                </p>
                {payload.selectedActivities.map((act) => {
                  const checked = favoriteActivities.includes(act.title);
                  return (
                    <label
                      key={act.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs transition ${
                        checked
                          ? 'border-[#1B4332] bg-[#EDF3F0]/50'
                          : 'border-[#E6E4DD] bg-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 font-semibold text-[#18181B]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFavoriteActivities((prev) =>
                              prev.includes(act.title)
                                ? prev.filter((x) => x !== act.title)
                                : [...prev, act.title]
                            )
                          }
                          className="accent-[#1B4332]"
                        />
                        {act.title}
                      </span>
                      <span className="tabular-nums text-[#6B6A66]">
                        ~{act.recommendedDays} T.
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {payload.savedFlights && payload.savedFlights.length > 0 && (
              <div className="space-y-2 border-t border-[#F0EFEA] pt-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                  <Plane className="h-3.5 w-3.5 text-[#1B4332]" />
                  Vorgemerkte Flugverbindungen
                </p>
                {payload.savedFlights.map((fl) => (
                  <div
                    key={fl.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#18181B]">
                        {fl.departureAirport} → {fl.destinationIata} · {fl.airline}
                      </span>
                      <span className="ml-2 text-[#6B6A66]">
                        {fl.isDirect ? 'Direkt' : '1+ Stopp'}
                        {fl.pricePerPersonChf ? ` · ${formatRoughChf(fl.pricePerPersonChf)}` : ''}
                      </span>
                    </div>
                    {fl.googleFlightsUrl && (
                      <a
                        href={fl.googleFlightsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                      >
                        Google Flights <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {payload.accommodations && payload.accommodations.length > 0 && (
              <div className="space-y-2 border-t border-[#F0EFEA] pt-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                  <Hotel className="h-3.5 w-3.5 text-[#1B4332]" />
                  Vorgemerkte Unterkünfte
                </p>
                {payload.accommodations.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#18181B]">{acc.name}</span>
                      {acc.pricePerNightChf && (
                        <span className="ml-2 tabular-nums text-[#6B6A66]">
                          {formatRoughChf(acc.pricePerNightChf)}/Nacht
                        </span>
                      )}
                    </div>
                    {acc.url && (
                      <a
                        href={acc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                      >
                        Ansehen <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {osmUrl && (
              <div className="overflow-hidden rounded-xl border border-[#E6E4DD]">
                <iframe
                  title={`Karte ${payload.destination.name}`}
                  src={osmUrl}
                  className="h-44 w-full bg-[#F3F2EE]"
                  loading="lazy"
                />
                <div className="flex items-center justify-between bg-[#FAF9F6] px-3 py-1.5 text-[11px] text-[#6B6A66]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {payload.destination.region}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(payload.destination.name)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                  >
                    Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Right: Read-Only Rough Budget Overview (How roughly things are planned) */}
          <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-[#E6E4DD] bg-white p-5 md:col-span-5">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6A66]">
                  Grober Kostenrahmen p. P.
                </span>
                <div className="mt-1 tabular-nums text-2xl font-extrabold text-[#1B4332]">
                  {formatRoughRangeChf(budget.totalPerPerson)}
                </div>
                <p className="mt-0.5 text-xs text-[#6B6A66]">
                  Richtwert für {payload.travelers}{' '}
                  {payload.travelers === 1 ? 'Person' : 'Personen'} · {payload.days} Tage · Stil:{' '}
                  <strong className="text-[#18181B]">{getComfortLabel(payload.comfortLevel)}</strong>
                </p>
              </div>

              {/* Proportional Visual Bar */}
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-[#6B6A66]">
                  Grobe Aufteilung (Richtwerte)
                </p>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#ECEAE3]">
                  <div
                    style={{ width: `${flightPct}%` }}
                    className="bg-[#1B4332]"
                    title="Anreise / Flug"
                  />
                  <div
                    style={{ width: `${accomPct}%` }}
                    className="bg-[#52796F]"
                    title="Unterkunft"
                  />
                  <div
                    style={{ width: `${onSitePct}%` }}
                    className="bg-[#B5C9B9]"
                    title="Vor Ort (Essen, Transport & Aktivitäten)"
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[#F0EFEA] pt-3 text-xs text-[#57534E]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
                    Anreise / Flug
                  </span>
                  <span className="tabular-nums font-semibold text-[#18181B]">
                    {formatRoughChf(budget.flight)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#52796F]" />
                    Unterkunft
                  </span>
                  <span className="tabular-nums font-semibold text-[#18181B]">
                    {formatRoughChf(budget.accommodation)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#B5C9B9]" />
                    Vor Ort (Essen, Transport & Aktivitäten)
                  </span>
                  <span className="tabular-nums font-semibold text-[#18181B]">
                    {formatRoughChf(onSiteCost)}
                  </span>
                </div>
              </div>

              <p className="rounded-xl bg-[#FAF9F6] p-3 text-[11px] leading-relaxed text-[#6B6A66]">
                Alle Beträge sind nur grobe Richtwerte zur Orientierung. Falls dir etwas zu teuer
                oder anders lieber wäre, gib es einfach unten bei der Umfrage an.
              </p>
            </div>

            <div className="border-t border-[#F0EFEA] pt-3">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[#1B4332]" />
                {icsDownloaded
                  ? 'Kalenderdatei (.ics) heruntergeladen!'
                  : 'Termin als .ics-Kalenderdatei laden'}
              </button>
              {!dateInfo.isExactDate && (
                <p className="mt-1.5 text-center text-[10px] text-[#8A867E]">
                  Enthält den geplanten Zeitraum ({MONTH_NAMES_DE[payload.month - 1]} {payload.year}
                  , {payload.days} Tage) als provisorischen Eintrag.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Survey / Umfrage Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-2xs"
        >
          <h2 className="text-base font-bold text-[#18181B]">
            Deine Rückmeldung an {payload.hostName}
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6A66]">
            Sag kurz Bescheid, ob der Plan für dich passt oder ob du noch Anpassungswünsche hast.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(
              [
                ['yes', 'Ja, ich bin dabei!', 'Passt für mich genau so', UserCheck],
                [
                  'maybe',
                  'Ich habe noch Anpassungen',
                  'z. B. Datum, Budget, Dauer oder Programm',
                  PencilLine,
                ],
                ['no', 'Leider nicht dabei', 'Diesmal passe ich', UserX],
              ] as const
            ).map(([val, title, desc, Icon]) => {
              const active = status === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatus(val)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? val === 'yes'
                        ? 'border-[#1B4332] bg-[#EDF3F0]'
                        : val === 'maybe'
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-rose-300 bg-rose-50'
                      : 'border-[#E6E4DD] bg-white hover:border-[#C9C6BC]'
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#18181B]" />
                  <div>
                    <div className="text-sm font-bold text-[#18181B]">{title}</div>
                    <div className="text-[11px] text-[#6B6A66]">{desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Survey Chips when "Ich habe noch Anpassungen" is selected */}
          {status === 'maybe' && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
              <p className="mb-2 text-xs font-semibold text-amber-950">
                Was würdest du gerne anpassen? (Mehrfachauswahl möglich)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ADJUSTMENT_QUICK_TOPICS.map((topic) => {
                  const active = adjustmentTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleAdjustmentTopic(topic)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'border border-amber-200 bg-white text-[#57534E] hover:border-amber-400'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                Dein Name *
              </label>
              <input
                required
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="z. B. Lukas, Sarah..."
                className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-sm font-semibold focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                Dein grobes Maximalbudget p. P. (CHF, optional)
              </label>
              <input
                type="number"
                min={200}
                step={100}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="z. B. 1500"
                className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-sm font-semibold focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold text-[#57534E]">
              {status === 'maybe'
                ? 'Deine konkreten Anpassungswünsche'
                : `Kurze Nachricht an ${payload.hostName} (optional)`}
            </label>
            <textarea
              rows={status === 'maybe' ? 3 : 2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                status === 'maybe'
                  ? 'z. B. Lieber eine Woche später, etwas günstiger übernachten oder noch Aktivität X ergänzen...'
                  : 'z. B. Mega Bock, passt perfekt!'
              }
              className={`w-full rounded-xl border px-3.5 py-2 text-sm focus:bg-white focus:outline-none ${
                status === 'maybe'
                  ? 'border-amber-300 bg-amber-50/40 focus:border-amber-500'
                  : 'border-[#E6E4DD] bg-[#FAF9F6] focus:border-[#1B4332]'
              }`}
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143326]"
            >
              Antwort für {payload.hostName} erstellen
            </button>
          </div>

          {generated && (
            <div className="mt-5 rounded-xl border border-[#DCE5DF] bg-[#EDF3F0] p-4">
              <p className="text-xs font-bold text-[#1B4332]">
                Antwort bereit – jetzt an {payload.hostName} zurücksenden:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={urlHashShareRepository.createWhatsAppUrl(whatsAppText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  <MessageCircle className="h-4 w-4" /> Per WhatsApp senden
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B4332]/30 bg-white px-4 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#FAF9F6]"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Kopiert!' : 'Antwort-Link kopieren'}
                </button>
                {isHostPreview && onDirectSubmitPreview && (
                  <button
                    type="button"
                    onClick={() => onDirectSubmitPreview(generated)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2E33]"
                  >
                    Direkt in Admin-Konsole übernehmen (Test)
                  </button>
                )}
              </div>
            </div>
          )}
        </form>
      </main>
    </div>
  );
};
