"use client";

import { useMemo } from "react";
import { Clock3, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/app/providers";
import { ProgressBar } from "@/components/ui/Primitives";
import { attendanceSummary } from "@/lib/calculations/smart";

export function AttendanceCounterWidget() {
  const { data, now } = useApp();
  const summary = useMemo(() => attendanceSummary(data.absences, now), [data.absences, now]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="rounded-xl bg-amber-500/12 p-2 text-amber-400"><ShieldAlert size={16} /></span>
        <div><p className="text-sm font-bold text-slate-900 dark:text-white">Aanwezigheid</p><p className="text-[11px] text-slate-500 dark:text-white/45">Rolling 4 weken · grens van 16 uur.</p></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
          <p className="mono text-2xl font-bold text-amber-400">{summary.late}<span className="ml-1 text-[10px] font-medium text-slate-400">× te laat</span></p>
          <p className="mono mt-1 text-[10px] text-slate-400">{summary.lateHours.toFixed(1)} uur</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
          <p className="mono text-2xl font-bold text-rose-400">{summary.unauthorized}<span className="ml-1 text-[10px] font-medium text-slate-400">× ongeoorloofd</span></p>
          <p className="mono mt-1 text-[10px] text-slate-400">{summary.unauthorizedHours.toFixed(1)} uur</p>
        </div>
      </div>
      <ProgressBar value={summary.percentage} color={summary.percentage > 75 ? "#f43f5e" : "#f59e0b"} label="Van 16 uur" />
      <p className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-white/35"><Clock3 size={11} /> {summary.totalHours.toFixed(1)} van 16 uur · telling op basis van echte afwezigheden.</p>
      <Link href="/attendance" className="text-[11px] font-semibold text-accent">Volledig overzicht →</Link>
    </div>
  );
}
