import React, { useMemo, useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Eye,
  Plus,
  Trash2,
  ThumbsUp,
  Meh,
  Ban,
  Trophy,
  Download,
  Users,
  Wallet,
  Sparkles,
} from 'lucide-react';
import {
  AppSettings,
  Destination,
  FriendShortlistPayload,
  FriendVoteResponse,
  SavedShortlist,
} from '../types';
import {
  calculateTripBudget,
  formatChf,
  getComfortLabel,
  getSeasonStatus,
} from '../domain/budgetEngine';
import { urlHashShareRepository } from '../domain/shareRepository';
import {
  estimateOptimalVacationDays,
  MONTH_NAMES_DE,
  MONTH_SHORT_DE,
} from '../data/swissHolidays';

interface FriendShortlistProps {
  settings: AppSettings;
  destinations: Destination[];
  shortlists: SavedShortlist[];
  activeShortlistId: string;
  onSelectShortlist: (id: string) => void;
  onCreateShortlist: () => void;
  onUpdateShortlist: (updated: SavedShortlist) => void;
  onDeleteShortlist: (id: string) => void;
  onImportFeedback: (response: FriendVoteResponse) => void;
  onPreviewAsFriend: (payload: FriendShortlistPayload) => void;
}

export const FriendShortlist: React.FC<FriendShortlistProps> = ({
  settings,
  destinations,
  shortlists,
  activeShortlistId,
  onSelectShortlist,
  onCreateShortlist,
  onUpdateShortlist,
  onDeleteShortlist,
  onImportFeedback,
  onPreviewAsFriend,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);
  const [destToAdd, setDestToAdd] = useState<string>('');

  const destMap = useMemo(
    () => new Map(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const active =
    shortlists.find((s) => s.id === activeShortlistId) ?? shortlists[0] ?? null;

  const payload: FriendShortlistPayload | null = useMemo(() => {
    if (!active) return null;
    const options = active.optionConfigs
      .map((cfg) => {
        const d = destMap.get(cfg.destinationId);
        if (!d) return null;
        return {
          destinationId: d.id,
          name: d.name,
          subtitle: d.subtitle,
          flag: d.flag,
          region: d.region,
          month: cfg.month,
          days: cfg.days,
          flightHoursFromCH: d.flightHoursFromCH,
          isRoadtrip: d.isRoadtrip,
          bestMonths: d.bestMonths,
          shoulderMonths: d.shoulderMonths,
          highlights: d.highlights.slice(0, 4),
          routeSummary: d.routeSummary,
          baseCosts: d.baseCosts,
          variants: d.variants,
          variantId: cfg.variantId ?? d.variants?.[0]?.id,
          seasonMultipliers: d.seasonMultipliers,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      v: 1,
      id: active.id,
      title: active.title,
      hostName: active.hostName || settings.hostName || 'Daniel',
      year: active.year,
      travelers: active.travelers,
      comfortLevel: active.comfortLevel,
      note: active.note,
      options,
    };
  }, [active, destMap, settings.hostName]);

  const shareUrl = useMemo(() => {
    if (!payload) return '';
    return urlHashShareRepository.createShareUrl(payload);
  }, [payload]);

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt('Link kopieren:', shareUrl);
    }
  };

  const handleImportFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = urlHashShareRepository.parseFeedbackInput(feedbackInput);
    if (!parsed) {
      setFeedbackStatus({
        type: 'err',
        msg: 'Code oder Link konnte nicht gelesen werden. Bitte kompletten Feedback-Link oder FP-VOTE-Code einfügen.',
      });
      return;
    }
    onImportFeedback(parsed);
    setFeedbackInput('');
    setFeedbackStatus({
      type: 'ok',
      msg: `Feedback von ${parsed.friendName} erfolgreich importiert!`,
    });
    setTimeout(() => setFeedbackStatus(null), 4000);
  };

  const handleDeleteResponse = (friendName: string) => {
    if (!active) return;
    onUpdateShortlist({
      ...active,
      responses: active.responses.filter((r) => r.friendName !== friendName),
    });
  };

  // Compute group ranking & budget intersection
  const groupStats = useMemo(() => {
    if (!active || !payload) return null;
    const budgets = active.responses
      .map((r) => r.maxBudgetChf)
      .filter((b): b is number => b !== null && b > 0);
    const minGroupBudget = budgets.length > 0 ? Math.min(...budgets) : null;
    const avgComfort =
      active.responses.length > 0
        ? Math.round(
            active.responses.reduce((acc, r) => acc + r.preferredComfort, 0) /
              active.responses.length
          )
        : active.comfortLevel;

    const ranked = payload.options
      .map((opt) => {
        let tops = 0;
        let okays = 0;
        let vetos = 0;
        active.responses.forEach((r) => {
          const v = r.votes[opt.destinationId];
          if (v === 'top') tops++;
          else if (v === 'okay') okays++;
          else if (v === 'veto') vetos++;
        });
        const score = tops * 2 + okays * 1 - vetos * 5;
        const budget = calculateTripBudget({
          baseCosts: opt.baseCosts,
          days: opt.days,
          travelers: active.travelers,
          comfortLevel: active.comfortLevel,
          month: opt.month,
          variants: opt.variants,
          variantId: opt.variantId,
          seasonMultipliers: opt.seasonMultipliers,
        });
        const fitsGroupBudget =
          minGroupBudget === null ? true : budget.totalPerPerson <= minGroupBudget;
        return { opt, tops, okays, vetos, score, budget, fitsGroupBudget };
      })
      .sort((a, b) => b.score - a.score);

    return { minGroupBudget, avgComfort, ranked };
  }, [active, payload]);

  if (!active || !payload) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900">Noch keine Freunde-Shortlist vorhanden</h2>
        <p className="mt-1 text-sm text-slate-500">
          Erstelle eine Shortlist mit 2–4 Reisevorschlägen und schicke sie per Link an deine Freunde.
        </p>
        <button
          type="button"
          onClick={onCreateShortlist}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" /> Neue Shortlist erstellen
        </button>
      </div>
    );
  }

  const availableToAdd = destinations.filter(
    (d) => !active.optionConfigs.some((c) => c.destinationId === d.id)
  );

  const whatsAppShareText = `Hey! 🌍 Ich habe ${payload.options.length} Ferienvorschläge für "${payload.title}" zusammengestellt (${active.travelers} Pers.). Öffne den Link, teste den Budget-Regler und stimm ab:\n\n${shareUrl}`;

  return (
    <div className="space-y-6">
      {/* Shortlist Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {shortlists.map((sl) => (
            <button
              key={sl.id}
              type="button"
              onClick={() => onSelectShortlist(sl.id)}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                sl.id === active.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {sl.title}{' '}
              <span className="ml-1 rounded-full bg-black/15 px-1.5 py-0.5 text-[11px]">
                {sl.optionConfigs.length}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={onCreateShortlist}
            className="inline-flex items-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 hover:border-teal-500 hover:text-teal-700"
          >
            <Plus className="h-4 w-4" /> Neue Shortlist
          </button>
        </div>

        {shortlists.length > 1 && (
          <button
            type="button"
            onClick={() => onDeleteShortlist(active.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" /> Shortlist löschen
          </button>
        )}
      </div>

      {/* Shortlist Config & Live Budget Slider */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Titel der Abstimmung
                </label>
                <input
                  value={active.title}
                  onChange={(e) => onUpdateShortlist({ ...active, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Dein Name (Host)
                </label>
                <input
                  value={active.hostName}
                  onChange={(e) => onUpdateShortlist({ ...active, hostName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nachricht an deine Freunde
              </label>
              <input
                value={active.note}
                onChange={(e) => onUpdateShortlist({ ...active, note: e.target.value })}
                placeholder="z. B. Gebt euer Budget-Limit an und stimmt für eure Favoriten!"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Jahr</label>
                <select
                  value={active.year}
                  onChange={(e) => onUpdateShortlist({ ...active, year: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-bold"
                >
                  {settings.years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Gruppengrösse ({active.travelers} Pers.)
                </label>
                <div className="grid grid-cols-8 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onUpdateShortlist({ ...active, travelers: n })}
                      className={`rounded-lg py-1.5 text-xs font-bold ${
                        active.travelers === n
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                  <span>Budget-Regler</span>
                  <span className="text-teal-700">
                    {getComfortLabel(active.comfortLevel)} ({active.comfortLevel}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={active.comfortLevel}
                  onChange={(e) =>
                    onUpdateShortlist({ ...active, comfortLevel: Number(e.target.value) })
                  }
                  className="budget-slider mt-1 w-full"
                />
              </div>
            </div>
          </div>

          {/* Share-Link Action Card (Zero-Backend 0 CHF) */}
          <div className="flex flex-col justify-between rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-emerald-50 p-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-teal-950">
                  <Share2 className="h-4 w-4 text-teal-700" />
                  An Freunde senden (0 CHF, kein Login)
                </h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-teal-800 ring-1 ring-teal-200">
                  Zero-Backend Link
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-teal-900/80">
                Alle {payload.options.length} Vorschläge inkl. Kostenmodell stecken komprimiert im
                Link. Deine Freunde öffnen ihn im Browser, testen den Regler und senden dir ihr
                Feedback per WhatsApp zurück.
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
                >
                  {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedLink ? 'Link kopiert!' : 'Share-Link kopieren'}
                </button>
                <a
                  href={urlHashShareRepository.createWhatsAppUrl(whatsAppShareText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              </div>
              <button
                type="button"
                onClick={() => onPreviewAsFriend(payload)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-teal-800 ring-1 ring-teal-300 transition hover:bg-teal-100/50"
              >
                <Eye className="h-4 w-4" /> Als Freund testen (Abstimmungs-Ansicht öffnen)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            Side-by-Side-Vergleich ({active.optionConfigs.length} / 5 Vorschläge)
          </h3>
          {active.optionConfigs.length < 5 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={destToAdd}
                onChange={(e) => setDestToAdd(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="">+ Destination zur Shortlist hinzufügen...</option>
                {availableToAdd.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.flag} {d.name} ({d.defaultDays} T.)
                  </option>
                ))}
              </select>
              {destToAdd && (
                <button
                  type="button"
                  onClick={() => {
                    const d = destMap.get(destToAdd);
                    if (!d) return;
                    onUpdateShortlist({
                      ...active,
                      optionConfigs: [
                        ...active.optionConfigs,
                        {
                          destinationId: d.id,
                          month: d.bestMonths[0] ?? 9,
                          days: d.defaultDays,
                          variantId: d.variants?.[0]?.id,
                        },
                      ],
                    });
                    setDestToAdd('');
                  }}
                  className="rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Hinzufügen
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {active.optionConfigs.map((cfg) => {
            const dest = destMap.get(cfg.destinationId);
            if (!dest) return null;
            const budget = calculateTripBudget({
              baseCosts: dest.baseCosts,
              days: cfg.days,
              travelers: active.travelers,
              comfortLevel: active.comfortLevel,
              month: cfg.month,
              variants: dest.variants,
              variantId: cfg.variantId,
              seasonMultipliers: dest.seasonMultipliers,
            });
            const season = getSeasonStatus(cfg.month, dest.bestMonths, dest.shoulderMonths);
            const vac = estimateOptimalVacationDays(
              active.year,
              cfg.month,
              cfg.days,
              settings.canton
            );

            return (
              <div
                key={cfg.destinationId}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-3xl">{dest.flag}</span>
                      <div>
                        <h4 className="font-bold text-slate-900">{dest.name}</h4>
                        <p className="text-[11px] text-slate-500">{dest.subtitle}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShortlist({
                          ...active,
                          optionConfigs: active.optionConfigs.filter(
                            (o) => o.destinationId !== cfg.destinationId
                          ),
                        })
                      }
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Entfernen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Quick Month & Days Tweak */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <select
                      value={cfg.month}
                      onChange={(e) =>
                        onUpdateShortlist({
                          ...active,
                          optionConfigs: active.optionConfigs.map((o) =>
                            o.destinationId === cfg.destinationId
                              ? { ...o, month: Number(e.target.value) }
                              : o
                          ),
                        })
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold"
                    >
                      {MONTH_SHORT_DE.map((m, idx) => (
                        <option key={m} value={idx + 1}>
                          {m} {active.year}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                      <input
                        type="number"
                        min={2}
                        max={35}
                        value={cfg.days}
                        onChange={(e) =>
                          onUpdateShortlist({
                            ...active,
                            optionConfigs: active.optionConfigs.map((o) =>
                              o.destinationId === cfg.destinationId
                                ? { ...o, days: Math.max(2, Number(e.target.value)) }
                                : o
                            ),
                          })
                        }
                        className="w-10 bg-transparent font-bold"
                      />
                      <span className="text-slate-500">Tage</span>
                    </div>
                  </div>

                  {/* Price & Breakdown */}
                  <div className="mt-3 rounded-2xl bg-slate-50 p-3">
                    <div className="text-xl font-extrabold text-teal-700">
                      {formatChf(budget.totalPerPerson)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      p. P. ({active.travelers} Pers.) · Gruppe: {formatChf(budget.totalGroup)}
                    </div>
                    <div className="mt-2 space-y-0.5 text-[11px] text-slate-600">
                      <div className="flex justify-between">
                        <span>Flug ab CH ({dest.flightHoursFromCH})</span>
                        <span className="font-semibold">{formatChf(budget.flight)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Unterkunft</span>
                        <span className="font-semibold">{formatChf(budget.accommodation)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Transport / Auto</span>
                        <span className="font-semibold">{formatChf(budget.transport)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Essen & Aktivitäten</span>
                        <span className="font-semibold">
                          {formatChf(budget.food + budget.activities)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        season === 'best'
                          ? 'bg-emerald-100 text-emerald-800'
                          : season === 'shoulder'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {season === 'best'
                        ? 'Beste Saison'
                        : season === 'shoulder'
                        ? 'Übergang'
                        : 'Ungünstig'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      ~{vac.vacationDays} Ferientage ({settings.canton})
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Import & Group Match Dashboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Import Box */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Download className="h-4 w-4 text-teal-600" />
            Freunde-Feedback importieren
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Füge den Feedback-Link oder den <code className="rounded bg-slate-100 px-1">FP-VOTE:...</code> Code ein, den dir deine Freunde per WhatsApp zurückgeschickt haben.
          </p>
          <form onSubmit={handleImportFeedbackSubmit} className="mt-3 space-y-2.5">
            <textarea
              rows={3}
              value={feedbackInput}
              onChange={(e) => setFeedbackInput(e.target.value)}
              placeholder="WhatsApp-Nachricht, Feedback-Link (#feedback=...) oder FP-VOTE:... hier einfügen"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs focus:border-teal-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              Feedback einlesen & auswerten
            </button>
          </form>

          {feedbackStatus && (
            <div
              className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
                feedbackStatus.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
              }`}
            >
              {feedbackStatus.msg}
            </div>
          )}

          {/* Respondents List */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-teal-600" />
                Eingegangene Rückmeldungen ({active.responses.length})
              </span>
            </div>
            {active.responses.length === 0 ? (
              <p className="text-xs text-slate-400">
                Noch keine Rückmeldungen importiert. Klicke oben auf „Als Freund testen“, um den
                kompletten Abstimmungs-Flow direkt auszuprobieren!
              </p>
            ) : (
              <div className="space-y-2">
                {active.responses.map((r) => (
                  <div
                    key={r.friendName}
                    className="rounded-2xl bg-slate-50 p-3 text-xs ring-1 ring-slate-200/70"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{r.friendName}</span>
                      <div className="flex items-center gap-2">
                        {r.maxBudgetChf && (
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 font-semibold text-teal-800">
                            Max. {formatChf(r.maxBudgetChf)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteResponse(r.friendName)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Stimme entfernen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {r.comment && (
                      <p className="mt-1 italic text-slate-600">„{r.comment}“</p>
                    )}
                    {r.suggestedDestination && (
                      <p className="mt-1 font-medium text-indigo-700">
                        <Sparkles className="mr-1 inline h-3 w-3" />
                        Eigener Vorschlag: {r.suggestedDestination}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Group Match Matrix */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trophy className="h-4 w-4 text-amber-500" />
              Gruppen-Auswertung & Budget-Match
            </h3>
            {groupStats?.minGroupBudget && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                <Wallet className="h-3.5 w-3.5" />
                Gemeinsames Budget-Limit: {formatChf(groupStats.minGroupBudget)} p. P.
              </span>
            )}
          </div>

          {!groupStats || active.responses.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
              <Trophy className="mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">
                Sobald Freunde abstimmen, erscheint hier das Ranking
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Inkl. Top/Okay/Veto-Punkten, kleinstem gemeinsamem Budget-Nenner und Warnung bei
                einem Veto.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupStats.ranked.map((row, idx) => (
                <div
                  key={row.opt.destinationId}
                  className={`rounded-2xl border p-4 ${
                    row.vetos > 0
                      ? 'border-rose-200 bg-rose-50/40'
                      : idx === 0
                      ? 'border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-200'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                          idx === 0 && row.vetos === 0
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="text-2xl">{row.opt.flag}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{row.opt.name}</span>
                          <span className="text-xs text-slate-500">
                            {MONTH_NAMES_DE[row.opt.month - 1]} · {row.opt.days} T.
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-teal-700">
                            {formatChf(row.budget.totalPerPerson)} p. P.
                          </span>
                          {!row.fitsGroupBudget && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              Über Gruppen-Limit!
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">
                        <ThumbsUp className="h-3 w-3" /> {row.tops}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
                        <Meh className="h-3 w-3" /> {row.okays}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-rose-800">
                        <Ban className="h-3 w-3" /> {row.vetos}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
