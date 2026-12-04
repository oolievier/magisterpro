"use client";

import { useMemo } from "react";
import { Crosshair, TrendingDown, TrendingUp } from "lucide-react";
import { useApp } from "@/app/providers";
import { Pill } from "@/components/ui/Primitives";
import { impactRadar } from "@/lib/calculations/smart";
import { shortDate } from "@/lib/format";
import { formatGrade } from "@/lib/calculations/grades";

export function ImpactRadarWidget() {
  const { appointments, data, now, state } = useApp();
  const homework = data.homework;
  const items = useMemo(
    () => impactRadar(appointments, homework, data.grades, data.ptaColumns, data.subjects, now, 21, state.connection.level),
    [appointments, homework, data.grades, data.ptaColumns, data.subjects, now, state.connection.level]
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="rounded-xl bg-rose-500/12 p-2 text-rose-400"><Crosshair size={16} /></span>
        <div><p className="text-sm font-bold text-slate-900 dark:text-white">Weging- & impact-radar</p><p className="text-[11px] text-slate-500 dark:text-white/45">Aankomende toetsen, gesorteerd op effect op je gemiddelde.</p></div>
      </div>
      {items.slice(0, 6).map((item) => (
        <div key={item.id} className="rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800 dark:text-white/90">{item.title}</p>
            <Pill tone="accent">{item.subject}</Pill>
            <span className="mono text-[10px] text-slate-400">{shortDate(item.date)} · {item.weight}×</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div><p className="mono sensitive text-sm font-bold text-slate-800 dark:text-white">{formatGrade(item.average)}</p><p className="text-[9px] uppercase text-slate-400">nu{item.estimated ? " (schatting)" : ""}</p></div>
            <div><p className="mono sensitive flex items-center justify-center gap-1 text-sm font-bold text-rose-400"><TrendingDown size={12} />{formatGrade(item.afterFive)}</p><p className="text-[9px] text-slate-400">bij 5,0 ({item.deltaFive >= 0 ? "+" : ""}{item.deltaFive.toFixed(2)})</p></div>
            <div><p className="mono sensitive flex items-center justify-center gap-1 text-sm font-bold text-emerald-400"><TrendingUp size={12} />{formatGrade(item.afterEight)}</p><p className="text-[9px] text-slate-400">bij 8,0 (+{item.deltaEight.toFixed(2)})</p></div>
          </div>
        </div>
      ))}
      {items.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-[11px] text-slate-400 dark:border-white/10">Geen toetsen gevonden in de komende 21 dagen.</p>}
    </div>
  );
}
