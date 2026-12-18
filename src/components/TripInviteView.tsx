import React, { useState } from 'react';
import {
  ArrowLeft,
  UserCheck,
  HelpCircle,
  UserX,
  SlidersHorizontal,
  Users,
  Copy,
  Check,
  MessageCircle,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import {
  RsvpStatus,
  SingleTripInvitePayload,
  TripRsvpResponse,
} from '../types';
import {
  calculateTripBudget,
  formatChf,
  getComfortLabel,
} from '../domain/budgetEngine';
import { urlHashShareRepository } from '../domain/shareRepository';
import { MONTH_NAMES_DE } from '../data/swissHolidays';

interface TripInviteViewProps {
  payload: SingleTripInvitePayload;
  isHostPreview?: boolean;
  onExit?: () => void;
  onDirectSubmitPreview?: (response: TripRsvpResponse) => void;
}

export const TripInviteView: React.FC<TripInviteViewProps> = ({
  payload,
  isHostPreview = false,
  onExit,
  onDirectSubmitPreview,
}) => {
  const [friendName, setFriendName] = useState('');
  const [status, setStatus] = useState<RsvpStatus>('yes');
  const [simTravelers, setSimTravelers] = useState(payload.travelers);
  const [comfortLevel, setComfortLevel] = useState(payload.comfortLevel);
  const [maxBudget, setMaxBudget] = useState('');
  const [favoriteActivities, setFavoriteActivities] = useState<string[]>(
    payload.selectedActivities.map((a) => a.title)
  );
  const [comment, setComment] = useState('');
  const [generated, setGenerated] = useState<TripRsvpResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const activitiesCost =
    payload.selectedActivities.length > 0
      ? payload.selectedActivities.reduce((s, a) => s + a.extraCostChf, 0)
      : null;

  const budget = calculateTripBudget({
    baseCosts: payload.destination.baseCosts,
    days: payload.days,
    travelers: simTravelers,
    comfortLevel,
    month: payload.month,
    variants: payload.destination.variants,
    variantId: payload.destination.variantId,
    seasonMultipliers: payload.destination.seasonMultipliers,
    selectedActivitiesCostChf: activitiesCost,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    const resp: TripRsvpResponse = {
      v: 1,
      tripId: payload.tripId,
      friendName: friendName.trim(),
      status,
      maxBudgetChf: maxBudget.trim() ? Number(maxBudget) : null,
      preferredComfort: comfortLevel,
      favoriteActivities,
      comment: comment.trim(),
      submittedAt: new Date().toISOString(),
    };
    setGenerated(resp);
  };

  const rsvpUrl = generated ? urlHashShareRepository.createRsvpUrl(generated) : '';
  const rsvpCode = generated ? urlHashShareRepository.createRsvpCode(generated) : '';
  const statusWord =
    status === 'yes' ? 'Bin dabei!' : status === 'maybe' ? 'Potenziell / Vielleicht' : 'Eher nicht';
  const whatsAppText = generated
    ? `Hey ${payload.hostName}! Zu deiner Reise-Idee ${payload.destination.flag} ${payload.destination.name} (${MONTH_NAMES_DE[payload.month - 1]} ${payload.year}): ${statusWord}\n\nAntwort direkt übernehmen:\n${rsvpUrl}\n\nCode: ${rsvpCode}`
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
      {/* Calm Editorial Top Bar */}
      <header className="border-b border-[#E6E4DD] bg-white">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isHostPreview ? 'Vorschau schliessen' : 'Selbst eine Reise planen'}
            </button>
          )}
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
            Reise-Einladung von {payload.hostName}
          </p>
          <div className="mt-2 flex items-center gap-3.5">
            <span className="text-4xl">{payload.destination.flag}</span>
            <div>
              <h1 className="text-2xl font-extrabold text-[#18181B] sm:text-3xl">
                {payload.destination.name}
              </h1>
              <p className="text-sm text-[#57534E]">
                {MONTH_NAMES_DE[payload.month - 1]} {payload.year} · {payload.days} Tage · Anreise
                ab CH: {payload.destination.flightHoursFromCH}
              </p>
            </div>
          </div>
          {payload.inviteMessage && (
            <blockquote className="mt-4 rounded-xl border-l-3 border-[#1B4332] bg-[#FAF9F6] px-4 py-3 text-sm text-[#18181B]">
              „{payload.inviteMessage}“
            </blockquote>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Interactive Cost & Group Size Simulator */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-5 md:col-span-7">
            <h2 className="text-sm font-bold text-[#18181B]">
              Geplante Aktivitäten & Idee
            </h2>
            {payload.selectedActivities.length > 0 ? (
              <div className="space-y-2">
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
            ) : (
              <p className="text-sm leading-relaxed text-[#57534E]">
                {payload.destination.routeSummary}
              </p>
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

          {/* Interactive Budget Explorer */}
          <div className="space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-5 md:col-span-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6A66]">
                Budget-Schätzung p. P.
              </span>
              <div className="mt-1 tabular-nums text-3xl font-extrabold text-[#1B4332]">
                {formatChf(budget.totalPerPerson)}
              </div>
              <p className="text-xs text-[#6B6A66]">
                bei {simTravelers} {simTravelers === 1 ? 'Person' : 'Personen'} · {payload.days}{' '}
                Tage
              </p>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#57534E]">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#1B4332]" /> Wenn wir zu … gehen
                </span>
                <span>{simTravelers} Pers.</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSimTravelers(n)}
                    className={`rounded-lg py-1 text-xs font-semibold ${
                      simTravelers === n
                        ? 'bg-[#18181B] text-white'
                        : 'bg-[#F3F2EE] text-[#57534E]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-[#57534E]">
                <span className="inline-flex items-center gap-1">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#1B4332]" /> Stil
                </span>
                <span className="text-[#1B4332]">{getComfortLabel(comfortLevel)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={comfortLevel}
                onChange={(e) => setComfortLevel(Number(e.target.value))}
                className="editorial-slider w-full"
              />
            </div>

            <div className="space-y-1 border-t border-[#F0EFEA] pt-3 text-xs text-[#57534E]">
              <div className="flex justify-between">
                <span>Anreise / Flug</span>
                <span className="tabular-nums font-semibold text-[#18181B]">
                  {formatChf(budget.flight)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Unterkunft</span>
                <span className="tabular-nums font-semibold text-[#18181B]">
                  {formatChf(budget.accommodation)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Transport / Auto</span>
                <span className="tabular-nums font-semibold text-[#18181B]">
                  {formatChf(budget.transport)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Essen & Aktivitäten</span>
                <span className="tabular-nums font-semibold text-[#18181B]">
                  {formatChf(budget.food + budget.activities)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* RSVP Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E6E4DD] bg-white p-6 shadow-2xs"
        >
          <h2 className="text-base font-bold text-[#18181B]">
            Wärst du bei dieser Reise dabei?
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(
              [
                ['yes', 'Bin dabei!', 'Klingt stark, ich hätte Bock', UserCheck],
                ['maybe', 'Vielleicht', 'Kommt auf Datum / Budget an', HelpCircle],
                ['no', 'Eher nicht', 'Diesmal passe ich', UserX],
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
                Dein Maximalbudget p. P. (CHF, optional)
              </label>
              <input
                type="number"
                min={200}
                step={100}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="z. B. 2000"
                className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-sm font-semibold focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold text-[#57534E]">
              Kurze Nachricht an {payload.hostName} (optional)
            </label>
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="z. B. Ab Mitte September wäre ich mega gern dabei!"
              className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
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
                    Direkt in meinen Planer übernehmen (Test)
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
