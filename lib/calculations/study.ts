import type {
  Appointment,
  BlockedSlot,
  EducationLevel,
  Grade,
  PlannedStudySession,
  PtaColumn,
  StudySessionDraft,
  Subject,
} from "@/lib/types";
import { isExamYear, round1, subjectStats } from "@/lib/calculations/grades";
import { dayISO } from "@/lib/calculations/smart";

/* ===========================================================================
 * Toetsen leren plannen. Werkt uitsluitend met echte toetsen, cijfers, PTA's,
 * roosterafspraken en blokkades; er worden geen voorbeeldgegevens verzonnen.
 * ========================================================================= */

const MIN_MINUTES = 30;
const DAY_START = 15 * 60;
const DAY_END = 21 * 60;

export const clockMinutes = (value: string): number => {
  if (/^\d{1,2}:\d{2}$/.test(value)) {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  }
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};

export const clockLabel = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export interface StudyTarget {
  testId: string;
  subjectId: string;
  subjectName: string;
  color: string;
  title: string;
  start: string;
  toetsType: Appointment["toetsType"];
  daysUntilTest: number;
  average: number;
  priority: number;
  reason: string;
  targetMinutes: number;
  plannedSessions: number;
  plannedMinutes: number;
}

/** Aankomende echte toetsen, inclusief prioriteit op basis van cijfer en weging. */
export function studyTargets(
  appointments: Appointment[],
  subjects: Subject[],
  grades: Grade[],
  ptaColumns: PtaColumn[],
  sessions: PlannedStudySession[],
  now: Date,
  level: EducationLevel
): StudyTarget[] {
  return appointments
    .filter((a) => a.type === "toets" && !a.cancelled && new Date(a.start).getTime() >= now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((test) => {
      const subject = subjects.find((s) => s.id === test.subjectId);
      const stats = subject ? subjectStats(subject.id, grades, ptaColumns, level) : null;
      const relevant = stats
        ? isExamYear(level)
          ? stats.average
          : Number.isFinite(stats.progressAverage) ? stats.progressAverage : stats.seAverage
        : NaN;
      const columnWeight = ptaColumns
        .filter((c) => c.subjectId === test.subjectId)
        .reduce((sum, c) => sum + c.weight, 0);
      const days = Math.max(0, Math.ceil((new Date(test.start).getTime() - now.getTime()) / 86_400_000));
      const urgency = clamp((7 - days) / 7, 0.15, 1);
      const weakness = Number.isFinite(relevant) ? clamp((7 - relevant) / 5, 0, 1) : 0.35;
      const planned = sessions.filter((s) => s.testId === test.id);
      const reason = [
        Number.isFinite(relevant) ? `gem. ${round1(relevant).toFixed(1).replace(".", ",")}` : "nog geen cijfer",
        columnWeight > 0 ? `${columnWeight}× weging` : "",
        days === 0 ? "vandaag" : days === 1 ? "morgen" : `over ${days} dagen`,
      ].filter(Boolean).join(" · ");

      return {
        testId: test.id,
        subjectId: test.subjectId ?? "",
        subjectName: subject?.name ?? test.title,
        color: subject?.color ?? "#64748b",
        title: test.title,
        start: test.start,
        toetsType: test.toetsType,
        daysUntilTest: days,
        average: relevant,
        priority: Math.round(100 * (0.5 * urgency + 0.35 * weakness + 0.15 * clamp(columnWeight / 4, 0, 1))),
        reason,
        targetMinutes: 45 + (weakness >= 0.35 ? 30 : 0) + (columnWeight >= 3 ? 15 : 0),
        plannedSessions: planned.length,
        plannedMinutes: planned.reduce((sum, s) => sum + s.minutes, 0),
      };
    });
}

interface FreeWindow {
  date: string;
  start: number;
  minutes: number;
}

export interface StudyPlanInput {
  appointments: Appointment[];
  blocked: BlockedSlot[];
  grades: Grade[];
  ptaColumns: PtaColumn[];
  subjects: Subject[];
  /** Reeds handmatig geplande blokken; die blijven staan en worden ontzien. */
  sessions: PlannedStudySession[];
  level: EducationLevel;
  now: Date;
  days?: number;
}

/**
 * Verdeelt leerblokken over echte vrije stukken in het rooster: tussen 15:00 en
 * 21:00, met ontzien van lessen, gekozen KWT/steun, blokkades en bestaande
 * leerblokken. Automatische blokken worden door de pagina vervangen, handmatige
 * blokken blijven behouden.
 */
export function buildStudyPlan({
  appointments, blocked, grades, ptaColumns, subjects, sessions, level, now, days = 14,
}: StudyPlanInput): StudySessionDraft[] {
  const targets = studyTargets(appointments, subjects, grades, ptaColumns, sessions, now, level)
    .filter((t) => t.daysUntilTest >= 1 && t.daysUntilTest <= days)
    .sort((a, b) => a.daysUntilTest - b.daysUntilTest || b.priority - a.priority);
  if (!targets.length) return [];

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const todayISO = dayISO(today);
  const firstStart = Math.ceil((now.getHours() * 60 + now.getMinutes() + 30) / 15) * 15;
  const windows: FreeWindow[] = [];

  for (let d = 0; d < days; d++) {
    const dateObj = new Date(today);
    dateObj.setDate(today.getDate() + d);
    const date = dayISO(dateObj);
    const busy = [
      ...appointments
        .filter((a) => !a.cancelled && a.type !== "vrij" && dayISO(new Date(a.start)) === date)
        .map((a) => ({ from: clockMinutes(a.start), to: clockMinutes(a.end) })),
      ...blocked
        .filter((b) => dayISO(new Date(b.start)) === date)
        .map((b) => ({ from: clockMinutes(b.start), to: clockMinutes(b.end) })),
      ...sessions
        .filter((s) => s.date === date)
        .map((s) => ({ from: clockMinutes(s.start), to: clockMinutes(s.end) })),
    ].filter((slot) => slot.to > slot.from).sort((a, b) => a.from - b.from);

    const merged: { from: number; to: number }[] = [];
    for (const slot of busy) {
      const last = merged[merged.length - 1];
      if (last && slot.from <= last.to) last.to = Math.max(last.to, slot.to);
      else merged.push({ ...slot });
    }

    const lower = date === todayISO ? Math.max(DAY_START, firstStart) : DAY_START;
    let cursor = lower;
    for (const slot of merged) {
      if (slot.from > cursor + MIN_MINUTES) {
        windows.push({ date, start: cursor, minutes: Math.min(60, slot.from - cursor) });
      }
      cursor = Math.max(cursor, slot.to);
    }
    if (DAY_END > cursor + MIN_MINUTES) {
      windows.push({ date, start: cursor, minutes: Math.min(60, DAY_END - cursor) });
    }
  }

  windows.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const used = new Set<string>();
  const drafts: StudySessionDraft[] = [];

  for (const target of targets) {
    if (drafts.length >= 12) break;
    const remainingMinutes = Math.max(0, target.targetMinutes - target.plannedMinutes);
    if (remainingMinutes < MIN_MINUTES) continue;
    const count = clamp(Math.round(remainingMinutes / 45), 1, 2);
    const perBlock = Math.max(MIN_MINUTES, Math.round(remainingMinutes / count / 15) * 15);
    const testDate = dayISO(new Date(target.start));
    const eligible = windows.filter((w) => w.date < testDate && !used.has(`${w.date}|${w.start}`));

    for (let i = 0; i < Math.min(count, eligible.length); i++) {
      const window = eligible[i];
      used.add(`${window.date}|${window.start}`);
      const minutes = Math.min(perBlock, window.minutes);
      drafts.push({
        testId: target.testId,
        subjectId: target.subjectId,
        title: count > 1
          ? `Voorbereiding ${target.subjectName} — deel ${i + 1}`
          : `Voorbereiding ${target.subjectName}`,
        date: window.date,
        start: clockLabel(window.start),
        end: clockLabel(window.start + minutes),
        minutes,
        source: "auto",
      });
    }
  }
  return drafts;
}

/** Waarschuwt als een leerblok overlapt met een les of een geblokkeerd slot. */
export function studyConflicts(
  session: Pick<PlannedStudySession, "date" | "start" | "end">,
  appointments: Appointment[],
  blocked: BlockedSlot[]
): string[] {
  const from = clockMinutes(`${session.date}T${session.start}`);
  const to = clockMinutes(`${session.date}T${session.end}`);
  return [
    ...appointments
      .filter((a) => !a.cancelled && dayISO(new Date(a.start)) === session.date)
      .filter((a) => clockMinutes(a.start) < to && clockMinutes(a.end) > from)
      .map((a) => a.title),
    ...blocked
      .filter((b) => dayISO(new Date(b.start)) === session.date)
      .filter((b) => clockMinutes(b.start) < to && clockMinutes(b.end) > from)
      .map((b) => b.label),
  ];
}
