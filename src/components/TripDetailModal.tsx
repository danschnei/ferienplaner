import React, { useState } from 'react';
import {
  X,
  Calendar,
  Plane,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  MapPin,
  Sparkles,
  Clock,
  Users,
} from 'lucide-react';
import { Destination, PlannedTrip, SwissCantonCode } from '../types';
import { calculateTripBudget, formatChf, getComfortLabel, getSeasonStatus } from '../domain/budgetEngine';
import { estimateOptimalVacationDays, MONTH_NAMES_DE, MONTH_SHORT_DE } from '../data/swissHolidays';

interface TripDetailModalProps {
  destination: Destination;
  trip?: PlannedTrip;
  canton: SwissCantonCode;
  defaultTravelers: number;
  defaultComfortLevel: number;
  onClose: () => void;
  onUpdateTrip?: (updated: PlannedTrip) => void;
  onUpdateDestination?: (updated: Destination) => void;
  onScheduleDestination?: (destId: string, year: number, month: number) => void;
  availableYears: number[];
}

export const TripDetailModal: React.FC<TripDetailModalProps> = ({
  destination,
  trip,
  canton,
  defaultTravelers,
  defaultComfortLevel,
  onClose,
  onUpdateTrip,
  onUpdateDestination,
  onScheduleDestination,
  availableYears,
}) => {
  const [newTask, setNewTask] = useState('');
  const [scheduleYear, setScheduleYear] = useState(availableYears[0] ?? 2027);
  const [scheduleMonth, setScheduleMonth] = useState(destination.bestMonths[0] ?? 5);

  const activeMonth = trip ? trip.month : destination.bestMonths[0] ?? 5;
  const activeDays = trip ? trip.days : destination.defaultDays;
  const activeTravelers = trip ? trip.travelers : defaultTravelers;
  const activeComfort = trip ? trip.comfortLevel : defaultComfortLevel;
  const activeVariantId = trip ? trip.variantId : destination.variants?.[0]?.id;

  const budget = calculateTripBudget({
    baseCosts: destination.baseCosts,
    days: activeDays,
    travelers: activeTravelers,
    comfortLevel: activeComfort,
    month: activeMonth,
    variants: destination.variants,
    variantId: activeVariantId,
    seasonMultipliers: destination.seasonMultipliers,
  });

  const season = getSeasonStatus(activeMonth, destination.bestMonths, destination.shoulderMonths);
  const vacEstimate = trip
    ? estimateOptimalVacationDays(trip.year, trip.month, trip.days, canton)
    : null;

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim() || !trip || !onUpdateTrip) return;
    onUpdateTrip({
      ...trip,
      checklist: [
        ...trip.checklist,
        { id: `chk-${Date.now()}`, text: newTask.trim(), done: false },
      ],
    });
    setNewTask('');
  };

  const toggleChecklistItem = (itemId: string) => {
    if (!trip || !onUpdateTrip) return;
    onUpdateTrip({
      ...trip,
      checklist: trip.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    });
  };

  const deleteChecklistItem = (itemId: string) => {
    if (!trip || !onUpdateTrip) return;
    onUpdateTrip({
      ...trip,
      checklist: trip.checklist.filter((item) => item.id !== itemId),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E6E4DD] bg-[#FAF9F6] px-6 py-5 text-[#18181B]">
          <div className="flex items-center gap-3.5">
            <span className="text-4xl">{destination.flag}</span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">{destination.name}</h2>
                {trip && (
                  <span className="rounded-md bg-[#EDF3F0] px-2.5 py-0.5 text-xs font-semibold text-[#1B4332]">
                    {MONTH_NAMES_DE[trip.month - 1]} {trip.year}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#6B6A66]">
                {destination.subtitle} · {destination.region} · Anreise ab CH: {destination.flightHoursFromCH}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#6B6A66] transition hover:bg-[#ECEAE3] hover:text-[#18181B]"
            aria-label="Schliessen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Trip Settings (if editing a planned trip) */}
          {trip && onUpdateTrip && (
            <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-teal-950">
                <Calendar className="h-4 w-4 text-teal-700" />
                Reise-Parameter anpassen
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Jahr</label>
                  <select
                    value={trip.year}
                    onChange={(e) => onUpdateTrip({ ...trip, year: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold"
                  >
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Monat</label>
                  <select
                    value={trip.month}
                    onChange={(e) => onUpdateTrip({ ...trip, month: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold"
                  >
                    {MONTH_NAMES_DE.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Reisedauer (Tage)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={45}
                    value={trip.days}
                    onChange={(e) =>
                      onUpdateTrip({ ...trip, days: Math.max(2, Number(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Personen (1–8)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={trip.travelers}
                    onChange={(e) =>
                      onUpdateTrip({
                        ...trip,
                        travelers: Math.max(1, Math.min(8, Number(e.target.value))),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                    <span>Komfort-Regler</span>
                    <span className="font-semibold text-teal-800">
                      {getComfortLabel(trip.comfortLevel)} ({trip.comfortLevel}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={trip.comfortLevel}
                    onChange={(e) =>
                      onUpdateTrip({ ...trip, comfortLevel: Number(e.target.value) })
                    }
                    className="budget-slider w-full"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Ferientage (manuell überschreiben für Brückentage)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={35}
                      placeholder={`Auto: ${vacEstimate?.vacationDays ?? 0} T.`}
                      value={trip.manualVacationDays ?? ''}
                      onChange={(e) =>
                        onUpdateTrip({
                          ...trip,
                          manualVacationDays:
                            e.target.value === '' ? null : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold"
                    />
                    {vacEstimate && vacEstimate.savedByHolidays > 0 && (
                      <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        −{vacEstimate.savedByHolidays} T. dank Feiertag
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {destination.variants && destination.variants.length > 0 && (
                <div className="mt-4">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Reise-Variante
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {destination.variants.map((v) => {
                      const active = (trip.variantId ?? destination.variants![0].id) === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => onUpdateTrip({ ...trip, variantId: v.id })}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            active
                              ? 'border-teal-600 bg-white ring-2 ring-teal-500/20'
                              : 'border-slate-200 bg-white/70 hover:bg-white'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">{v.label}</div>
                          <div className="text-[11px] text-slate-500">{v.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Budget Breakdown Card */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Geschätzte Kosten ({activeDays} Tage · {activeTravelers}{' '}
                  {activeTravelers === 1 ? 'Person' : 'Personen'} · {getComfortLabel(activeComfort)})
                </h3>
                <p className="text-xs text-slate-500">
                  Saison im {MONTH_NAMES_DE[activeMonth - 1]}:{' '}
                  <span
                    className={
                      season === 'best'
                        ? 'font-semibold text-emerald-700'
                        : season === 'shoulder'
                        ? 'font-semibold text-amber-700'
                        : 'font-semibold text-rose-700'
                    }
                  >
                    {season === 'best'
                      ? 'Beste Reisezeit'
                      : season === 'shoulder'
                      ? 'Übergangszeit'
                      : 'Nebensaison / ungünstig'}
                  </span>
                  {budget.seasonFactor !== 1 && (
                    <span> ({budget.seasonFactor > 1 ? '+' : ''}{Math.round((budget.seasonFactor - 1) * 100)}% Saison-Faktor)</span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-teal-700">
                  {formatChf(budget.totalPerPerson)}
                </div>
                <div className="text-xs text-slate-500">
                  p. P. · Gruppe total: {formatChf(budget.totalGroup)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { label: 'Flug / Anreise', val: budget.flight, color: 'bg-sky-500' },
                { label: 'Unterkunft', val: budget.accommodation, color: 'bg-teal-500' },
                { label: 'Transport / Auto', val: budget.transport, color: 'bg-amber-500' },
                { label: 'Verpflegung', val: budget.food, color: 'bg-emerald-500' },
                { label: 'Aktivitäten', val: budget.activities, color: 'bg-indigo-500' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-white p-2.5 shadow-2xs ring-1 ring-slate-200/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className={`h-2 w-2 rounded-full ${item.color}`} />
                    {item.label}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">{formatChf(item.val)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Route, Highlights & Booking Advice */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <MapPin className="h-4 w-4 text-teal-600" />
                Grobe Route & Highlights
              </h3>
              <p className="mb-3 text-sm leading-relaxed text-slate-600">{destination.routeSummary}</p>
              <div className="flex flex-wrap gap-1.5">
                {destination.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-teal-600" />
                  Beste Reisezeit & Empfehlung
                </h3>
                <div className="flex flex-wrap gap-1">
                  {MONTH_SHORT_DE.map((m, idx) => {
                    const monthNum = idx + 1;
                    const isBest = destination.bestMonths.includes(monthNum);
                    const isShoulder = destination.shoulderMonths.includes(monthNum);
                    return (
                      <span
                        key={m}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          isBest
                            ? 'bg-emerald-100 text-emerald-800'
                            : isShoulder
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {m}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200/70">
                <strong className="flex items-center gap-1 font-semibold">
                  <Sparkles className="h-3.5 w-3.5" /> Buchungs-Tipp:
                </strong>
                {destination.bookingAdvice}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-900">
              Persönliche Notizen
            </label>
            <textarea
              rows={3}
              value={trip ? trip.notes : destination.notes}
              onChange={(e) => {
                if (trip && onUpdateTrip) {
                  onUpdateTrip({ ...trip, notes: e.target.value });
                } else if (onUpdateDestination) {
                  onUpdateDestination({ ...destination, notes: e.target.value });
                }
              }}
              placeholder="Ideen, Unterkünfte, Tipps von Freunden..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Interactive Checklist (for planned trips) */}
          {trip && onUpdateTrip && (
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckSquare className="h-4 w-4 text-teal-600" />
                  Pack- & To-do-Checkliste
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {trip.checklist.filter((c) => c.done).length} / {trip.checklist.length} erledigt
                </span>
              </div>

              <div className="space-y-1.5">
                {trip.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left text-sm"
                    >
                      {item.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className={item.done ? 'text-slate-400 line-through' : 'text-slate-800'}>
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteChecklistItem(item.id)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label="Eintrag löschen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddChecklist} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Neuer Checklisten-Punkt (z. B. Flüge buchen, eSIM...)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" /> Hinzufügen
                </button>
              </form>
            </div>
          )}

          {/* Quick Schedule Action (when viewing from Bucketlist) */}
          {!trip && onScheduleDestination && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-teal-900">
                <Plane className="h-4 w-4 text-teal-700" />
                Direkt in deinen Mehrjahres-Plan aufnehmen:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={scheduleYear}
                  onChange={(e) => setScheduleYear(Number(e.target.value))}
                  className="rounded-xl border border-teal-300 bg-white px-3 py-1.5 text-sm font-semibold"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <select
                  value={scheduleMonth}
                  onChange={(e) => setScheduleMonth(Number(e.target.value))}
                  className="rounded-xl border border-teal-300 bg-white px-3 py-1.5 text-sm font-semibold"
                >
                  {MONTH_NAMES_DE.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    onScheduleDestination(destination.id, scheduleYear, scheduleMonth);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Users className="h-4 w-4" /> Einplanen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
