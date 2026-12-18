import { SwissCantonCode } from '../types';

export interface CantonInfo {
  code: SwissCantonCode;
  name: string;
  specialNote: string;
}

export const SWISS_CANTONS: CantonInfo[] = [
  { code: 'GL', name: 'Glarus (GL)', specialNote: 'Inkl. Näfelser Fahrt, Pfingstmontag & Allerheiligen' },
  { code: 'ZH', name: 'Zürich (ZH)', specialNote: 'Inkl. Berchtoldstag, 1. Mai & Pfingstmontag' },
  { code: 'BE', name: 'Bern (BE)', specialNote: 'Inkl. Berchtoldstag & Pfingstmontag' },
  { code: 'LU', name: 'Luzern (LU)', specialNote: 'Inkl. Dreikönigstag, Fronleichnam, Mariä Himmelfahrt, Allerheiligen' },
  { code: 'AG', name: 'Aargau (AG)', specialNote: 'Inkl. Berchtoldstag & Pfingstmontag' },
  { code: 'SG', name: 'St. Gallen (SG)', specialNote: 'Inkl. Pfingstmontag & Allerheiligen' },
  { code: 'SZ', name: 'Schwyz (SZ)', specialNote: 'Inkl. Dreikönigstag, Josefstag, Fronleichnam, Allerheiligen' },
  { code: 'ZG', name: 'Zug (ZG)', specialNote: 'Inkl. Fronleichnam, Mariä Himmelfahrt & Allerheiligen' },
  { code: 'BS', name: 'Basel-Stadt (BS)', specialNote: 'Inkl. 1. Mai & Pfingstmontag' },
  { code: 'GR', name: 'Graubünden (GR)', specialNote: 'Inkl. Pfingstmontag & Stephanstag' },
  { code: 'VD', name: 'Waadt (VD)', specialNote: 'Inkl. Berchtoldstag, Pfingstmontag & Bettagsmontag' },
  { code: 'GE', name: 'Genf (GE)', specialNote: 'Inkl. Jeûne genevois & Restauration' },
  { code: 'TI', name: 'Tessin (TI)', specialNote: 'Inkl. Dreikönigstag, Josefstag, 1. Mai, Allerheiligen' },
  { code: 'CH', name: 'Schweiz (nur national)', specialNote: 'Neujahr, Karfreitag, Ostermontag, Auffahrt, 1. Aug, Weihnachten' },
];

export interface PublicHoliday {
  date: Date;
  iso: string;
  name: string;
  month: number; // 1..12
  isWeekday: boolean;
  cantonSpecific?: boolean;
}

export interface BridgeWindow {
  id: string;
  title: string;
  month: number;
  startDate: Date;
  endDate: Date;
  vacationDaysNeeded: number;
  totalDaysOff: number;
  ratio: number;
  holidaysIncluded: string[];
}

export const MONTH_NAMES_DE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export const MONTH_SHORT_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return d;
}

// Anonymous Gregorian algorithm for Easter Sunday
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Näfelser Fahrt (Kanton Glarus):
 * Erster Donnerstag im April — fällt dieser auf den Gründonnerstag (Karwoche),
 * wird sie auf den zweiten Donnerstag im April verschoben.
 */
export function getNaefelserFahrt(year: number): Date {
  const april1 = new Date(year, 3, 1);
  const dayOfWeek = april1.getDay(); // 0=Sun..4=Thu..6=Sat
  const offsetToThu = (4 - dayOfWeek + 7) % 7;
  let firstThursday = new Date(year, 3, 1 + offsetToThu);

  const easter = getEasterSunday(year);
  const maundyThursday = addDays(easter, -3);
  if (toIso(firstThursday) === toIso(maundyThursday)) {
    firstThursday = addDays(firstThursday, 7);
  }
  return firstThursday;
}

function getThirdSundayOfSeptember(year: number): Date {
  const sep1 = new Date(year, 8, 1);
  const firstSunOffset = (7 - sep1.getDay()) % 7;
  return new Date(year, 8, 1 + firstSunOffset + 14);
}

function getThursdayAfterFirstSundayOfSep(year: number): Date {
  const sep1 = new Date(year, 8, 1);
  const firstSunOffset = (7 - sep1.getDay()) % 7;
  return new Date(year, 8, 1 + firstSunOffset + 4);
}

