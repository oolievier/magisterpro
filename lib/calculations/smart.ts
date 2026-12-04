/* ===========================================================================
 * Slimme rooster-hulpmiddelen: tussenuur-uitje, uitslapen, paklijst,
 * impact-radar en aanwezigheidsteller. Werkt op de echte rooster-/huiswerkdata;
 * er worden geen voorbeeldgegevens verzonnen.
 * ========================================================================= */

import type { Absence, Appointment, EducationLevel, Grade, Homework, PtaColumn, Subject } from "@/lib/types";
import type { TimeGap } from "@/lib/calculations/planner";
import { weightedAverage, gradesForMainAverage } from "@/lib/calculations/grades";

export const dayISO = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const tomorrowISO = (now = new Date()): string => {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  return dayISO(d);
};

export const clock = (value: number | Date): string => {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });
};

/** Leest een gebouwletter af uit een echte lokaalcode (bijv. "204" -> B). */
export function schoolLocationLabel(code?: string): string {
  const raw = (code ?? "").trim();
  if (!raw) return "Lokaal niet opgegeven";
  const match = raw.match(/^([A-Za-z])?\s*(\d{1,4})/);
  if (!match) return `Lokaal ${raw}`;
  const letter = match[1]?.toUpperCase() ?? ({ "1": "A", "2": "B", "3": "C", "4": "D", "5": "E" }[match[2][0]] ?? "?");
  return `Lokaal ${raw} · gebouw ${letter} (afgeleid uit de roostercode)`;
}

/** Map-links met school als vertrekpunt; altijd de echte invoer van de leerling. */
export function mapsLinks(location: string, address: string) {
  const origin = encodeURIComponent([address, location].filter(Boolean).join(" "));
  const destination = encodeURIComponent("Albert Heijn");
  return {
    googleWalk: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=walking`,
    googleBike: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=bicycling`,
    appleWalk: `https://maps.apple.com/?saddr=${origin}&daddr=${destination}&dirflg=w`,
    appleBike: `https://maps.apple.com/?saddr=${origin}&daddr=${destination}&dirflg=b`,
  };
}

export interface ErrandPlan {
  gap?: TimeGap;
  location: string;
  needed: number;
  travelEachWay: number;
  totalNeeded: number;
  spare: number;
  possible: boolean;
  links: ReturnType<typeof mapsLinks>;
}

/** Bepaalt of een tussenuur lang genoeg is voor een snelle boodschap. */
export function planErrand(
  gaps: TimeGap[],
  neededMinutes: number,
  travelEachWay: number,
  location: string,
  address: string,
  now = new Date()
): ErrandPlan {
  const today = dayISO(now);
  const todays = gaps.filter((g) => g.date === today).sort((a, b) => a.minutes - b.minutes);
  const future = todays.find((g) => new Date(g.end).getTime() > now.getTime());
  const gap = future ?? todays[0] ?? gaps[0];
  const needed = Math.max(0, Math.round(neededMinutes));
  const travel = Math.max(0, Math.round(travelEachWay));
  const total = needed + 2 * travel;
  const spare = gap ? gap.minutes - total : -total;
  return {
    gap, location: gap?.locationFrom ?? gap?.locationTo ?? location,
    needed, travelEachWay: travel, totalNeeded: total, spare,
    possible: Boolean(gap && spare >= 0),
    links: mapsLinks(gap?.locationFrom ?? gap?.locationTo ?? location, address),
  };
}

export interface SleepInPlan {
  date: string;
  mode: "ochtend" | "avond";
  firstStart?: string;
  alarm?: string;
  latestWake?: string;
  minutesLaterThanSeven: number;
  reason: string;
  canSleepIn: boolean;
}

/**
 * Kijkt naar de eerste actieve les van morgen (of vandaag, als het ochtend is)
 * en berekent het latest-wakepoint en het wekker-tijdstip.
 */
