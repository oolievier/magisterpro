"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle, BookOpenCheck, CalendarDays, CheckCircle2, Circle, Clock3,
  Pencil, Plus, Sparkles, Target, Trash2,
} from "lucide-react";
import { useApp } from "@/app/providers";
import { Modal } from "@/components/ui/Modal";
import { Pill, ProgressBar, StatCard } from "@/components/ui/Primitives";
import { SubjectBadge } from "@/components/ui/SubjectBadge";
import { toast } from "@/components/ui/Toaster";
import { buildStudyPlan, clockLabel, clockMinutes, studyConflicts, studyTargets } from "@/lib/calculations/study";
import { dayISO } from "@/lib/calculations/smart";
import { shortDate, timeLabel } from "@/lib/format";
import type { PlannedStudySession, StudySessionDraft } from "@/lib/types";

type Form = StudySessionDraft & Partial<Pick<PlannedStudySession, "id" | "done" | "createdAt">>;

const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" });

const dateBefore = (iso: string, days = 1) => {
  const date = new Date(iso);
  date.setDate(date.getDate() - days);
  return dayISO(date);
};

export default function StudyPage() {
  const {
    data, state, now, appointments,
    addStudySession, setStudySessions, toggleStudySession, removeStudySession,
  } = useApp();
  const level = state.connection.level;
  const sessions = state.studySessions;
  const [form, setForm] = useState<Form | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const targets = useMemo(
    () => studyTargets(appointments, data.subjects, data.grades, data.ptaColumns, sessions, now, level),
    [appointments, data.subjects, data.grades, data.ptaColumns, sessions, now, level]
  );
  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)),
    [sessions]
  );
  const grouped = useMemo(() => {
    const map = new Map<string, PlannedStudySession[]>();
    sortedSessions.forEach((session) => map.set(session.date, [...(map.get(session.date) ?? []), session]));
    return [...map.entries()];
  }, [sortedSessions]);

  const doneMinutes = sessions.filter((s) => s.done).reduce((sum, s) => sum + s.minutes, 0);
  const openMinutes = sessions.filter((s) => !s.done).reduce((sum, s) => sum + s.minutes, 0);
  const covered = targets.filter((t) => t.plannedSessions > 0).length;
  const coverage = targets.length ? Math.round(covered / targets.length * 100) : 0;

  const openNew = (targetId?: string) => {
    const target = targets.find((t) => t.testId === targetId);
    setEditingId(null);
    setForm({
      testId: target?.testId,
      subjectId: target?.subjectId || data.subjects[0]?.id || "",
      title: target ? `Voorbereiding ${target.subjectName}` : "",
      date: target ? (target.daysUntilTest <= 1 ? dayISO(now) : dateBefore(target.start)) : dayISO(now),
      start: "16:00",
      end: "17:00",
      minutes: 60,
      source: "self",
    });
  };

  const openEdit = (session: PlannedStudySession) => {
    setEditingId(session.id);
    setForm({ ...session });
  };

  const save = () => {
    if (!form) return;
    const from = clockMinutes(form.start);
    const to = clockMinutes(form.end);
    if (!form.title.trim()) return toast("Geef je leerblok een titel", "warning", "Bijv. “Hoofdstuk 4 doornemen”.");
    if (!form.subjectId) return toast("Kies een vak", "warning");
    if (!form.date) return toast("Kies een datum", "warning");
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) {
      return toast("Controleer de tijd", "warning", "De eindtijd moet na de starttijd liggen.");
    }
    const minutes = to - from;
    if (minutes < 15) return toast("Maak het blok iets langer", "warning", "Plan minimaal 15 minuten.");

    const payload: StudySessionDraft = {
      testId: form.testId,
      subjectId: form.subjectId,
      title: form.title.trim(),
      date: form.date,
      start: form.start,
      end: form.end,
      minutes,
      source: "self",
    };

    if (editingId) {
      setStudySessions(sessions.map((s) => s.id === editingId ? { ...s, ...payload } : s));
      toast("Leerblok bijgewerkt", "success", `${payload.title} · ${shortDate(payload.date)}`);
    } else {
      addStudySession(payload);
      toast("Leerblok gepland", "success", `${payload.title} · ${shortDate(payload.date)}`);
    }
    setForm(null);
    setEditingId(null);
  };

  const autoPlan = () => {
    // Handmatige en afgeronde blokken blijven staan; open automatische blokken
    // worden opnieuw verdeeld over de beschikbare tijd.
    const keep = sessions.filter((s) => s.source !== "auto" || s.done);
    const drafts = buildStudyPlan({
      appointments,
      blocked: state.blockedSlots,
      grades: data.grades,
      ptaColumns: data.ptaColumns,
      subjects: data.subjects,
      sessions: keep,
      level,
      now,
    });
    if (!drafts.length) {
      return toast(
        "Geen vrije leerblokken gevonden",
        "warning",
        "Er zijn geen aankomende toetsen of geen vrije tijd tussen 15:00 en 21:00."
      );
    }
    const stamp = Date.now();
    const created: PlannedStudySession[] = drafts.map((draft, index) => ({
      ...draft,
      id: `auto-${stamp}-${index}`,
      done: false,
      createdAt: new Date().toISOString(),
    }));
    setStudySessions([...keep, ...created]);
    toast(`${created.length} leerblokken gepland`, "success", "Handmatige en afgeronde blokken zijn behouden.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-xs font-medium text-accent">Toetsen leren plannen</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Leerplan</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-white/45">
            Plan echte toetsen uit je rooster in haalbare leerblokken. Automatisch of helemaal zelf.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={autoPlan} className="btn-secondary"><Sparkles size={15} /> Automatisch plannen</button>
          <button onClick={() => openNew()} className="btn-primary"><Plus size={15} /> Nieuw leerblok</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Aankomende toetsen" value={targets.length} hint="uit je echte rooster" icon={Target} delay={0.02} />
        <StatCard label="Leerblokken" value={sessions.length} hint={`${sessions.filter((s) => s.done).length} afgerond`} icon={BookOpenCheck} tone="blue" delay={0.04} />
        <StatCard label="Nog te leren" value={Math.round(openMinutes / 60 * 10) / 10} suffix="uur" hint={`${Math.round(doneMinutes / 60 * 10) / 10} uur afgerond`} icon={Clock3} tone="amber" delay={0.06} />
        <StatCard label="Voorbereid" value={coverage} suffix="%" hint={`${covered} van ${targets.length} toetsen hebben een plan`} icon={CheckCircle2} tone="emerald" delay={0.08} />
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="section-title">Aankomende toetsen</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">Prioriteit combineert urgentie, je cijfer en het PTA-gewicht.</p>
          </div>
          {targets.length > 0 && <Pill tone="accent">{targets.length} toetsen</Pill>}
        </div>

        {targets.length === 0 ? (
          <div className="panel p-8 text-center">
            <Target size={26} className="mx-auto mb-3 text-slate-300 dark:text-white/20" />
            <p className="text-sm font-semibold text-slate-700 dark:text-white/80">Geen aankomende toetsen gevonden</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-400">
              Zodra je rooster echte toetsen bevat, verschijnen ze hier automatisch. Je kunt altijd zelf een leerblok toevoegen.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {targets.map((target, index) => {
              const planned = sessions
                .filter((s) => s.testId === target.testId)
                .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
              return (
                <motion.div
                  key={target.testId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 6) * 0.03, duration: 0.25 }}
                  className="panel flex flex-col p-4"
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <SubjectBadge subjectId={target.subjectId} label={target.subjectName} className="text-xs font-bold" />
                      <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-white/50">{target.title}</p>
                    </div>
                    <Pill tone={target.daysUntilTest <= 2 ? "red" : target.daysUntilTest <= 7 ? "amber" : "neutral"}>
                      {target.daysUntilTest === 0 ? "vandaag" : target.daysUntilTest === 1 ? "morgen" : `${target.daysUntilTest}d`}
                    </Pill>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><CalendarDays size={11} /> {shortDate(target.start)} · {timeLabel(target.start)}</span>
                    <span className="flex items-center gap-1"><Clock3 size={11} /> {target.reason}</span>
                    {target.toetsType && <Pill tone={target.toetsType === "PTA" ? "accent" : target.toetsType === "REP" ? "blue" : "neutral"}>{target.toetsType}</Pill>}
                  </div>

                  <div className="mb-3">
                    <div className="mb-1 flex items-center justify-between text-[10px]">
                      <span className="font-semibold uppercase tracking-wider text-slate-400">Prioriteit</span>
                      <span className="mono font-bold text-slate-600 dark:text-white/70">{target.priority}/100</span>
                    </div>
                    <ProgressBar value={target.priority} height={5} color={target.priority >= 70 ? "#f43f5e" : target.priority >= 45 ? "#f59e0b" : "#10b981"} />
                  </div>

                  <div className="mb-3 flex-1 rounded-lg bg-slate-50 p-2.5 text-[10px] text-slate-500 dark:bg-white/[0.03] dark:text-white/50">
                    {planned.length === 0 ? (
                      <span>Nog geen leerblokken gepland · richtlijn {target.targetMinutes} min</span>
                    ) : (
                      <span>
                        {planned.length} blok{planned.length === 1 ? "" : "ken"} · {target.plannedMinutes} min gepland
                        <span className="mt-1 block text-slate-400">{planned.map((s) => `${shortDate(s.date)} ${s.start}`).join(" · ")}</span>
                      </span>
                    )}
                  </div>

                  <button onClick={() => openNew(target.testId)} className="btn-secondary w-full !py-1.5 text-xs">
                    <Plus size={13} /> Leerblok plannen
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="section-title">Mijn leerplan</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">Vink af wat klaar is. Conflicten met je rooster of blokkades worden gemarkeerd.</p>
          </div>
          {sessions.length > 0 && (
            <span className="text-[11px] text-slate-400">{sessions.filter((s) => s.done).length}/{sessions.length} afgerond</span>
          )}
        </div>

        {grouped.length === 0 ? (
          <div className="panel p-8 text-center">
            <BookOpenCheck size={26} className="mx-auto mb-3 text-slate-300 dark:text-white/20" />
            <p className="text-sm font-semibold text-slate-700 dark:text-white/80">Nog geen leerblokken</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-400">
              Gebruik “Automatisch plannen” voor een voorstel op basis van je echte rooster, of voeg zelf een blok toe.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {grouped.map(([date, items]) => {
              const minutes = items.reduce((sum, s) => sum + s.minutes, 0);
              const isToday = date === dayISO(now);
              return (
                <div key={date} className={`panel overflow-hidden ${isToday ? "border-accent/30" : ""}`}>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <CalendarDays size={14} className="text-accent" />
                      <p className="text-xs font-bold capitalize text-slate-700 dark:text-white/80">{dayLabel(date)}</p>
                      {isToday && <Pill tone="accent">Vandaag</Pill>}
                    </div>
                    <span className="mono text-[10px] text-slate-400">{minutes} min</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                    {items.map((session) => {
                      const conflicts = studyConflicts(session, appointments, state.blockedSlots);
                      return (
                        <div key={session.id} className="flex items-center gap-3 px-4 py-3">
                          <button
                            onClick={() => toggleStudySession(session.id)}
                            className={`shrink-0 transition ${session.done ? "text-emerald-400" : "text-slate-300 hover:text-accent dark:text-white/25"}`}
                            aria-label={session.done ? "Markeer als nog niet klaar" : "Markeer als klaar"}
                          >
                            {session.done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                          </button>
                          <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: data.subjects.find((s) => s.id === session.subjectId)?.color ?? "#64748b" }} />
                          <div className="min-w-0 flex-1">
                            <p className={`truncate text-xs font-semibold ${session.done ? "text-slate-400 line-through dark:text-white/35" : "text-slate-800 dark:text-white/85"}`}>
                              {session.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-slate-400">
                              <span className="mono">{session.start}–{session.end} · {session.minutes} min</span>
                              {session.subjectId && <SubjectBadge subjectId={session.subjectId} label={data.subjects.find((s) => s.id === session.subjectId)?.short} showDot={false} />}
                              {session.source === "auto" && <Pill tone="neutral">auto</Pill>}
                              {conflicts.length > 0 && (
                                <span className="flex items-center gap-1 text-amber-500" title={conflicts.join(", ")}>
                                  <AlertTriangle size={10} /> botst met {conflicts[0]}{conflicts.length > 1 ? ` +${conflicts.length - 1}` : ""}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button onClick={() => openEdit(session)} className="btn-ghost !p-1.5" aria-label="Leerblok aanpassen"><Pencil size={14} /></button>
                            <button
                              onClick={() => { removeStudySession(session.id); toast("Leerblok verwijderd", "info", session.title); }}
                              className="btn-ghost !p-1.5 text-rose-400" aria-label="Leerblok verwijderen"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(form)}
        onClose={() => { setForm(null); setEditingId(null); }}
        title={editingId ? "Leerblok aanpassen" : "Nieuw leerblok"}
        subtitle="Koppel je studie aan een echte toets uit je rooster"
      >
        {form && (
          <div className="space-y-4">
            <div>
              <label className="label">Toets</label>
              <select
                className="input"
                value={form.testId ?? ""}
                onChange={(event) => {
                  const target = targets.find((t) => t.testId === event.target.value);
                  setForm({
                    ...form,
                    testId: target?.testId,
                    subjectId: target?.subjectId || form.subjectId,
                    title: target ? `Voorbereiding ${target.subjectName}` : form.title,
                    date: target ? (target.daysUntilTest <= 1 ? dayISO(now) : dateBefore(target.start)) : form.date,
                  });
                }}
              >
                <option value="">Geen specifieke toets</option>
                {targets.map((target) => (
                  <option key={target.testId} value={target.testId}>
                    {target.subjectName} · {shortDate(target.start)} {timeLabel(target.start)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Wat ga je leren?</label>
              <input
                className="input"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Bijv. Hoofdstuk 4 doornemen en oefenvragen maken"
              />
            </div>

            <div>
              <label className="label">Vak</label>
              <select className="input" value={form.subjectId} onChange={(event) => setForm({ ...form, subjectId: event.target.value })}>
                {data.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </div>

            <div>
              <label className="label">Datum</label>
              <input type="date" className="input" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Van</label>
                <input type="time" className="input mono" value={form.start} onChange={(event) => setForm({ ...form, start: event.target.value })} />
              </div>
              <div>
                <label className="label">Tot</label>
                <input type="time" className="input mono" value={form.end} onChange={(event) => setForm({ ...form, end: event.target.value })} />
              </div>
            </div>

            {clockMinutes(form.end) > clockMinutes(form.start) && (
              <p className="rounded-lg bg-accent/[0.06] px-3 py-2 text-[11px] text-slate-500 dark:text-white/50">
                Dit blok duurt <strong className="mono text-slate-700 dark:text-white/80">{clockMinutes(form.end) - clockMinutes(form.start)} minuten</strong>
                {form.start && ` · ${clockLabel(clockMinutes(form.start))}–${clockLabel(clockMinutes(form.end))}`}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => { setForm(null); setEditingId(null); }}>Annuleren</button>
              <button className="btn-primary" onClick={save}>{editingId ? "Opslaan" : "Plannen"}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
