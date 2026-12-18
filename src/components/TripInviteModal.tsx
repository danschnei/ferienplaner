import React, { useMemo, useState } from 'react';
import {
  X,
  Copy,
  Check,
  MessageCircle,
  Eye,
  Lock,
  Users,
  Trash2,
  Download,
  UserCheck,
  PencilLine,
  UserX,
  CalendarPlus,
} from 'lucide-react';
import {
  Destination,
  PlannedTrip,
  SingleTripInvitePayload,
  TripRsvpResponse,
} from '../types';
import { calculateTripBudget, formatChf, formatRoughRangeChf } from '../domain/budgetEngine';
import { downloadTripIcs } from '../domain/icsExport';
import { urlHashShareRepository } from '../domain/shareRepository';
import { MONTH_NAMES_DE } from '../data/swissHolidays';

interface TripInviteModalProps {
  trip: PlannedTrip;
  destination: Destination;
  hostName: string;
  onClose: () => void;
  onUpdateTrip: (updated: PlannedTrip) => void;
  onPreviewInvite: (payload: SingleTripInvitePayload) => void;
}

export const TripInviteModal: React.FC<TripInviteModalProps> = ({
  trip,
  destination,
  hostName,
  onClose,
  onUpdateTrip,
  onPreviewInvite,
}) => {
  const [inviteMessage, setInviteMessage] = useState(
    trip.inviteMessage ||
      `Hey! Hättest du Bock im ${MONTH_NAMES_DE[trip.month - 1]} ${trip.year} (${trip.days} Tage) mit nach ${destination.name} zu kommen?`
  );
  const [copied, setCopied] = useState(false);
  const [rsvpInput, setRsvpInput] = useState('');
  const [rsvpStatusMsg, setRsvpStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const payload: SingleTripInvitePayload = useMemo(
    () => ({
      v: 1,
      tripId: trip.id,
      hostName: hostName || 'Daniel',
      inviteMessage,
      year: trip.year,
      month: trip.month,
      days: trip.days,
      startDate: trip.startDate,
      travelers: trip.travelers,
      comfortLevel: trip.comfortLevel,
      destination: {
        id: destination.id,
        name: destination.name,
        subtitle: destination.subtitle,
        region: destination.region,
        flag: destination.flag,
        flightHoursFromCH: destination.flightHoursFromCH,
        isRoadtrip: destination.isRoadtrip,
        bestMonths: destination.bestMonths,
        shoulderMonths: destination.shoulderMonths,
        coords: destination.coords,
        routeSummary: destination.routeSummary,
        highlights: destination.highlights,
        baseCosts: destination.baseCosts,
        variants: destination.variants,
        variantId: trip.variantId ?? destination.variants?.[0]?.id,
        seasonMultipliers: destination.seasonMultipliers,
      },
      selectedActivities: (trip.selectedActivities ?? []).map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        recommendedDays: a.recommendedDays,
        extraCostChf: a.extraCostChf,
      })),
      accommodations: trip.accommodations ?? [],
      savedFlights: trip.savedFlights ?? [],
    }),
    [trip, destination, hostName, inviteMessage]
  );

  const inviteUrl = useMemo(
    () => urlHashShareRepository.createSingleTripInviteUrl(payload),
    [payload]
  );

  const activitiesCost =
    trip.selectedActivities && trip.selectedActivities.length > 0
      ? trip.selectedActivities.reduce((s, a) => s + a.extraCostChf, 0)
      : null;

  const budget = calculateTripBudget({
    baseCosts: destination.baseCosts,
    days: trip.days,
    travelers: trip.travelers,
    comfortLevel: trip.comfortLevel,
    month: trip.month,
    variants: destination.variants,
    variantId: trip.variantId,
    seasonMultipliers: destination.seasonMultipliers,
    selectedActivitiesCostChf: activitiesCost,
  });

  const rsvps = trip.rsvps ?? [];
  const yesCount = rsvps.filter((r) => r.status === 'yes').length;
  const maybeCount = rsvps.filter((r) => r.status === 'maybe').length;
  const noCount = rsvps.filter((r) => r.status === 'no').length;
  const potentialTotalGroup = Math.min(8, 1 + yesCount + maybeCount);

  const handleSaveMessage = (msg: string) => {
    setInviteMessage(msg);
    onUpdateTrip({ ...trip, inviteMessage: msg });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Einladungslink kopieren:', inviteUrl);
    }
  };

  const handleImportRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = urlHashShareRepository.parseRsvpInput(rsvpInput);
    if (!parsed) {
      setRsvpStatusMsg({
        type: 'err',
        text: 'Antwort-Link oder FP-RSVP Code konnte nicht gelesen werden.',
      });
      return;
    }
    const filtered = rsvps.filter(
      (r) => r.friendName.toLowerCase() !== parsed.friendName.toLowerCase()
    );
    onUpdateTrip({ ...trip, rsvps: [...filtered, parsed] });
    setRsvpInput('');
    setRsvpStatusMsg({
      type: 'ok',
      text: `Rückmeldung von ${parsed.friendName} eingetragen!`,
    });
    setTimeout(() => setRsvpStatusMsg(null), 3500);
  };

  const handleDeleteRsvp = (friendName: string) => {
    onUpdateTrip({
      ...trip,
      rsvps: rsvps.filter((r) => r.friendName !== friendName),
    });
  };

  const whatsAppText = `${inviteMessage}\n\n${destination.flag} ${destination.name} (${MONTH_NAMES_DE[trip.month - 1]} ${trip.year} · ${trip.days} Tage · ${formatRoughRangeChf(budget.totalPerPerson)} p. P.)\n\nSchau dir die Reisedetails an, lade dir den Termin in den Kalender und sag kurz Bescheid:\n${inviteUrl}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-3 backdrop-blur-xs sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#ECEAE3] bg-[#FAF9F6] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{destination.flag}</span>
            <div>
              <h2 className="text-lg font-bold text-[#18181B]">
                Einzelne Reise teilen: {destination.name}
              </h2>
              <p className="text-xs text-[#6B6A66]">
                {MONTH_NAMES_DE[trip.month - 1]} {trip.year} · {trip.days} Tage ·{' '}
                {formatRoughRangeChf(budget.totalPerPerson)} p. P.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8A867E] hover:bg-[#ECEAE3] hover:text-[#18181B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Privacy Reassurance */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#DCE5DF] bg-[#EDF3F0]/60 px-3.5 py-2.5 text-xs text-[#1B4332]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Nur Umfrage-Ansicht für Freunde:</strong> Über diesen Link sehen Freunde{' '}
              <em>ausschliesslich diese eine Reise</em> (Details, grober Kostenrahmen &amp;
              .ics-Kalenderdatei) und können per Umfrage antworten (<em>Ja, ich bin dabei</em> oder{' '}
              <em>Ich habe noch Anpassungen</em>) – ohne Zugriff auf deine Admin-Konsole.
            </span>
          </div>

          {/* Optional exact start date for ICS calendar export */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
            <label className="font-semibold text-[#57534E]">
              Exaktes Startdatum für Kalender-Export (.ics, optional):
            </label>
            <input
              type="date"
              value={trip.startDate ?? ''}
              onChange={(e) => onUpdateTrip({ ...trip, startDate: e.target.value || undefined })}
              className="rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B]"
            />
          </div>

          {/* Invite Message + Share Buttons */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#57534E]">
              Deine Frage an Freunde
            </label>
            <textarea
              rows={2}
              value={inviteMessage}
              onChange={(e) => handleSaveMessage(e.target.value)}
              className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3 text-sm text-[#18181B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Einladungslink kopiert!' : 'Einladungslink kopieren'}
              </button>
              <a
                href={urlHashShareRepository.createWhatsAppUrl(whatsAppText)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2E2E33]"
              >
                <MessageCircle className="h-4 w-4" /> Per WhatsApp senden
              </a>
              <button
                type="button"
                onClick={() => onPreviewInvite(payload)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D5CC] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]"
              >
                <Eye className="h-4 w-4" /> Als Freund testen
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTripIcs({
                    tripId: trip.id,
                    destinationName: destination.name,
                    destinationFlag: destination.flag,
                    region: destination.region,
                    year: trip.year,
                    month: trip.month,
                    days: trip.days,
                    startDate: trip.startDate,
                    travelers: trip.travelers,
                    hostName,
                    routeSummary: destination.routeSummary,
                    activities: trip.selectedActivities,
                    estimatedPerPersonChf: budget.totalPerPerson,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D5CC] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#18181B] hover:border-[#1B4332]"
                title="Reise direkt als .ics Kalenderdatei herunterladen"
              >
                <CalendarPlus className="h-4 w-4 text-[#1B4332]" /> .ics
              </button>
            </div>
          </div>

          {/* Who is potentially in? */}
          <div className="border-t border-[#F0EFEA] pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#18181B]">
                <Users className="h-4 w-4 text-[#1B4332]" />
                Wer wäre bei dieser Reise dabei?
              </h3>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="rounded-md bg-[#EDF3F0] px-2 py-0.5 text-[#1B4332]">
                  {yesCount} Dabei
                </span>
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-800">
                  {maybeCount} Anpassungen
                </span>
                <span className="rounded-md bg-[#F3F2EE] px-2 py-0.5 text-[#6B6A66]">
                  {noCount} Nicht dabei
                </span>
              </div>
            </div>

            {rsvps.length > 0 && potentialTotalGroup !== trip.travelers && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
                <span className="text-[#57534E]">
                  Mit dir + Interessierten wärt ihr bis zu{' '}
                  <strong>{potentialTotalGroup} Personen</strong> (aktuell kalkuliert:{' '}
                  {trip.travelers} Pers.).
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateTrip({ ...trip, travelers: potentialTotalGroup })}
                  className="rounded-lg bg-[#1B4332] px-2.5 py-1 font-semibold text-white hover:bg-[#143326]"
                >
                  Auf {potentialTotalGroup} Pers. anpassen
                </button>
              </div>
            )}

            {rsvps.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E6E4DD] bg-[#FAF9F6] p-4 text-center text-xs text-[#8A867E]">
                Noch keine Rückmeldungen. Schicke den Link an Freunde oder klicke oben auf „Als
                Freund testen“.
              </p>
            ) : (
              <div className="space-y-2">
                {rsvps.map((r: TripRsvpResponse) => (
                  <div
                    key={r.friendName}
                    className="rounded-xl border border-[#E6E4DD] bg-white p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {r.status === 'yes' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#EDF3F0] px-2 py-0.5 font-bold text-[#1B4332]">
                            <UserCheck className="h-3.5 w-3.5" /> Ja, dabei!
                          </span>
                        )}
                        {r.status === 'maybe' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                            <PencilLine className="h-3.5 w-3.5" /> Anpassungen
                          </span>
                        )}
                        {r.status === 'no' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 font-bold text-rose-700">
                            <UserX className="h-3.5 w-3.5" /> Nicht dabei
                          </span>
                        )}
                        <span className="font-bold text-[#18181B]">{r.friendName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.maxBudgetChf && (
                          <span className="tabular-nums font-semibold text-[#57534E]">
                            Max. {formatChf(r.maxBudgetChf)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteRsvp(r.friendName)}
                          className="text-[#8A867E] hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {r.adjustmentTopics && r.adjustmentTopics.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {r.adjustmentTopics.map((topic) => (
                          <span
                            key={topic}
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    )}
                    {r.comment && <p className="mt-1.5 italic text-[#57534E]">„{r.comment}“</p>}
                    {r.favoriteActivities.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#6B6A66]">
                        Interessiert an: {r.favoriteActivities.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Import Friend RSVP Reply */}
            <form onSubmit={handleImportRsvp} className="mt-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                <Download className="h-3.5 w-3.5 text-[#1B4332]" />
                Antwort-Link / Code eines Freundes einlesen
              </label>
              <div className="flex gap-2">
                <input
                  value={rsvpInput}
                  onChange={(e) => setRsvpInput(e.target.value)}
                  placeholder="Link (#rsvp=...) oder FP-RSVP:... einfügen"
                  className="flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B4332]"
                >
                  Übernehmen
                </button>
              </div>
              {rsvpStatusMsg && (
                <p
                  className={`text-xs font-semibold ${
                    rsvpStatusMsg.type === 'ok' ? 'text-[#1B4332]' : 'text-rose-600'
                  }`}
                >
                  {rsvpStatusMsg.text}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