export function planSleepIn(
  appointments: Appointment[],
  now: Date,
  wakeMinutes: number,
  travelMinutes: number
): SleepInPlan {
  const hasFutureToday = appointments.some((a) => a.start.slice(0, 10) === dayISO(now) && new Date(a.start) > now);
  // Avond, of een ochtend waarop de eerste les al voorbij is: dan kijken we vooruit.
  const mode: "ochtend" | "avond" = now.getHours() >= 18 || !hasFutureToday ? "avond" : "ochtend";
  const target = new Date(now);
  if (mode === "avond") target.setDate(target.getDate() + 1);
  const date = dayISO(target);
  const active = appointments
    .filter((a) => a.start.slice(0, 10) === date && !a.cancelled && a.type !== "vrij")
    .sort((a, b) => a.start.localeCompare(b.start));
  const wake = Math.max(0, Math.round(wakeMinutes));
  const travel = Math.max(0, Math.round(travelMinutes));
  if (!active.length) {
    return {
      date, mode, minutesLaterThanSeven: 0, canSleepIn: true,
      reason: mode === "avond" ? "Geen lessen gevonden voor morgen — lekker uitslapen." : "Geen lessen meer gevonden vandaag.",
    };
  }
  const start = new Date(active[0].start).getTime();
  const latestWake = start - travel * 60_000;
  const alarm = latestWake - wake * 60_000;
  const seven = new Date(target);
  seven.setHours(7, 0, 0, 0);
  const minutesLaterThanSeven = Math.round((latestWake - seven.getTime()) / 60_000);
  return {
    date, mode, firstStart: active[0].start,
    alarm: clock(alarm), latestWake: clock(latestWake),
    minutesLaterThanSeven, canSleepIn: minutesLaterThanSeven > 0,
    reason: minutesLaterThanSeven > 0
      ? `Je kunt ${minutesLaterThanSeven} minuten later dan 07:00 opstaan.`
      : `Je eerste les begint om ${clock(start)}; vandaag/wordt vroeg.`,
  };
}

export interface AlarmResult {
  time: string;
  iso: string;
  date: string;
  firstStart: string;
  minutesBeforeFirst: number;
  lessonCount: number;
}

/** Berekent de wekkertijd uit echte lessen (server- en client-zijde). */
export function computeAlarm(
  lessons: Pick<Appointment, "start" | "cancelled" | "type">[],
  wakeMinutes: number,
  travelMinutes: number,
  date: string
): AlarmResult | null {
  const active = lessons.filter((l) => !l.cancelled && l.type !== "vrij" && l.start.slice(0, 10) === date)
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!active.length) return null;
  const margin = (Math.max(0, wakeMinutes) + Math.max(0, travelMinutes)) * 60_000;
  const start = new Date(active[0].start).getTime();
  const alarm = new Date(start - margin);
  return {
    time: clock(alarm), iso: alarm.toISOString(), date,
    firstStart: active[0].start, minutesBeforeFirst: Math.round(margin / 60_000),
    lessonCount: active.length,
  };
}

/* ------------------------------- paklijst -------------------------------- */

const ITEM_LABELS: { pattern: RegExp; label: string }[] = [
  { pattern: /rekenmachine|grafische rekenmachine/i, label: "Grafische rekenmachine" },
  { pattern: /geodriehoek/i, label: "Geodriehoek" },
  { pattern: /werkboek/i, label: "Werkboek" },
  { pattern: /atlas/i, label: "Atlas" },
  { pattern: /woordenboek/i, label: "Woordenboek" },
  { pattern: /binas/i, label: "Binas" },
  { pattern: /gymkleding|sportkleding|turnkleding/i, label: "Gymkleding" },
  { pattern: /laptop|chromebook/i, label: "Laptop" },
  { pattern: /uitprinten|printje/i, label: "Uitgeprinte opdracht" },
  { pattern: /\bboek\b/i, label: "Boek" },
  { pattern: /schema|formulier/i, label: "Schema / formulier" },
];

export interface PackingItem {
  key: string;
  label: string;
  source: "vak" | "huiswerk" | "extra";
  subjectId?: string;
}

/** Parset echte huiswerkteksten en combineert die met vaste vakspullen. */
export function packingForDate(
  date: string,
  appointments: Appointment[],
  homework: Homework[],
  subjects: Subject[],
  subjectSupplies: Record<string, string[]>,
  extras: string[]
): PackingItem[] {
  const items: PackingItem[] = [];
  const seen = new Set<string>();
  const add = (item: PackingItem) => {
    if (seen.has(item.key)) return;
    seen.add(item.key);
    items.push(item);
  };
  const lessons = appointments.filter((a) => a.start.slice(0, 10) === date && !a.cancelled);
  const lessonSubjects = new Set(lessons.map((a) => a.subjectId).filter(Boolean));
  lessonSubjects.forEach((subjectId) => {
    (subjectSupplies[subjectId!] ?? []).forEach((label) => {
      if (label.trim()) add({ key: `vak:${subjectId}:${label}`, label: label.trim(), source: "vak", subjectId });
    });
  });
  homework
    .filter((h) => h.due.slice(0, 10) === date || (h.status !== "done" && lessonSubjects.has(h.subjectId)))
    .forEach((h) => {
      const text = `${h.title} ${h.description} ${h.note}`;
      ITEM_LABELS.forEach(({ pattern, label }) => {
        if (pattern.test(text)) add({ key: `hw:${h.id}:${label}`, label, source: "huiswerk", subjectId: h.subjectId });
      });
      const explicit = text.match(/neem\s+(?:je\s+)?mee\s*[:\-]?\s*([^.]{2,60})/i);
      if (explicit?.[1]) {
        add({ key: `hw:${h.id}:explicit`, label: explicit[1].trim(), source: "huiswerk", subjectId: h.subjectId });
      }
    });
  extras.forEach((label) => {
    if (label.trim()) add({ key: `extra:${label}`, label: label.trim(), source: "extra" });
  });
  return items;
}