export function getPublicHolidays(year: number, canton: SwissCantonCode): PublicHoliday[] {
  const easter = getEasterSunday(year);
  const raw: { date: Date; name: string; cantonSpecific?: boolean }[] = [
    { date: new Date(year, 0, 1), name: 'Neujahr' },
    { date: addDays(easter, -2), name: 'Karfreitag' },
    { date: addDays(easter, 1), name: 'Ostermontag' },
    { date: addDays(easter, 39), name: 'Auffahrt' },
    { date: new Date(year, 7, 1), name: 'Bundesfeiertag' },
    { date: new Date(year, 11, 25), name: 'Weihnachtstag' },
  ];

  const hasBerchtoldstag: SwissCantonCode[] = ['ZH', 'BE', 'AG', 'VD'];
  const hasPfingstmontag: SwissCantonCode[] = ['GL', 'ZH', 'BE', 'LU', 'AG', 'SG', 'SZ', 'ZG', 'BS', 'GR', 'VD', 'GE', 'TI'];
  const hasStephanstag: SwissCantonCode[] = ['GL', 'ZH', 'BE', 'LU', 'AG', 'SG', 'SZ', 'ZG', 'BS', 'GR', 'TI'];
  const hasAllerheiligen: SwissCantonCode[] = ['GL', 'LU', 'SG', 'SZ', 'ZG', 'TI'];
  const hasFronleichnam: SwissCantonCode[] = ['LU', 'SZ', 'ZG', 'TI'];
  const hasMayDay: SwissCantonCode[] = ['ZH', 'BS', 'TI'];
  const hasDreikoenig: SwissCantonCode[] = ['LU', 'SZ', 'TI'];
  const hasMariaeHimmelfahrt: SwissCantonCode[] = ['LU', 'SZ', 'ZG', 'TI'];
  const hasJosefstag: SwissCantonCode[] = ['SZ', 'TI'];

  if (hasBerchtoldstag.includes(canton)) {
    raw.push({ date: new Date(year, 0, 2), name: 'Berchtoldstag', cantonSpecific: true });
  }
  if (hasDreikoenig.includes(canton)) {
    raw.push({ date: new Date(year, 0, 6), name: 'Heilige Drei Könige', cantonSpecific: true });
  }
  if (hasJosefstag.includes(canton)) {
    raw.push({ date: new Date(year, 2, 19), name: 'Josefstag', cantonSpecific: true });
  }
  if (canton === 'GL') {
    raw.push({ date: getNaefelserFahrt(year), name: 'Näfelser Fahrt (Fahrtsfest)', cantonSpecific: true });
  }
  if (hasMayDay.includes(canton)) {
    raw.push({ date: new Date(year, 4, 1), name: 'Tag der Arbeit', cantonSpecific: true });
  }
  if (hasPfingstmontag.includes(canton)) {
    raw.push({ date: addDays(easter, 50), name: 'Pfingstmontag', cantonSpecific: canton === 'GL' });
  }
  if (hasFronleichnam.includes(canton)) {
    raw.push({ date: addDays(easter, 60), name: 'Fronleichnam', cantonSpecific: true });
  }
  if (hasMariaeHimmelfahrt.includes(canton)) {
    raw.push({ date: new Date(year, 7, 15), name: 'Mariä Himmelfahrt', cantonSpecific: true });
  }
  if (canton === 'VD') {
    raw.push({ date: addDays(getThirdSundayOfSeptember(year), 1), name: 'Bettagsmontag', cantonSpecific: true });
  }
  if (canton === 'GE') {
    raw.push({ date: getThursdayAfterFirstSundayOfSep(year), name: 'Jeûne genevois', cantonSpecific: true });
    raw.push({ date: new Date(year, 11, 31), name: 'Restauration', cantonSpecific: true });
  }
  if (hasAllerheiligen.includes(canton)) {
    raw.push({ date: new Date(year, 10, 1), name: 'Allerheiligen', cantonSpecific: true });
  }
  if (hasStephanstag.includes(canton)) {
    raw.push({ date: new Date(year, 11, 26), name: 'Stephanstag', cantonSpecific: true });
  }

  return raw
    .map((item) => {
      const dow = item.date.getDay();
      return {
        date: item.date,
        iso: toIso(item.date),
        name: item.name,
        month: item.date.getMonth() + 1,
        isWeekday: dow >= 1 && dow <= 5,
        cantonSpecific: item.cantonSpecific,
      };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * Finds the best bridge-day opportunities for a given year & canton.
 */
export function getBridgeWindows(year: number, canton: SwissCantonCode): BridgeWindow[] {
  const holidays = getPublicHolidays(year, canton);
  const holidayMap = new Map<string, PublicHoliday>();
  holidays.forEach((h) => holidayMap.set(h.iso, h));

  const isFree = (d: Date) => {
    const dow = d.getDay();
    return dow === 0 || dow === 6 || holidayMap.has(toIso(d));
  };

  const windows: BridgeWindow[] = [];
  const seenKey = new Set<string>();

  // Evaluate candidate windows anchored around each weekday holiday
  for (const h of holidays) {
    if (!h.isWeekday) continue;

    // Try expanding up to 4 days before and 4 days after to find best efficiency blocks
    let bestForHoliday: BridgeWindow | null = null;

    for (let lead = 0; lead <= 5; lead++) {
      for (let trail = 0; trail <= 6; trail++) {
        let start = addDays(h.date, -lead);
        let end = addDays(h.date, trail);
        // Extend to adjacent free days automatically
        while (isFree(addDays(start, -1)) && start.getFullYear() === year) {
          start = addDays(start, -1);
        }
        while (isFree(addDays(end, 1)) && end.getFullYear() === year) {
          end = addDays(end, 1);
        }

        const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
        if (totalDays < 4 || totalDays > 16) continue;

        let vacNeeded = 0;
        const includedHolidays: string[] = [];
        for (let i = 0; i < totalDays; i++) {
          const cur = addDays(start, i);
          const iso = toIso(cur);
          const hol = holidayMap.get(iso);
          if (hol) {
            includedHolidays.push(hol.name);
          } else if (cur.getDay() >= 1 && cur.getDay() <= 5) {
            vacNeeded++;
          }
        }

        if (vacNeeded < 1 || vacNeeded > 6) continue;
        const ratio = totalDays / vacNeeded;
        if (ratio < 2.0) continue;

        const candidate: BridgeWindow = {
          id: `${toIso(start)}_${toIso(end)}`,
          title:
            includedHolidays.length > 1
              ? `${includedHolidays[0]} + ${includedHolidays[includedHolidays.length - 1]}`
              : `${h.name} Brückentag`,
          month: h.month,
          startDate: start,
          endDate: end,
          vacationDaysNeeded: vacNeeded,
          totalDaysOff: totalDays,
          ratio,
          holidaysIncluded: Array.from(new Set(includedHolidays)),
        };

        if (
          !bestForHoliday ||
          candidate.ratio > bestForHoliday.ratio + 0.15 ||
          (Math.abs(candidate.ratio - bestForHoliday.ratio) <= 0.15 && candidate.totalDaysOff > bestForHoliday.totalDaysOff)
        ) {
          bestForHoliday = candidate;
        }
      }
    }

    if (bestForHoliday && !seenKey.has(bestForHoliday.id)) {
      seenKey.add(bestForHoliday.id);
      windows.push(bestForHoliday);
    }
  }

  return windows.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

/**
 * Computes the optimal (minimum) vacation days required for a trip of `days` calendar days
 * placed inside the given year & month for the selected Swiss canton.
 */
export function estimateOptimalVacationDays(
  year: number,
  month: number,
  calendarDays: number,
  canton: SwissCantonCode
): { vacationDays: number; savedByHolidays: number; holidaysInMonth: PublicHoliday[] } {
  const holidays = [
    ...getPublicHolidays(year, canton),
    ...getPublicHolidays(year + 1, canton),
  ];
  const holidaySet = new Set(holidays.map((h) => h.iso));
  const holidaysInMonth = holidays.filter((h) => h.date.getFullYear() === year && h.month === month);

  const daysInMonth = new Date(year, month, 0).getDate();
  let minWorkdays = calendarDays;
  let minWorkdaysWithoutHolidays = calendarDays;

  for (let startDay = 1; startDay <= daysInMonth; startDay++) {
    let workWithHol = 0;
    let workNoHol = 0;
    for (let offset = 0; offset < calendarDays; offset++) {
      const cur = new Date(year, month - 1, startDay + offset);
      const dow = cur.getDay();
      if (dow >= 1 && dow <= 5) {
        workNoHol++;
        if (!holidaySet.has(toIso(cur))) {
          workWithHol++;
        }
      }
    }
    if (workWithHol < minWorkdays) minWorkdays = workWithHol;
    if (workNoHol < minWorkdaysWithoutHolidays) minWorkdaysWithoutHolidays = workNoHol;
  }

  return {
    vacationDays: Math.max(0, minWorkdays),
    savedByHolidays: Math.max(0, minWorkdaysWithoutHolidays - minWorkdays),
    holidaysInMonth,
  };
}

export function formatChDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}`;
}
