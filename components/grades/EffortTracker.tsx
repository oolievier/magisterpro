"use client";

import { useMemo } from "react";
import { Activity, Brain } from "lucide-react";
import { useApp } from "@/app/providers";
import { Pill } from "@/components/ui/Primitives";
import { formatGrade } from "@/lib/calculations/grades";
import { shortDate } from "@/lib/format";
import type { EffortLevel } from "@/lib/types";

const LEVELS: { value: EffortLevel; label: string; tone: "neutral" | "amber" | "blue" | "green" }[] = [
  { value: "geen", label: "Niet geleerd", tone: "neutral" },
  { value: "beetje", label: "Beetje", tone: "amber" },
  { value: "goed", label: "Goed", tone: "blue" },
  { value: "alles", label: "Alles gegeven", tone: "green" },
];

export function EffortTracker() {
  const { data, state, setEffort } = useApp();
  const grades = useMemo(() => [...data.grades].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40), [data.grades]);
  const bySubject = useMemo(() => {
    return data.subjects.map((subject) => {
      const items = grades.filter((g) => g.subjectId === subject.id && state.effortTags[g.id]);
      const perLevel = LEVELS.map((level) => {
        const values = items.filter((g) => state.effortTags[g.id] === level.value);
        const avg = values.length ? values.reduce((s, g) => s + g.value, 0) / values.length : null;
        return { ...level, count: values.length, avg };
      });
      return { subject, perLevel };
    }).filter((row) => row.perLevel.some((l) => l.count > 0));
  }, [data.subjects, grades, state.effortTags]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div className="panel p-4">
        <p className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-white/80"><Brain size={15} className="text-accent" /> Inspanning vs. resultaat per vak</p>
        {bySubject.map(({ subject, perLevel }) => (
          <div key={subject.id} className="mb-4 rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
            <p className="mb-2 text-xs font-semibold text-slate-800 dark:text-white/90">{subject.name}</p>
            <div className="grid grid-cols-2 gap-2">
              {perLevel.filter((l) => l.count > 0).map((level) => (
                <div key={level.value} className="rounded-lg bg-slate-50 p-2 dark:bg-white/[0.03]">
                  <Pill tone={level.tone}>{level.label}</Pill>
                  <p className="mono mt-1 text-sm font-bold text-slate-800 dark:text-white">{level.avg === null ? "—" : formatGrade(level.avg)} <span className="text-[9px] font-normal text-slate-400">· {level.count}×</span></p>
                </div>
              ))}
            </div>
          </div>
        ))}
        {bySubject.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Tag hieronder je eerste cijfers met je inspanning.</p>}
      </div>

      <div className="panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/[0.08]"><Activity size={15} className="text-accent" /><p className="text-xs font-bold text-slate-700 dark:text-white/80">Cijfers taggen</p></div>
        <div className="max-h-[520px] overflow-y-auto">
          {grades.map((g) => {
            const subject = data.subjects.find((s) => s.id === g.subjectId);
            return (
              <div key={g.id} className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-white/[0.05]">
                <span className="mono w-16 shrink-0 text-[10px] text-slate-400">{shortDate(g.date)}</span>
                <span className="min-w-[120px] flex-1 truncate text-[11px] text-slate-700 dark:text-white/80">{subject?.name ?? "Onbekend"} · {g.label}</span>
                <span className={`mono sensitive text-xs font-bold ${g.value >= 6 ? "text-emerald-400" : "text-rose-400"}`}>{formatGrade(g.value)}</span>
                <select className="input !w-auto !py-1 text-[10px]" value={state.effortTags[g.id] ?? ""} onChange={(e) => setEffort(g.id, e.target.value as EffortLevel)}>
                  <option value="">Geen tag</option>
                  {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            );
          })}
          {grades.length === 0 && <p className="p-6 text-center text-xs text-slate-400">Geen cijfers gevonden.</p>}
        </div>
      </div>
    </div>
  );
}
