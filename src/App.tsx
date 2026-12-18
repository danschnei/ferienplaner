import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  CalendarRange,
  Sparkles,
  Scale,
  Download,
  Upload,
  CheckCircle2,
  Lock,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import {
  AppSettings,
  Destination,
  FriendShortlistPayload,
  FriendVoteResponse,
  PlannedTrip,
  PlannerState,
  SavedShortlist,
  SingleTripInvitePayload,
  TripRsvpResponse,
} from './types';
import { DEFAULT_DESTINATIONS } from './data/destinations';
import { DEFAULT_STATE, DEFAULT_TRIPS } from './data/defaultPlan';
import { urlHashShareRepository } from './domain/shareRepository';
import { GuidedTripBuilder } from './components/GuidedTripBuilder';
import { YearPlanView } from './components/YearPlanView';
import { HolidayOptimizer } from './components/HolidayOptimizer';
import { FriendShortlist } from './components/FriendShortlist';
import { FriendVoteView } from './components/FriendVoteView';
import { TripInviteView } from './components/TripInviteView';
import { TripInviteModal } from './components/TripInviteModal';
import { TripDetailModal } from './components/TripDetailModal';
import { SWISS_CANTONS } from './data/swissHolidays';

const STORAGE_KEY = 'ferienplaner_ch_state_v2';
const ADMIN_UNLOCK_KEY = 'ferienplaner_admin_unlocked';

type TabId = 'builder' | 'plan' | 'holidays' | 'compare';

function isLocalEnvironment(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '';
}

function detectInitialAdminMode(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'public') return false;
  if (params.get('admin') === '1') {
    localStorage.setItem(ADMIN_UNLOCK_KEY, '1');
    return true;
  }
  if (isLocalEnvironment()) return true;
  return localStorage.getItem(ADMIN_UNLOCK_KEY) === '1';
}

function mergeDestinationsWithCatalog(saved: Destination[]): Destination[] {
  const savedMap = new Map(saved.map((d) => [d.id, d]));
  const merged = DEFAULT_DESTINATIONS.map((fresh) => {
    const existing = savedMap.get(fresh.id);
    if (!existing) return fresh;
    return {
      ...fresh,
      status: existing.status,
      notes: existing.notes || fresh.notes,
    };
  });
  // Keep user's custom destinations
  const customOnly = saved.filter((d) => d.custom);
  return [...customOnly, ...merged];
}

function loadInitialState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as PlannerState;
    if (parsed && parsed.version === 2 && parsed.settings && Array.isArray(parsed.destinations)) {
      return {
        ...parsed,
        destinations: mergeDestinationsWithCatalog(parsed.destinations),
      };
    }
    return DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

