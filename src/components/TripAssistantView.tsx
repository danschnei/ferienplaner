import React, { useMemo, useRef, useState } from 'react';
import {
  Wand2,
  Search,
  Check,
  X,
  Pencil,
  CalendarPlus,
  Send,
  Calendar,
  RotateCcw,
  Sparkles,
  Users,
  Wallet,
  Clock,
  Compass,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { AppSettings, Destination, PlannedTrip, TravelPace } from '../types';
import {
  AssistantAnswers,
  AssistantInterest,
  BUDGET_PRESETS,
  convertExampleToPlannedTrip,
  DISCOVERY_SCOPE_OPTIONS,
  DiscoveryScope,
  DURATION_OPTIONS,
  DurationChoice,
  generateDynamicFollowUp,
  generateTripExamples,
  INTEREST_OPTIONS,
  PriorityAnswer,
  SEASON_OPTIONS,
  SeasonChoice,
} from '../domain/tripAssistantEngine';
import { downloadTripIcs, resolveTripDateRange } from '../domain/icsExport';
import {
  buildGoogleFlightsUrl,
  formatDateToIso,
  getDestinationFlightMeta,
} from '../domain/flightLinks';
import { buildGoogleHotelsUrl } from './HotelFinderPanel';
import { formatChf, formatRoughChf } from '../domain/budgetEngine';
import { MONTH_NAMES_DE, MONTH_SHORT_DE } from '../data/swissHolidays';

interface TripAssistantViewProps {
  settings: AppSettings;
  destinations: Destination[];
  onSaveTripToPlan: (trip: PlannedTrip, destName: string) => void;
  onCreateInviteFromDraft: (trip: PlannedTrip, dest: Destination) => void;
}

type StepNumber = 1 | 2 | 3 | 4 | 5; // 5 = Ergebnisse

function createInitialAnswers(settings: AppSettings): AssistantAnswers {
  return {
    mode: 'open',
    selectedDestinationIds: [],
    discoveryScope: 'any',
    interests: [],
    freeTextWish: '',
    maxBudgetPerPersonChf: 2500,
    travelers: settings.defaultTravelers,
    year: settings.years[0] ?? 2027,
    seasonChoice: 'flexible',
    exactMonth: 5,
    durationChoice: 'medium',
    pace: 'balanced',
    priority: 'balanced',
    dynamicFollowUpAnswer: undefined,
  };
}

export const TripAssistantView: React.FC<TripAssistantViewProps> = ({
  settings,
  destinations,
  onSaveTripToPlan,
  onCreateInviteFromDraft,
}) => {
  const [answers, setAnswers] = useState<AssistantAnswers>(() => createInitialAnswers(settings));
  const [activeStep, setActiveStep] = useState<StepNumber>(1);
  const [highestStep, setHighestStep] = useState<StepNumber>(1);
  const [destSearch, setDestSearch] = useState('');
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const advanceTo = (next: StepNumber) => {
    setActiveStep(next);
    setHighestStep((prev) => (next > prev ? next : prev));
    scrollToBottom();
  };

  const handleReset = () => {
    setAnswers(createInitialAnswers(settings));
    setActiveStep(1);
    setHighestStep(1);
    setDestSearch('');
    setDownloadedId(null);
  };

  const selectedDestinations = useMemo(
    () =>
      answers.selectedDestinationIds
        .map((id) => destinations.find((d) => d.id === id))
        .filter((d): d is Destination => Boolean(d)),
    [answers.selectedDestinationIds, destinations]
  );

  const filteredDestinations = useMemo(() => {
    const q = destSearch.trim().toLowerCase();
    const list = q
      ? destinations.filter((d) => {
          const hay = `${d.name} ${d.subtitle} ${d.region} ${d.highlights.join(' ')}`.toLowerCase();
          return hay.includes(q);
        })
      : destinations;
    return list.slice(0, q ? 18 : 12);
  }, [destinations, destSearch]);

  const dynamicFollowUp = useMemo(
    () => generateDynamicFollowUp(answers, destinations, settings),
    [answers, destinations, settings]
  );

  const effectiveFollowUpAnswer = useMemo(() => {
    const valid = dynamicFollowUp.options.some((o) => o.id === answers.dynamicFollowUpAnswer);
    return valid ? answers.dynamicFollowUpAnswer! : dynamicFollowUp.defaultOptionId;
  }, [dynamicFollowUp, answers.dynamicFollowUpAnswer]);

  const generatedExamples = useMemo(() => {
    if (highestStep < 5) return [];
    return generateTripExamples(
      { ...answers, dynamicFollowUpAnswer: effectiveFollowUpAnswer },
      destinations,
      settings
    );
  }, [highestStep, answers, effectiveFollowUpAnswer, destinations, settings]);

  const toggleDestination = (destId: string) => {
    setAnswers((prev) => {
      const exists = prev.selectedDestinationIds.includes(destId);
      let nextIds: string[];
      if (exists) {
        nextIds = prev.selectedDestinationIds.filter((id) => id !== destId);
      } else {
        if (prev.selectedDestinationIds.length >= 3) return prev;
        nextIds = [...prev.selectedDestinationIds, destId];
      }
      return {
        ...prev,
        mode: nextIds.length > 0 ? 'specific' : 'open',
        selectedDestinationIds: nextIds,
      };
    });
  };

  const toggleInterest = (id: AssistantInterest) => {
    setAnswers((prev) => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter((x) => x !== id)
        : [...prev.interests, id],
    }));
  };

  const handleSelectOpenScope = (scope: DiscoveryScope) => {
    setAnswers((prev) => ({
      ...prev,
      mode: 'open',
      selectedDestinationIds: [],
      discoveryScope: scope,
      durationChoice: scope === 'city-europe' || scope === 'car-from-ch' ? 'short' : prev.durationChoice,
    }));
  };

  // Summary strings for collapsed user answer pills
  const step1Summary = useMemo(() => {
    if (answers.mode === 'specific' && selectedDestinations.length > 0) {
      return selectedDestinations.map((d) => `${d.flag} ${d.name}`).join(' · ');
    }
    const scopeLabel =
      DISCOVERY_SCOPE_OPTIONS.find((o) => o.id === answers.discoveryScope)?.label ?? 'Offen';
    return `Noch offen · ${scopeLabel}`;
  }, [answers.mode, answers.discoveryScope, selectedDestinations]);

  const step2Summary = useMemo(() => {
    const labels = answers.interests
      .map((id) => INTEREST_OPTIONS.find((o) => o.id === id)?.label)
      .filter((x): x is string => Boolean(x));
    if (answers.freeTextWish.trim()) {
      labels.push(`„${answers.freeTextWish.trim()}“`);
    }
    return labels.length > 0 ? labels.join(' · ') : 'Offen für alle Aktivitäten';
  }, [answers.interests, answers.freeTextWish]);

  const step3Summary = useMemo(() => {
    const budgetText =
      answers.maxBudgetPerPersonChf === null
        ? 'Budget offen'
        : `bis ${formatChf(answers.maxBudgetPerPersonChf)} p. P.`;
    const persText = `${answers.travelers} ${answers.travelers === 1 ? 'Person' : 'Personen'}`;
    return `${budgetText} · ${persText}`;
  }, [answers.maxBudgetPerPersonChf, answers.travelers]);

  const step4Summary = useMemo(() => {
    const seasonText =
      answers.seasonChoice === 'month'
        ? `${MONTH_NAMES_DE[answers.exactMonth - 1]} ${answers.year}`
        : `${SEASON_OPTIONS.find((s) => s.id === answers.seasonChoice)?.label ?? 'Flexibel'} ${answers.year}`;
    const durText =
      DURATION_OPTIONS.find((d) => d.id === answers.durationChoice)?.rangeLabel ?? '1–2 Wochen';
    const followUpOpt = dynamicFollowUp.options.find((o) => o.id === effectiveFollowUpAnswer);
    const paceText =
      answers.pace === 'relaxed'
        ? 'Entspannt'
        : answers.pace === 'compact'
        ? 'Viel erleben'
        : 'Ausgewogen';
    return `${seasonText} · ${durText} · ${paceText}${followUpOpt ? ` · ${followUpOpt.label}` : ''}`;
  }, [answers, dynamicFollowUp, effectiveFollowUpAnswer]);

  const AssistantBubble: React.FC<{
    stepTag: string;
    title: string;
    subtitle?: string;
  }> = ({ stepTag, title, subtitle }) => (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1B4332] text-white shadow-2xs">
        <Wand2 className="h-4 w-4" />
      </div>
      <div className="max-w-2xl rounded-2xl rounded-tl-md border border-[#E6E4DD] bg-white px-4 py-3.5 shadow-2xs">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#1B4332]">
          {stepTag}
        </div>
        <p className="mt-1 text-sm font-semibold leading-snug text-[#18181B] sm:text-[15px]">
          {title}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed text-[#6B6A66]">{subtitle}</p>
        )}
      </div>
    </div>
  );

  const AnsweredPill: React.FC<{
    label: string;
    onEdit: () => void;
  }> = ({ label, onEdit }) => (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onEdit}
        className="group inline-flex max-w-xl items-center gap-2 rounded-2xl rounded-tr-md bg-[#1B4332] px-4 py-2.5 text-left text-xs font-semibold text-white shadow-2xs transition hover:bg-[#143326] sm:text-sm"
        title="Klicken zum Anpassen"
      >
        <span className="leading-snug">{label}</span>
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/90 transition group-hover:bg-white/25">
          <Pencil className="h-3 w-3" />
        </span>
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Calm Editorial Intro Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-white px-5 py-4 shadow-2xs">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1B4332]">
            <Sparkles className="h-3.5 w-3.5" />
            Geführter Reise-Assistent
          </div>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl">
            In 4 kurzen Fragen zu konkreten Reise-Beispielen
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6A66]">
            Mit dynamischer Gegenfrage, Tagesplan, grobem Budget p. P. und Ferientagen für Kanton{' '}
            {settings.canton}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Compact step progress dots */}
          <div className="hidden items-center gap-1.5 sm:flex" aria-label="Fortschritt">
            {([1, 2, 3, 4] as const).map((s) => {
              const done = highestStep > s;
              const current = activeStep === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={s > highestStep}
                  onClick={() => s <= highestStep && setActiveStep(s)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition ${
                    current
                      ? 'bg-[#1B4332] text-white ring-2 ring-[#1B4332]/20'
                      : done
                      ? 'bg-[#E6EFEA] text-[#1B4332] hover:bg-[#D5E6DC]'
                      : 'bg-[#F3F2EE] text-[#A8A29E]'
                  }`}
                  title={`Schritt ${s}`}
                >
                  {done && !current ? <Check className="h-3.5 w-3.5" /> : s}
                </button>
              );
            })}
          </div>

          {highestStep > 1 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#57534E] transition hover:border-[#1B4332] hover:text-[#18181B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Neue Anfrage starten
            </button>
          )}
        </div>
      </div>

      {/* Conversational Thread */}
      <div className="space-y-5">
        {/* ================= SCHRITT 1: REISEZIEL(E) ================= */}
        <AssistantBubble
          stepTag="Schritt 1 von 4 · Reiseziel"
          title="Hast du schon 1–3 konkrete Reiseziele im Kopf, oder soll ich dir passende Vorschläge heraussuchen?"
          subtitle="Wähle direkt aus deinen 56 kuratierten Zielen oder lass dich offen inspirieren."
        />

        {activeStep === 1 ? (
          <div className="ml-0 space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs sm:ml-11 sm:p-5">
            {/* Open Discovery Path */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({
                      ...prev,
                      mode: 'open',
                      selectedDestinationIds: [],
                    }));
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                    answers.mode === 'open'
                      ? 'bg-[#1B4332] text-white'
                      : 'border border-[#E6E4DD] bg-[#FAF9F6] text-[#18181B] hover:border-[#1B4332]'
                  }`}
                >
                  <Compass className="h-4 w-4" />
                  Noch offen — schlag mir passende Ziele vor
                </button>
                {answers.mode === 'open' && (
                  <span className="text-[11px] font-medium text-[#6B6A66]">
                    Optional eingrenzen:
                  </span>
                )}
              </div>

              {answers.mode === 'open' && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DISCOVERY_SCOPE_OPTIONS.map((opt) => {
                    const active = answers.discoveryScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOpenScope(opt.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#1B4332] bg-[#F3F7F4] ring-1 ring-[#1B4332]/20'
                            : 'border-[#E6E4DD] bg-[#FAF9F6] hover:border-[#C5C2B8]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-[#18181B]">
                          <span>{opt.label}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#1B4332]" />}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#6B6A66]">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#8A867E]">
              <div className="h-px flex-1 bg-[#ECEAE3]" />
              <span>oder 1–3 konkrete Ziele wählen</span>
              <div className="h-px flex-1 bg-[#ECEAE3]" />
            </div>

            {/* Searchable Destination Quick Picker */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A867E]" />
                <input
                  type="text"
                  value={destSearch}
                  onChange={(e) => setDestSearch(e.target.value)}
                  placeholder="Ziel suchen (z. B. Lissabon, Island, Japan, Balkan, Südtirol...)"
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-xs font-medium text-[#18181B] placeholder:text-[#8A867E] focus:border-[#1B4332] focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>

              {selectedDestinations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[#57534E]">Ausgewählt:</span>
                  {selectedDestinations.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDestination(d.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#143326]"
                    >
                      <span>
                        {d.flag} {d.name}
                      </span>
                      <X className="h-3 w-3 opacity-80" />
                    </button>
                  ))}
                  {selectedDestinations.length < 3 && (
                    <span className="text-[11px] text-[#8A867E]">
                      (noch bis zu {3 - selectedDestinations.length} wählbar)
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {filteredDestinations.map((dest) => {
                  const isPicked = answers.selectedDestinationIds.includes(dest.id);
                  const disabled = !isPicked && answers.selectedDestinationIds.length >= 3;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleDestination(dest.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                        isPicked
                          ? 'border-[#1B4332] bg-[#F3F7F4] text-[#18181B]'
                          : disabled
                          ? 'cursor-not-allowed border-[#F0EFEA] bg-[#FAF9F6] opacity-50'
                          : 'border-[#E6E4DD] bg-white hover:border-[#1B4332]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#18181B]">
                          {dest.flag} {dest.name}
                        </div>
                        <div className="truncate text-[10px] text-[#6B6A66]">
                          {dest.tripType === 'city'
                            ? 'Städtetrip'
                            : dest.reachableByCarFromCH
                            ? 'Auto ab CH'
                            : dest.region}
                          {' · '}
                          {dest.defaultDays} T.
                        </div>
                      </div>
                      {isPicked && <Check className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />}
                    </button>
                  );
                })}
              </div>
              {filteredDestinations.length === 0 && (
                <p className="text-xs text-[#8A867E]">
                  Kein Ziel für „{destSearch}“ gefunden – probier einen anderen Begriff oder bleib
                  bei „Noch offen“.
                </p>
              )}
            </div>

            <div className="flex justify-end border-t border-[#F0EFEA] pt-3">
              <button
                type="button"
                onClick={() => advanceTo(2)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326] sm:text-sm"
              >
                {answers.mode === 'specific' && selectedDestinations.length > 0
                  ? `Weiter mit ${selectedDestinations.length} ${
                      selectedDestinations.length === 1 ? 'Ziel' : 'Zielen'
                    }`
                  : 'Weiter mit offener Auswahl'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <AnsweredPill label={step1Summary} onEdit={() => setActiveStep(1)} />
        )}

        {/* ================= SCHRITT 2: AKTIVITÄTEN & INTERESSEN ================= */}
        {highestStep >= 2 && (
          <>
            <AssistantBubble
              stepTag="Schritt 2 von 4 · Interessen & Erlebnisse"
              title="Was möchtest du auf dieser Reise am liebsten machen und erleben?"
              subtitle="Wähle beliebig viele Schwerpunkte – und ergänze optional ein konkretes Stichwort."
            />

            {activeStep === 2 ? (
              <div className="ml-0 space-y-4 rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs sm:ml-11 sm:p-5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {INTEREST_OPTIONS.map((opt) => {
                    const active = answers.interests.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleInterest(opt.id)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          active
                            ? 'border-[#1B4332] bg-[#1B4332] text-white'
                            : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#18181B] hover:border-[#1B4332]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-bold">
                          <span>{opt.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </div>
                        <div
                          className={`mt-0.5 text-[10px] ${
                            active ? 'text-white/80' : 'text-[#6B6A66]'
                          }`}
                        >
                          {opt.shortHint}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#57534E]">
                    Konkreter Wunsch oder Stichwort (optional)
                  </label>
                  <input
                    type="text"
                    value={answers.freeTextWish}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, freeTextWish: e.target.value }))
                    }
                    placeholder="z. B. Vulkane, Wein, Surf, Polarlichter, Gletscher, Streetfood..."
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#18181B] placeholder:text-[#8A867E] focus:border-[#1B4332] focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="flex justify-end border-t border-[#F0EFEA] pt-3">
                  <button
                    type="button"
                    onClick={() => advanceTo(3)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326] sm:text-sm"
                  >
                    Weiter zu Budget & Personen
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <AnsweredPill label={step2Summary} onEdit={() => setActiveStep(2)} />
            )}
          </>
        )}

        {/* ================= SCHRITT 3: BUDGET & PERSONEN ================= */}
        {highestStep >= 3 && (
          <>
            <AssistantBubble
              stepTag="Schritt 3 von 4 · Grobes Budget & Gruppe"
              title="Mit welchem groben Budget pro Person rechnest du — und wie viele Personen reisen mit?"
              subtitle="Ein grober Richtwert genügt – wir rechnen immer mit ruhigen Spannen inkl. Anreise, Unterkunft und Vor Ort."
            />

            {activeStep === 3 ? (
              <div className="ml-0 space-y-5 rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs sm:ml-11 sm:p-5">
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                    <Wallet className="h-3.5 w-3.5 text-[#1B4332]" />
                    Grobes Budget pro Person
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_PRESETS.map((preset) => {
                      const active = answers.maxBudgetPerPersonChf === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              maxBudgetPerPersonChf: preset.value,
                            }))
                          }
                          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                            active
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#18181B] hover:border-[#1B4332]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#57534E]">
                      <Users className="h-3.5 w-3.5 text-[#1B4332]" />
                      Anzahl Personen
                    </span>
                    <span className="font-bold text-[#18181B]">
                      {answers.travelers} {answers.travelers === 1 ? 'Person' : 'Personen'}
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, travelers: n }))}
                        className={`rounded-xl py-2 text-xs font-bold transition ${
                          answers.travelers === n
                            ? 'bg-[#18181B] text-white'
                            : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E6E4DD]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#F0EFEA] pt-3">
                  <button
                    type="button"
                    onClick={() => advanceTo(4)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326] sm:text-sm"
                  >
                    Weiter zur Gegenfrage
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <AnsweredPill label={step3Summary} onEdit={() => setActiveStep(3)} />
            )}
          </>
        )}

        {/* ================= SCHRITT 4: DYNAMISCHE GEGENFRAGE, ZEITRAUM & STIL ================= */}
        {highestStep >= 4 && (
          <>
            <AssistantBubble
              stepTag="Schritt 4 von 4 · Kurze Gegenfrage & Feinschliff"
              title={dynamicFollowUp.prompt}
              subtitle={dynamicFollowUp.contextNote}
            />

            {activeStep === 4 ? (
              <div className="ml-0 space-y-5 rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs sm:ml-11 sm:p-5">
                {/* 1. Dynamic Follow-up Options */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {dynamicFollowUp.options.map((opt) => {
                    const active = effectiveFollowUpAnswer === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, dynamicFollowUpAnswer: opt.id }))
                        }
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#1B4332] bg-[#F3F7F4] ring-1 ring-[#1B4332]/20'
                            : 'border-[#E6E4DD] bg-[#FAF9F6] hover:border-[#C5C2B8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#18181B]">
                          <span>{opt.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#6B6A66]">
                          {opt.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* 2. Timeframe (Year + Season / Exact Month) */}
                <div className="space-y-2.5 border-t border-[#F0EFEA] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                      <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
                      Wann möchtest du ungefähr reisen?
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {settings.years.slice(0, 6).map((y) => (
                        <button
                          key={y}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, year: y }))}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            answers.year === y
                              ? 'bg-[#18181B] text-white'
                              : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E6E4DD]'
                          }`}
                        >
                          {y}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {SEASON_OPTIONS.map((s) => {
                      const active = answers.seasonChoice === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              seasonChoice: s.id as SeasonChoice,
                            }))
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#57534E] hover:border-[#1B4332]'
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>

                  {answers.seasonChoice === 'month' && (
                    <div className="grid grid-cols-6 gap-1.5 pt-1 sm:grid-cols-12">
                      {MONTH_SHORT_DE.map((label, idx) => {
                        const m = idx + 1;
                        const active = answers.exactMonth === m;
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, exactMonth: m }))}
                            className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                              active
                                ? 'bg-[#1B4332] text-white'
                                : 'bg-[#F3F2EE] text-[#57534E] hover:bg-[#E6E4DD]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Duration */}
                <div className="space-y-2 border-t border-[#F0EFEA] pt-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                    <Clock className="h-3.5 w-3.5 text-[#1B4332]" />
                    Grobe Reisedauer
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {DURATION_OPTIONS.map((d) => {
                      const active = answers.durationChoice === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              durationChoice: d.id as DurationChoice,
                            }))
                          }
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            active
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#18181B] hover:border-[#1B4332]'
                          }`}
                        >
                          <div className="text-xs font-bold">{d.label}</div>
                          <div
                            className={`text-[10px] ${
                              active ? 'text-white/80' : 'text-[#6B6A66]'
                            }`}
                          >
                            {d.rangeLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Pace & Priority (always asked) */}
                <div className="grid grid-cols-1 gap-4 border-t border-[#F0EFEA] pt-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-2 text-xs font-semibold text-[#57534E]">Reisetempo</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['relaxed', 'Entspannt'],
                          ['balanced', 'Ausgewogen'],
                          ['compact', 'Viel erleben'],
                        ] as [TravelPace, string][]
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, pace: val }))}
                          className={`rounded-xl border py-2 text-[11px] font-bold transition ${
                            answers.pace === val
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#57534E] hover:border-[#1B4332]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-semibold text-[#57534E]">
                      Was ist dir wichtiger?
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['accommodation', 'Unterkunft'],
                          ['balanced', 'Beides'],
                          ['food-experiences', 'Essen & Erlebnisse'],
                        ] as [PriorityAnswer, string][]
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, priority: val }))}
                          className={`rounded-xl border px-1.5 py-2 text-[11px] font-bold transition ${
                            answers.priority === val
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#57534E] hover:border-[#1B4332]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#F0EFEA] pt-3">
                  <button
                    type="button"
                    onClick={() => advanceTo(5)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#143326] sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    Reise-Beispiele zusammenstellen
                  </button>
                </div>
              </div>
            ) : (
              <AnsweredPill label={step4Summary} onEdit={() => setActiveStep(4)} />
            )}
          </>
        )}

        {/* ================= ERGEBNIS: 2–3 KONKRETE REISE-BEISPIELE ================= */}
        {highestStep >= 5 && (
          <div className="space-y-4 pt-1">
            <AssistantBubble
              stepTag={`Deine Vorschläge · ${generatedExamples.length} konkrete Reise-Beispiele`}
              title={`Hier sind ${generatedExamples.length} massgeschneiderte Beispiele passend zu deinen Antworten.`}
              subtitle="Klicke oben jederzeit auf eine deiner Antworten, um Budget, Zeitraum oder Ziel anzupassen — oder übernimm ein Beispiel direkt in deinen Ferienplan."
            />

            <div className="space-y-5">
              {generatedExamples.map((example) => {
                const monthName = MONTH_NAMES_DE[example.month - 1] ?? `${example.month}`;
                const seasonColor =
                  example.seasonStatus === 'best'
                    ? 'bg-[#E6EFEA] text-[#1B4332]'
                    : example.seasonStatus === 'shoulder'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-rose-50 text-rose-700';
                const seasonText =
                  example.seasonStatus === 'best'
                    ? 'Beste Reisezeit'
                    : example.seasonStatus === 'shoulder'
                    ? 'Übergangssaison'
                    : 'Nebensaison';

                return (
                  <article
                    key={example.id}
                    className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs transition hover:border-[#D5D2C8]"
                  >
                    {/* Top Card Header */}
                    <div className="border-b border-[#F0EFEA] bg-[#FAF9F6] px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-md bg-[#1B4332] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              {example.badge}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${seasonColor}`}
                            >
                              ● {seasonText}
                            </span>
                            {example.vacationEstimate.savedByHolidays > 0 && (
                              <span className="inline-flex items-center rounded-md bg-[#E6EFEA] px-2 py-0.5 text-[10px] font-bold text-[#1B4332]">
                                −{example.vacationEstimate.savedByHolidays} Ferientag
                                {example.vacationEstimate.savedByHolidays > 1 ? 'e' : ''} dank{' '}
                                {example.vacationEstimate.holidayNames[0] ?? 'Feiertag'}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-2 text-base font-extrabold tracking-tight text-[#18181B] sm:text-lg">
                            {example.destination.flag} {example.title}
                          </h3>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6A66]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                              {example.destination.region} · {example.destination.flightHoursFromCH}
                            </span>
                            <span>
                              · {monthName} {example.year}
                            </span>
                            <span>
                              · ~<strong>{example.vacationEstimate.vacationDays}</strong>{' '}
                              Ferientage ({settings.canton})
                            </span>
                          </div>
                        </div>

                        {/* Right Quick Total */}
                        <div className="shrink-0 rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-right">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A867E]">
                            Grobe Übersicht p. P.
                          </div>
                          <div className="mt-0.5 tabular-nums text-lg font-extrabold text-[#1B4332]">
                            {example.roughTotalLabel}
                          </div>
                          <div className="text-[10px] text-[#8A867E]">
                            {example.travelers}{' '}
                            {example.travelers === 1 ? 'Person' : 'Personen'} · Gruppe{' '}
                            {formatRoughChf(example.budget.totalGroup)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Body: Rationale + Phasenplan + Rough 3-part Breakdown */}
                    <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
                      {/* Left 7 cols: Rationale & Phasen-/Tagesplan */}
                      <div className="space-y-4 lg:col-span-7">
                        <div>
                          <p className="text-xs leading-relaxed text-[#44403C] sm:text-[13px]">
                            {example.rationale}
                          </p>
                          {example.highlightsMatched.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {example.highlightsMatched.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 text-[10px] font-semibold text-[#57534E]"
                                >
                                  ✓ {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#6B6A66]">
                            Beispielhafter Phasen- & Tagesplan
                          </div>
                          <ol className="space-y-2.5">
                            {example.phases.map((phase, idx) => (
                              <li
                                key={`${example.id}-phase-${idx}`}
                                className="flex items-start gap-3 rounded-xl border border-[#F0EFEA] bg-[#FAF9F6]/70 px-3 py-2.5"
                              >
                                <span className="mt-0.5 shrink-0 rounded-lg bg-[#ECEAE3] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#18181B]">
                                  {phase.dayRange}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#18181B]">
                                    {phase.title}
                                  </div>
                                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#6B6A66]">
                                    {phase.details}
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      {/* Right 5 cols: 3-Part Rough Cost Overview + 3 Actions */}
                      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#ECEAE3] bg-[#FAF9F6] p-4 lg:col-span-5">
                        <div className="space-y-3">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B6A66]">
                            Grobe Kostenaufteilung p. P.
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between text-[#57534E]">
                              <span>{example.roughBreakdown.arrivalLabel}</span>
                              <span className="tabular-nums font-semibold text-[#18181B]">
                                {example.roughBreakdown.arrivalFormatted}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[#57534E]">
                              <span>Unterkunft ({Math.max(1, example.days - 1)} Nächte)</span>
                              <span className="tabular-nums font-semibold text-[#18181B]">
                                {example.roughBreakdown.accommodationFormatted}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[#57534E]">
                              <span>Vor Ort (Essen, Transport & Aktivitäten)</span>
                              <span className="tabular-nums font-semibold text-[#18181B]">
                                {example.roughBreakdown.onSiteFormatted}
                              </span>
                            </div>
                          </div>

                          <div className="border-t border-[#E6E4DD] pt-2.5 text-[11px] leading-relaxed text-[#6B6A66]">
                            <strong className="text-[#18181B]">Buchungstipp:</strong>{' '}
                            {example.destination.bookingAdvice}
                          </div>
                        </div>

                        {/* 3 Clear Action Buttons */}
                        <div className="space-y-2 border-t border-[#E6E4DD] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              const draft = convertExampleToPlannedTrip(example);
                              onSaveTripToPlan(draft, example.destination.name);
                            }}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#143326]"
                          >
                            <CalendarPlus className="h-4 w-4" />
                            In Mein Ferienplan übernehmen
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const draft = convertExampleToPlannedTrip(example);
                              onCreateInviteFromDraft(draft, example.destination);
                            }}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8D5CC] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Als Einladungs-Link teilen
                          </button>

                          {/* Quick live links: Google Flights & Google Hotels */}
                          {(() => {
                            const range = resolveTripDateRange({
                              year: example.year,
                              month: example.month,
                              days: example.days,
                            });
                            const outbound = formatDateToIso(range.start);
                            const retDate = new Date(range.endExclusive);
                            retDate.setDate(retDate.getDate() - 1);
                            const retIso = formatDateToIso(retDate);
                            const meta = getDestinationFlightMeta(example.destination.id);
                            const flightsUrl = buildGoogleFlightsUrl({
                              departureAirport: 'ZRH',
                              destinationIata: meta?.iata,
                              destinationName: example.destination.name,
                              outboundDate: outbound,
                              returnDate: retIso,
                              travelers: example.travelers,
                              nonstopOnly: Boolean(meta?.directFromZrh),
                            });
                            const hotelsUrl = buildGoogleHotelsUrl({
                              destinationName: example.destination.name,
                              checkin: outbound,
                              checkout: retIso,
                              travelers: example.travelers,
                            });
                            return (
                              <div className="grid grid-cols-2 gap-1.5">
                                <a
                                  href={flightsUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:text-[#1B4332]"
                                >
                                  Google Flights ↗
                                </a>
                                <a
                                  href={hotelsUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#18181B] transition hover:border-[#1B4332] hover:text-[#1B4332]"
                                >
                                  Google Hotels ↗
                                </a>
                              </div>
                            );
                          })()}

                          <button
                            type="button"
                            onClick={() => {
                              downloadTripIcs({
                                tripId: example.id,
                                destinationName: example.destination.name,
                                destinationFlag: example.destination.flag,
                                region: example.destination.region,
                                year: example.year,
                                month: example.month,
                                days: example.days,
                                travelers: example.travelers,
                                hostName: settings.hostName,
                                routeSummary: example.phases
                                  .map((p) => `${p.dayRange}: ${p.title}`)
                                  .join(' | '),
                                activities: example.selectedActivities.map((a) => ({
                                  title: a.title,
                                  recommendedDays: a.recommendedDays,
                                })),
                                estimatedPerPersonChf: example.budget.totalPerPerson,
                              });
                              setDownloadedId(example.id);
                              setTimeout(() => setDownloadedId(null), 2600);
                            }}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#57534E] transition hover:border-[#1B4332] hover:bg-white hover:text-[#18181B]"
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {downloadedId === example.id
                              ? 'Kalenderdatei (.ics) gespeichert ✓'
                              : '.ics Kalenderdatei'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-white px-4 py-3.5">
              <p className="text-xs text-[#6B6A66]">
                Möchtest du andere Ziele, ein anderes Budget oder einen anderen Zeitraum testen?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStep(4)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1B4332]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Antworten verfeinern
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272A]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Neue Anfrage starten
                </button>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