/* ----------------------------- impact-radar ------------------------------ */

export interface ImpactItem {
  id: string;
  title: string;
  subjectId?: string;
  subject: string;
  date: string;
  weight: number;
  average: number;
  afterFive: number;
  afterEight: number;
  deltaFive: number;
  deltaEight: number;
  estimated: boolean;
}

/** Sorteert aankomende toetsen op hoeveel ze het vakgemiddelde verschuiven. */
export function impactRadar(
  appointments: Appointment[],
  homework: Homework[],
  grades: Grade[],
  ptaColumns: PtaColumn[],
  subjects: Subject[],
  now: Date,
  days = 21,
  level?: EducationLevel
): ImpactItem[] {
  const until = now.getTime() + days * 86_400_000;
  const upcoming = [
    ...appointments.filter((a) => a.type === "toets" && !a.cancelled && new Date(a.start).getTime() >= now.getTime() && new Date(a.start).getTime() <= until)
      .map((a) => ({ id: a.id, title: a.title, subjectId: a.subjectId, date: a.start })),
    ...homework.filter((h) => h.status !== "done" && new Date(h.due).getTime() >= now.getTime() && new Date(h.due).getTime() <= until && /toets|so\b|PTA/i.test(`${h.title} ${h.description}`))
      .map((h) => ({ id: h.id, title: h.title, subjectId: h.subjectId, date: h.due })),
  ];
  const name = (id?: string) => subjects.find((s) => s.id === id)?.name ?? "Onbekend vak";
  return upcoming.map((item) => {
    const subjectGrades = grades.filter((g) => g.subjectId === item.subjectId && !g.fake);
    const relevantGrades = gradesForMainAverage(subjectGrades, level);
    const column = ptaColumns.find((c) => c.subjectId === item.subjectId);
    const weight = column?.weight || subjectGrades[subjectGrades.length - 1]?.weight || 1;
    const current = weightedAverage(relevantGrades);
    const estimated = !Number.isFinite(current) || current <= 0;
    const average = estimated ? 6 : current;
    const sum = relevantGrades.reduce((s, g) => s + g.value * g.weight, 0);
    const totalWeight = relevantGrades.reduce((s, g) => s + g.weight, 0);
    const simulate = (value: number) => (sum + value * weight) / (totalWeight + weight);
    const afterFive = estimated ? 5 : simulate(5);
    const afterEight = estimated ? 8 : simulate(8);
    return {
      ...item, subject: name(item.subjectId), weight, average, afterFive, afterEight,
      deltaFive: afterFive - average, deltaEight: afterEight - average, estimated,
    };
  }).sort((a, b) => Math.abs(b.deltaFive) - Math.abs(a.deltaFive));
}

/* ---------------------------- aanwezigheid ------------------------------- */

export interface AttendanceSummary {
  late: number;
  unauthorized: number;
  lateHours: number;
  unauthorizedHours: number;
  totalHours: number;
  percentage: number;
}

/** Telt te-laat en ongeoorloofd afwezig over de afgelopen 28 dagen. */
export function attendanceSummary(absences: Absence[], now = new Date()): AttendanceSummary {
  const from = now.getTime() - 28 * 86_400_000;
  const recent = absences.filter((a) => {
    const t = new Date(a.date).getTime();
    return Number.isFinite(t) && t >= from && t <= now.getTime();
  });
  const late = recent.filter((a) => a.type === "te-laat");
  const unauthorized = recent.filter((a) => a.type === "ongeoorloofd");
  const hours = (items: Absence[]) => items.reduce((s, a) => s + a.durationMinutes / 60, 0);
  const totalHours = hours(late) + hours(unauthorized);
  return {
    late: late.length, unauthorized: unauthorized.length,
    lateHours: hours(late), unauthorizedHours: hours(unauthorized), totalHours,
    percentage: Math.min(100, (totalHours / 16) * 100),
  };
}