export function App() {
  const [state, setState] = useState<PlannerState>(loadInitialState);
  const [isAdminMode, setIsAdminMode] = useState<boolean>(detectInitialAdminMode);
  const [activeTab, setActiveTab] = useState<TabId>('builder');
  const [builderSeed, setBuilderSeed] = useState<{ year?: number; month?: number; key: number }>({
    key: 0,
  });

  const [activeShortlistId, setActiveShortlistId] = useState<string>(
    () => loadInitialState().shortlists[0]?.id ?? ''
  );

  // Modals
  const [detailTripId, setDetailTripId] = useState<string | null>(null);
  const [inviteTripId, setInviteTripId] = useState<string | null>(null);
  const [draftInviteTrip, setDraftInviteTrip] = useState<{
    trip: PlannedTrip;
    dest: Destination;
  } | null>(null);

  // Incoming public views (#share= or #invite=) & host previews
  const [incomingShare, setIncomingShare] = useState<FriendShortlistPayload | null>(null);
  const [previewShortlist, setPreviewShortlist] = useState<FriendShortlistPayload | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<SingleTripInvitePayload | null>(null);
  const [previewInvite, setPreviewInvite] = useState<SingleTripInvitePayload | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Persist private state locally (never uploaded anywhere!)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Listen to URL hash (#invite=, #rsvp=, #share=, #feedback=)
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#invite=')) {
        const parsed = urlHashShareRepository.parseSingleTripInviteFromLocation(hash);
        if (parsed) setIncomingInvite(parsed);
      } else if (hash.startsWith('#rsvp=')) {
        const resp = urlHashShareRepository.parseRsvpInput(hash);
        if (resp) {
          importRsvpResponse(resp);
          setIsAdminMode(true);
          setActiveTab('plan');
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (hash.startsWith('#share=')) {
        const parsed = urlHashShareRepository.parseShareFromLocation(hash);
        if (parsed) setIncomingShare(parsed);
      } else if (hash.startsWith('#feedback=')) {
        const resp = urlHashShareRepository.parseFeedbackInput(hash);
        if (resp) {
          importShortlistFeedback(resp);
          setIsAdminMode(true);
          setActiveTab('compare');
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cantonLabel = useMemo(
    () =>
      SWISS_CANTONS.find((c) => c.code === state.settings.canton)?.name ?? state.settings.canton,
    [state.settings.canton]
  );

  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const saveNewTrip = (trip: PlannedTrip, destName: string) => {
    setState((prev) => ({
      ...prev,
      trips: [...prev.trips, trip],
      destinations: prev.destinations.map((d) =>
        d.id === trip.destinationId && d.status === 'idea' ? { ...d, status: 'planned' } : d
      ),
    }));
    setActiveTab('plan');
    showToast(`${destName} privat im Ferienplan ${trip.year} gespeichert.`);
  };

  const updateTrip = (updated: PlannedTrip) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const deleteTrip = (tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
    }));
    showToast('Reise entfernt.');
  };

  const addYear = () => {
    setState((prev) => {
      const nextYear = (prev.settings.years[prev.settings.years.length - 1] ?? 2032) + 1;
      return {
        ...prev,
        settings: { ...prev.settings, years: [...prev.settings.years, nextYear] },
      };
    });
  };

  const clearAllTrips = () => {
    if (window.confirm('Alle geplanten Reisen leeren, um komplett bei Null zu starten?')) {
      setState((prev) => ({ ...prev, trips: [] }));
      showToast('Ferienplan geleert – bereit für deine eigenen Reisen.');
    }
  };

  const loadExampleTrips = () => {
    setState((prev) => ({ ...prev, trips: DEFAULT_TRIPS }));
    showToast('6-Jahres-Vorlage wieder geladen.');
  };

  const addCustomDestination = (dest: Destination) => {
    setState((prev) => ({
      ...prev,
      destinations: [dest, ...prev.destinations],
    }));
    showToast(`${dest.flag} ${dest.name} hinzugefügt.`);
  };

  const importRsvpResponse = (resp: TripRsvpResponse) => {
    setState((prev) => {
      const targetIdx = prev.trips.findIndex((t) => t.id === resp.tripId);
      if (targetIdx === -1) return prev;
      const target = prev.trips[targetIdx];
      const existing = (target.rsvps ?? []).filter(
        (r) => r.friendName.toLowerCase() !== resp.friendName.toLowerCase()
      );
      const updatedTrip: PlannedTrip = {
        ...target,
        rsvps: [...existing, resp],
      };
      return {
        ...prev,
        trips: prev.trips.map((t, i) => (i === targetIdx ? updatedTrip : t)),
      };
    });
    showToast(`Rückmeldung von ${resp.friendName} bei deiner Reise eingetragen!`);
  };

  // Shortlist helpers
  const createShortlist = () => {
    const newSl: SavedShortlist = {
      id: `sl-${Date.now()}`,
      title: `Ziel-Vergleich ${state.settings.years[0] ?? 2027}`,
      hostName: state.settings.hostName || 'Daniel',
      year: state.settings.years[0] ?? 2027,
      travelers: state.settings.defaultTravelers,
      comfortLevel: state.settings.defaultComfortLevel,
      note: 'Welches Ziel spricht euch am meisten an?',
      optionConfigs: state.destinations.slice(0, 3).map((d) => ({
        destinationId: d.id,
        month: d.bestMonths[0] ?? 9,
        days: d.defaultDays,
        variantId: d.variants?.[0]?.id,
      })),
      responses: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, shortlists: [newSl, ...prev.shortlists] }));
    setActiveShortlistId(newSl.id);
  };

  const updateShortlist = (updated: SavedShortlist) => {
    setState((prev) => ({
      ...prev,
      shortlists: prev.shortlists.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const deleteShortlist = (id: string) => {
    setState((prev) => {
      const remaining = prev.shortlists.filter((s) => s.id !== id);
      if (remaining[0]) setActiveShortlistId(remaining[0].id);
      return { ...prev, shortlists: remaining };
    });
  };

  const importShortlistFeedback = (resp: FriendVoteResponse) => {
    setState((prev) => {
      const matchIdx = prev.shortlists.findIndex((s) => s.id === resp.shortlistId);
      const targetIdx = matchIdx !== -1 ? matchIdx : 0;
      if (prev.shortlists.length === 0) return prev;
      const target = prev.shortlists[targetIdx];
      const filtered = target.responses.filter(
        (r) => r.friendName.toLowerCase() !== resp.friendName.toLowerCase()
      );
      const updatedTarget: SavedShortlist = { ...target, responses: [...filtered, resp] };
      setActiveShortlistId(updatedTarget.id);
      return {
        ...prev,
        shortlists: prev.shortlists.map((s, idx) => (idx === targetIdx ? updatedTarget : s)),
      };
    });
    showToast(`Feedback von ${resp.friendName} übernommen!`);
  };

  // JSON Backup / Restore
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ferienplaner-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Privates Backup als JSON gespeichert.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PlannerState;
        if (parsed && parsed.settings && Array.isArray(parsed.destinations)) {
          setState({
            ...parsed,
            destinations: mergeDestinationsWithCatalog(parsed.destinations),
          });
          showToast('Backup wiederhergestellt.');
        }
      } catch {
        showToast('Ungültige JSON-Datei.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ================= DEDICATED PUBLIC GUEST VIEWS =================
  const activeInvite = previewInvite ?? incomingInvite;
  if (activeInvite) {
    return (
      <TripInviteView
        payload={activeInvite}
        isHostPreview={Boolean(previewInvite)}
        onExit={() => {
          setPreviewInvite(null);
          setIncomingInvite(null);
          if (window.location.hash.startsWith('#invite=')) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
        onDirectSubmitPreview={(resp) => {
          importRsvpResponse(resp);
          setPreviewInvite(null);
          setInviteTripId(resp.tripId);
        }}
      />
    );
  }

  const activeShortlistPayload = previewShortlist ?? incomingShare;
  if (activeShortlistPayload) {
    return (
      <FriendVoteView
        payload={activeShortlistPayload}
        isHostPreview={Boolean(previewShortlist)}
        onExitToHost={() => {
          setPreviewShortlist(null);
          setIncomingShare(null);
          if (window.location.hash.startsWith('#share=')) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
        onDirectSubmitPreview={(resp) => {
          importShortlistFeedback(resp);
          setPreviewShortlist(null);
          setActiveTab('compare');
        }}
      />
    );
  }

  // Modal lookups
  const detailTrip = detailTripId ? state.trips.find((t) => t.id === detailTripId) : undefined;
  const detailDest = detailTrip
    ? state.destinations.find((d) => d.id === detailTrip.destinationId)
    : undefined;

  const inviteTrip = inviteTripId
    ? state.trips.find((t) => t.id === inviteTripId)
    : draftInviteTrip?.trip;
  const inviteDest = inviteTrip
    ? state.destinations.find((d) => d.id === inviteTrip.destinationId) ?? draftInviteTrip?.dest
    : undefined;

  const activeShortlist =
    state.shortlists.find((s) => s.id === activeShortlistId) ?? state.shortlists[0];

  return (
    <div className="min-h-screen bg-[#F8F7F4] pb-16">
      {/* Editorial Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E4DD] bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B4332] text-sm font-bold text-white">
              CH
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#18181B]">
                Ferienplaner
              </h1>
              <p className="text-[11px] text-[#6B6A66]">
                Reise- & Budget-Studio · {cantonLabel}
              </p>
            </div>
          </div>

          {/* Right Controls: Clean Separation Public User View vs Private Admin Mode */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !isAdminMode;
                setIsAdminMode(next);
                if (!next) {
                  setActiveTab('builder');
                  localStorage.removeItem(ADMIN_UNLOCK_KEY);
                } else {
                  localStorage.setItem(ADMIN_UNLOCK_KEY, '1');
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isAdminMode
                  ? 'border-[#1B4332]/30 bg-[#EDF3F0] text-[#1B4332]'
                  : 'border-[#E6E4DD] bg-white text-[#57534E] hover:border-[#1B4332]'
              }`}
              title="Umschalten zwischen deinem privaten Admin-/Planungsbereich und der öffentlichen Benutzeransicht"
            >
              {isAdminMode ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" /> Privat (Admin)
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5" /> Benutzeransicht
                </>
              )}
            </button>

            {isAdminMode && (
              <>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#57534E] hover:border-[#1B4332] hover:text-[#18181B]"
                  title="Privates Backup exportieren"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#57534E] hover:border-[#1B4332] hover:text-[#18181B]"
                  title="Backup importieren"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs — Public users only see User Tools; Admin sees Private Plan & Compare */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-2 overflow-x-auto sm:gap-5">
            {(
              [
                { id: 'builder' as const, label: 'Reise planen', icon: Compass, publicOk: true },
                {
                  id: 'plan' as const,
                  label: 'Mein Ferienplan',
                  icon: CalendarRange,
                  publicOk: false,
                  badge: state.trips.length,
                },
                {
                  id: 'holidays' as const,
                  label: `Brückentage (${state.settings.canton})`,
                  icon: Sparkles,
                  publicOk: true,
                },
                {
                  id: 'compare' as const,
                  label: 'Ziel-Vergleich',
                  icon: Scale,
                  publicOk: false,
                },
              ] as const
            )
              .filter((tab) => isAdminMode || tab.publicOk)
              .map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'border-[#1B4332] text-[#18181B]'
                        : 'border-transparent text-[#6B6A66] hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                    {'badge' in tab && tab.badge > 0 && (
                      <span className="rounded-md bg-[#ECEAE3] px-1.5 py-0.5 text-[10px] font-bold text-[#57534E]">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </nav>
        </div>
      </header>

      {/* Public View Banner when viewing as guest */}
      {!isAdminMode && (
        <div className="border-b border-[#E6E4DD] bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-[#6B6A66] sm:px-6">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#1B4332]" />
              <strong>Öffentliche Benutzeransicht:</strong> Deine private Jahresplanung und
              Admin-Funktionen sind ausgeblendet.
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {activeTab === 'builder' && (
          <GuidedTripBuilder
            key={builderSeed.key}
            settings={state.settings}
            destinations={state.destinations}
            isAdminMode={isAdminMode}
            initialYear={builderSeed.year}
            initialMonth={builderSeed.month}
            onSaveTripToPlan={saveNewTrip}
            onCreateInviteFromDraft={(draftTrip, dest) => {
              if (isAdminMode) {
                // Save trip first so RSVP replies link cleanly back to it
                setState((prev) => ({
                  ...prev,
                  trips: [...prev.trips, draftTrip],
                }));
                setInviteTripId(draftTrip.id);
                setDraftInviteTrip(null);
              } else {
                setDraftInviteTrip({ trip: draftTrip, dest });
                setInviteTripId(null);
              }
            }}
            onAddCustomDestination={addCustomDestination}
          />
        )}

        {activeTab === 'plan' && isAdminMode && (
          <YearPlanView
            settings={state.settings}
            destinations={state.destinations}
            trips={state.trips}
            onUpdateSettings={updateSettings}
            onUpdateTrip={updateTrip}
            onDeleteTrip={deleteTrip}
            onOpenTripDetail={(trip) => setDetailTripId(trip.id)}
            onOpenTripInvite={(trip) => {
              setInviteTripId(trip.id);
              setDraftInviteTrip(null);
            }}
            onStartNewTripForMonth={(year, month) => {
              setBuilderSeed({ year, month, key: Date.now() });
              setActiveTab('builder');
            }}
            onAddYear={addYear}
            onClearAllTrips={clearAllTrips}
            onLoadExampleTrips={loadExampleTrips}
          />
        )}

        {activeTab === 'holidays' && (
          <HolidayOptimizer
            settings={state.settings}
            destinations={state.destinations}
            onChangeCanton={(canton) => {
              updateSettings({ canton });
              showToast(`Kanton auf ${canton} umgestellt.`);
            }}
            onStartTripForMonth={(year, month) => {
              setBuilderSeed({ year, month, key: Date.now() });
              setActiveTab('builder');
            }}
          />
        )}

        {activeTab === 'compare' && isAdminMode && (
          <FriendShortlist
            settings={state.settings}
            destinations={state.destinations}
            shortlists={state.shortlists}
            activeShortlistId={activeShortlist?.id ?? ''}
            onSelectShortlist={setActiveShortlistId}
            onCreateShortlist={createShortlist}
            onUpdateShortlist={updateShortlist}
            onDeleteShortlist={deleteShortlist}
            onImportFeedback={importShortlistFeedback}
            onPreviewAsFriend={(pl) => setPreviewShortlist(pl)}
          />
        )}
      </main>

      {/* Single-Trip Private Invite Modal ("Hättest du Bock?") */}
      {inviteTrip && inviteDest && (
        <TripInviteModal
          trip={inviteTrip}
          destination={inviteDest}
          hostName={state.settings.hostName}
          onClose={() => {
            setInviteTripId(null);
            setDraftInviteTrip(null);
          }}
          onUpdateTrip={(updated) => {
            if (inviteTripId) updateTrip(updated);
            else if (draftInviteTrip) setDraftInviteTrip({ ...draftInviteTrip, trip: updated });
          }}
          onPreviewInvite={(pl) => {
            setPreviewInvite(pl);
          }}
        />
      )}

      {/* Trip Detail Modal (Route, Notes, Checklist) */}
      {detailTrip && detailDest && (
        <TripDetailModal
          destination={detailDest}
          trip={detailTrip}
          canton={state.settings.canton}
          defaultTravelers={state.settings.defaultTravelers}
          defaultComfortLevel={state.settings.defaultComfortLevel}
          availableYears={state.settings.years}
          onClose={() => setDetailTripId(null)}
          onUpdateTrip={updateTrip}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
