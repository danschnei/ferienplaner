import { MONTH_NAMES_DE } from '../data/swissHolidays';
import { formatRoughRangeChf } from './budgetEngine';

export interface TripIcsInput {
  tripId: string;
  destinationName: string;
  destinationFlag?: string;
  region?: string;
  year: number;
  month: number; // 1..12
  days: number;
  startDate?: string; // optional YYYY-MM-DD
  travelers: number;
  hostName?: string;
  routeSummary?: string;
  activities?: { title: string; recommendedDays: number }[];
  estimatedPerPersonChf?: number;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatDateYmdCompact(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function formatUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function resolveTripDateRange(input: {
  year: number;
  month: number;
  days: number;
  startDate?: string;
}): { start: Date; endExclusive: Date; isExactDate: boolean } {
  const durationDays = Math.max(1, Math.round(input.days));

  if (input.startDate && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate)) {
    const [y, m, d] = input.startDate.split('-').map(Number);
    const start = new Date(y, m - 1, d);
    const endExclusive = new Date(y, m - 1, d + durationDays);
    return { start, endExclusive, isExactDate: true };
  }

  // Fallback when only month/year is set: pick first Saturday for short trips, else 10th of the month
  let startDay = 10;
  if (durationDays <= 5) {
    const first = new Date(input.year, input.month - 1, 1);
    const dayOfWeek = first.getDay(); // 0=Sun..6=Sat
    const daysUntilFriday = (5 - dayOfWeek + 7) % 7;
    startDay = 1 + daysUntilFriday;
  }
  const start = new Date(input.year, input.month - 1, startDay);
  const endExclusive = new Date(input.year, input.month - 1, startDay + durationDays);
  return { start, endExclusive, isExactDate: false };
}

export function buildTripIcsContent(input: TripIcsInput): string {
  const { start, endExclusive, isExactDate } = resolveTripDateRange(input);
  const monthLabel = MONTH_NAMES_DE[input.month - 1] ?? `${input.month}`;

  const titlePrefix = input.destinationFlag ? `${input.destinationFlag} ` : '';
  const summary = `Ferien: ${titlePrefix}${input.destinationName} (${input.days} Tage)`;

  const descLines: string[] = [
    `Reiseziel: ${input.destinationName}${input.region ? ` (${input.region})` : ''}`,
    isExactDate
      ? `Zeitraum: ${input.days} Tage ab ${start.toLocaleDateString('de-CH')}`
      : `Geplanter Zeitraum (Richtwert): ${monthLabel} ${input.year}, ca. ${input.days} Tage`,
    `Gruppengrösse: ${input.travelers} ${input.travelers === 1 ? 'Person' : 'Personen'}`,
  ];

  if (input.estimatedPerPersonChf && input.estimatedPerPersonChf > 0) {
    descLines.push(`Grobes Budget p. P.: ${formatRoughRangeChf(input.estimatedPerPersonChf)}`);
  }

  if (input.hostName) {
    descLines.push(`Organisiert von: ${input.hostName}`);
  }

  if (input.routeSummary) {
    descLines.push('', `Idee / Route: ${input.routeSummary}`);
  }

  if (input.activities && input.activities.length > 0) {
    descLines.push(
      '',
      'Geplante Aktivitäten:',
      ...input.activities.map((a) => `- ${a.title} (~${a.recommendedDays} T.)`)
    );
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ferienplaner CH//Trip Export//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.tripId}@ferienplaner.ch`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    `DTSTART;VALUE=DATE:${formatDateYmdCompact(start)}`,
    `DTEND;VALUE=DATE:${formatDateYmdCompact(endExclusive)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(input.destinationName + (input.region ? `, ${input.region}` : ''))}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    'STATUS:TENTATIVE',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}

export function downloadTripIcs(input: TripIcsInput): void {
  const ics = buildTripIcsContent(input);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeName = input.destinationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const a = document.createElement('a');
  a.href = url;
  a.download = `ferien-${safeName || 'reise'}-${input.year}-${String(input.month).padStart(2, '0')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
