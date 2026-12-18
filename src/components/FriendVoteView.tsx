import React, { useState } from 'react';
import {
  ThumbsUp,
  Meh,
  Ban,
  Copy,
  Check,
  MessageCircle,
  SlidersHorizontal,
  ArrowLeft,
  Plane,
  Wallet,
  Sparkles,
} from 'lucide-react';
import {
  FriendShortlistPayload,
  FriendVoteResponse,
  VoteChoice,
} from '../types';
import {
  calculateTripBudget,
  formatChf,
  getComfortLabel,
  getSeasonStatus,
} from '../domain/budgetEngine';
import { urlHashShareRepository } from '../domain/shareRepository';
import { MONTH_NAMES_DE } from '../data/swissHolidays';

interface FriendVoteViewProps {
  payload: FriendShortlistPayload;
  isHostPreview?: boolean;
  onExitToHost?: () => void;
  onDirectSubmitPreview?: (response: FriendVoteResponse) => void;
}

export const FriendVoteView: React.FC<FriendVoteViewProps> = ({
  payload,
  isHostPreview = false,
  onExitToHost,
  onDirectSubmitPreview,
}) => {
  const [friendName, setFriendName] = useState('');
  const [comfortLevel, setComfortLevel] = useState(payload.comfortLevel);
  const [maxBudgetChf, setMaxBudgetChf] = useState<string>('');
  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});
  const [comment, setComment] = useState('');
  const [suggestedDestination, setSuggestedDestination] = useState('');
  const [generatedResponse, setGeneratedResponse] = useState<FriendVoteResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const numericMaxBudget = maxBudgetChf.trim() ? Number(maxBudgetChf) : null;

  const setVote = (destId: string, choice: VoteChoice) => {
    setVotes((prev) => ({ ...prev, [destId]: choice }));
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    const resp: FriendVoteResponse = {
      v: 1,
      shortlistId: payload.id,
      friendName: friendName.trim(),
      submittedAt: new Date().toISOString(),
      maxBudgetChf: numericMaxBudget,
      preferredComfort: comfortLevel,
      votes,
      comment: comment.trim(),
      suggestedDestination: suggestedDestination.trim() || undefined,
    };
    setGeneratedResponse(resp);
  };

  const feedbackUrl = generatedResponse
    ? urlHashShareRepository.createFeedbackUrl(generatedResponse)
    : '';
  const feedbackCode = generatedResponse
    ? urlHashShareRepository.createFeedbackCode(generatedResponse)
    : '';

  const whatsAppReplyText = generatedResponse
    ? `Hey ${payload.hostName}! Hier mein Feedback zu "${payload.title}" (${generatedResponse.friendName}${
        generatedResponse.maxBudgetChf ? `, Max. ${formatChf(generatedResponse.maxBudgetChf)}` : ''
      }):\n\n${feedbackUrl}\n\nCode: ${feedbackCode}`
    : '';

  const handleCopyFeedback = async () => {
    if (!feedbackUrl) return;
    try {
      await navigator.clipboard.writeText(feedbackUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Feedback-Link kopieren:', feedbackUrl);
    }
  };

  const allVoted = payload.options.every((opt) => Boolean(votes[opt.destinationId]));

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Banner */}
      <header className="bg-gradient-to-r from-teal-700 to-emerald-700 px-4 py-6 text-white shadow-md">
        <div className="mx-auto max-w-5xl">
          {onExitToHost && (
            <button
              type="button"
              onClick={onExitToHost}
              className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isHostPreview ? 'Vorschau beenden (Zurück zum Planer)' : 'Eigenen Ferienplaner öffnen'}
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-100">
            <span>Ferien-Abstimmung von {payload.hostName}</span>
            <span>·</span>
            <span>
              {payload.year} · {payload.travelers}{' '}
              {payload.travelers === 1 ? 'Person' : 'Personen'}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{payload.title}</h1>
          {payload.note && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-teal-50">{payload.note}</p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6">
        {/* Interactive Comfort Slider & Friend's Personal Budget */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-teal-600" />
                  Dein bevorzugter Reisestil / Budget-Regler
                </span>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                  {getComfortLabel(comfortLevel)} ({comfortLevel}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={comfortLevel}
                onChange={(e) => setComfortLevel(Number(e.target.value))}
                className="budget-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>Sparsam</span>
                <span>Mittelklasse</span>
                <span>Komfort / Luxus</span>
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Wallet className="h-4 w-4 text-teal-600" />
                Dein persönliches Maximalbudget p. P. (optional)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={300}
                  max={20000}
                  step={100}
                  value={maxBudgetChf}
                  onChange={(e) => setMaxBudgetChf(e.target.value)}
                  placeholder="z. B. 2000"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 pr-14 text-sm font-bold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  CHF
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Ziele über deinem Limit werden sofort markiert und an {payload.hostName} übermittelt.
              </p>
            </div>
          </div>
        </div>

        {/* Options to Vote On */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {payload.options.map((opt) => {
            const budget = calculateTripBudget({
              baseCosts: opt.baseCosts,
              days: opt.days,
              travelers: payload.travelers,
              comfortLevel,
              month: opt.month,
              variants: opt.variants,
              variantId: opt.variantId,
              seasonMultipliers: opt.seasonMultipliers,
            });
            const season = getSeasonStatus(opt.month, opt.bestMonths, opt.shoulderMonths);
            const selectedVote = votes[opt.destinationId];
            const overBudget =
              numericMaxBudget !== null && budget.totalPerPerson > numericMaxBudget;

            return (
              <article
                key={opt.destinationId}
                className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-2xs transition ${
                  selectedVote === 'top'
                    ? 'border-emerald-400 ring-2 ring-emerald-200'
                    : selectedVote === 'veto'
                    ? 'border-rose-300 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{opt.flag}</span>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">{opt.name}</h2>
                        <p className="text-xs text-slate-500">
                          {opt.subtitle} · {MONTH_NAMES_DE[opt.month - 1]} {payload.year} ·{' '}
                          {opt.days} Tage
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        season === 'best'
                          ? 'bg-emerald-100 text-emerald-800'
                          : season === 'shoulder'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {season === 'best' ? 'Beste Saison' : season === 'shoulder' ? 'Übergang' : 'Nebensaison'}
                    </span>
                  </div>

                  {/* Dynamic Cost Box */}
                  <div className="mt-4 rounded-2xl bg-slate-50 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-2xl font-extrabold text-teal-700">
                          {formatChf(budget.totalPerPerson)}
                        </span>
                        <span className="ml-1.5 text-xs text-slate-500">p. P.</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Plane className="h-3.5 w-3.5" /> {opt.flightHoursFromCH} ab CH
                      </span>
                    </div>
                    {overBudget && (
                      <div className="mt-1.5 text-xs font-semibold text-rose-600">
                        Liegt {formatChf(budget.totalPerPerson - numericMaxBudget!)} über deinem
                        Maximalbudget
                      </div>
                    )}
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-600">
                      <div className="flex justify-between">
                        <span>Flug:</span>
                        <span className="font-semibold">{formatChf(budget.flight)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Unterkunft:</span>
                        <span className="font-semibold">{formatChf(budget.accommodation)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Transport:</span>
                        <span className="font-semibold">{formatChf(budget.transport)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Essen & Akt.:</span>
                        <span className="font-semibold">
                          {formatChf(budget.food + budget.activities)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{opt.routeSummary}</p>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {opt.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Vote Buttons */}
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setVote(opt.destinationId, 'top')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                      selectedVote === 'top'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" /> Top!
                  </button>
                  <button
                    type="button"
                    onClick={() => setVote(opt.destinationId, 'okay')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                      selectedVote === 'okay'
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    <Meh className="h-4 w-4" /> Okay
                  </button>
                  <button
                    type="button"
                    onClick={() => setVote(opt.destinationId, 'veto')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                      selectedVote === 'veto'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    <Ban className="h-4 w-4" /> Veto
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Submit Form */}
        <form
          onSubmit={handleGenerate}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h3 className="text-base font-bold text-slate-900">
            Dein Feedback an {payload.hostName} abschliessen
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dein Name *
              </label>
              <input
                required
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="z. B. Lukas, Sarah..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Eigener Alternativ-Vorschlag (optional)
              </label>
              <input
                value={suggestedDestination}
                onChange={(e) => setSuggestedDestination(e.target.value)}
                placeholder="z. B. Azoren oder Madeira?"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kommentar / Terminwünsche (optional)
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="z. B. Bin ab Mitte September flexibel, Georgien klingt mega!"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {allVoted
                ? 'Alle Vorschläge bewertet ✓'
                : 'Tipp: Bewerte am besten alle Destinationen mit Top, Okay oder Veto.'}
            </span>
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800"
            >
              Feedback-Link erzeugen
            </button>
          </div>

          {generatedResponse && (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Fertig! Schicke dein Feedback jetzt an {payload.hostName}:
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={urlHashShareRepository.createWhatsAppUrl(whatsAppReplyText)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" /> Per WhatsApp zurücksenden
                </a>
                <button
                  type="button"
                  onClick={handleCopyFeedback}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-900 ring-1 ring-emerald-300 hover:bg-emerald-100"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Feedback-Link kopiert!' : 'Feedback-Link kopieren'}
                </button>
                {isHostPreview && onDirectSubmitPreview && (
                  <button
                    type="button"
                    onClick={() => onDirectSubmitPreview(generatedResponse)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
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
