"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, CalendarRange, Coffee, Flame, GraduationCap, LayoutGrid,
  ShieldCheck, Sparkles, Target, Timer,
} from "lucide-react";
import { useApp } from "@/app/providers";
import { LiveLessonTracker } from "@/components/dashboard/LiveLessonTracker";
import { ActionRadar } from "@/components/dashboard/ActionRadar";
import { GradeImpactFeed } from "@/components/dashboard/GradeImpactFeed";
import { TodayChecklist } from "@/components/dashboard/TodayChecklist";
import { AttendanceCounterWidget } from "@/components/dashboard/AttendanceCounterWidget";
import { DashboardCustomizer } from "@/components/dashboard/DashboardCustomizer";
import { ErrandGapWidget } from "@/components/dashboard/ErrandGapWidget";
import { ImpactRadarWidget } from "@/components/dashboard/ImpactRadarWidget";
import { PackingListWidget } from "@/components/dashboard/PackingListWidget";
import { ScratchpadWidget } from "@/components/dashboard/ScratchpadWidget";
import { SleepInWidget } from "@/components/dashboard/SleepInWidget";
import { WidgetWrapper } from "@/components/dashboard/WidgetWrapper";
import { StatCard, Pill, ProgressBar } from "@/components/ui/Primitives";
import { examCheck, weightedAverage, formatGrade, gradesForMainAverage, isExamYear } from "@/lib/calculations/grades";
import { findFreeGaps, suggestForGap } from "@/lib/calculations/planner";
import { WIDGET_BY_ID } from "@/lib/dashboard-widgets";
import { timeLabel } from "@/lib/format";
import type { DashboardWidgetId } from "@/lib/types";

export default function DashboardPage() {
  const { data, now, state, appointments, setDashboard } = useApp();
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const check = examCheck(data.subjects, data.grades, state.connection.level);
  const examYear = isExamYear(state.connection.level);
  const overall = weightedAverage(gradesForMainAverage(data.grades, state.connection.level));
  const weekTraffic = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(now); d.setDate(now.getDate() - now.getDay() + (i + 6) % 7 + ((i + 6) % 7 === 0 ? -7 : 0));
    const iso = d.toISOString().slice(0, 10);
    const appts = appointments.filter((a) => a.start.slice(0, 10) === iso && !a.cancelled);
    return { iso, label: d.toLocaleDateString("nl-NL", { weekday: "short" }).replace(".", ""), count: appts.length };
  });
  const gaps = findFreeGaps(appointments.filter((a) => a.start.slice(0, 10) === now.toISOString().slice(0, 10)));
  const suggestion = gaps[0] ? suggestForGap(gaps[0], data.homework, data.grades, data.subjects, state.connection.level) : null;
  const studyMinutes = state.focusSessions.reduce((s, f) => s + f.minutes, 0);
  const greet = now.getHours() < 12 ? "Goedemorgen" : now.getHours() < 18 ? "Goedemiddag" : "Goedenavond";

  const visible: DashboardWidgetId[] = [
    ...state.dashboard.order.filter((id) => state.dashboard.enabled.includes(id)),
    ...state.dashboard.enabled.filter((id) => !state.dashboard.order.includes(id)),
  ];

  const statsWidget = (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label={examYear ? "Algemeen gemiddelde" : "Voortgangsgemiddelde"} value={formatGrade(overall)} hint={examYear ? "SE en voortgang samen" : "SE staat apart"} icon={GraduationCap} delay={0.02} sensitive />
      <StatCard label={examYear ? "Slaagstatus" : "Tussenstand"} value={check.label} hint={check.hasData ? `${check.deficitPoints} tekort · ${check.compensationPoints} compensatie` : "wacht op echte cijfers"} icon={ShieldCheck}
        tone={!check.hasData ? "accent" : check.status === "op-koers" ? "emerald" : check.status === "aandacht" ? "amber" : "rose"} delay={0.05} />
      <StatCard label="Studie-XP" value={`${studyMinutes}`} suffix="min" hint={`${Math.floor(studyMinutes / 120) + 1} level · ${new Set(state.focusSessions.map((f) => f.completedAt.slice(0, 10))).size} dagen streak`} icon={Flame} tone="amber" delay={0.08} />
      <StatCard label="Eerstvolgende les" value={appointments.find((a) => new Date(a.start) > now) ? timeLabel(appointments.find((a) => new Date(a.start) > now)!.start) : "—"} hint={`${appointments.filter((a) => a.start.slice(0, 10) === now.toISOString().slice(0, 10)).length} lessen vandaag`} icon={CalendarRange} tone="blue" delay={0.11} />
    </div>
  );

  const gapWidget = (
    <div>
      {suggestion && gaps[0] ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-accent/20 bg-accent/[0.04] p-5 sm:flex-row sm:items-center">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent"><Coffee size={20} /></span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2"><p className="text-xs font-bold uppercase tracking-wider text-accent">{gaps[0].minutes >= 45 ? "Tussenuur-optimizer" : "Pauze-optimizer"}</p><Pill tone="accent">{gaps[0].minutes} min {gaps[0].minutes >= 45 ? "vrij" : "pauze"}</Pill></div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{suggestion.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-white/50">{suggestion.reason}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/schedule" className="btn-secondary">Bekijk rooster</Link>
            <button onClick={() => window.dispatchEvent(new CustomEvent("magisterpro:focus", { detail: { subjectId: suggestion.subjectId } }))} className="btn-primary"><Timer size={15} /> Start focus</button>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-white/10">Geen tussenuur gevonden in het rooster van vandaag.</p>
      )}
    </div>
  );

  const weekWidget = (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-1.5">
        {weekTraffic.map((d, i) => (
          <Link key={d.iso + i} href="/schedule" className="group flex flex-1 flex-col items-center gap-2">
            <div className="flex h-20 w-full items-end justify-center rounded-lg bg-slate-100 dark:bg-white/[0.04]">
              <motion.div initial={{ height: 0 }} animate={{ height: `${Math.min(100, d.count * 12)}%` }} transition={{ delay: i * 0.04 }}
                className={`w-2/3 rounded-md transition group-hover:brightness-110 ${i === (new Date().getDay() + 6) % 7 ? "bg-accent" : "bg-accent/35"}`} />
            </div>
            <span className="mono text-[10px] font-bold text-slate-500 dark:text-white/50">{d.count}</span>
            <span className="text-[10px] font-medium uppercase text-slate-400 dark:text-white/30">{d.label}</span>
          </Link>
        ))}
      </div>
      <div className="divider" />
      <div className="flex items-center justify-between text-xs"><span className="text-slate-500 dark:text-white/45">Gemiddelde op koers</span><span className="mono font-bold text-emerald-400">{check.label}</span></div>
      <ProgressBar value={Math.min(100, overall * 10)} color={overall >= 6 ? "#10b981" : "#f43f5e"} />
      <Link href="/grades" className="flex items-center gap-1.5 text-[11px] font-semibold text-accent"><Target size={13} /> Bekijk slaag/zak-simulator <ArrowRight size={12} /></Link>
    </div>
  );

  const CONTENT: Record<DashboardWidgetId, { node: ReactNode; bare: boolean }> = {
    stats: { node: statsWidget, bare: true },
    live: { node: <LiveLessonTracker />, bare: true },
    radar: { node: <ActionRadar />, bare: true },
    errand: { node: <ErrandGapWidget />, bare: false },
    sleep: { node: <SleepInWidget />, bare: false },
    gap: { node: gapWidget, bare: false },
    gradeImpact: { node: <GradeImpactFeed />, bare: true },
    today: { node: <TodayChecklist />, bare: true },
    packing: { node: <PackingListWidget />, bare: false },
    week: { node: weekWidget, bare: false },
    impact: { node: <ImpactRadarWidget />, bare: false },
    attendance: { node: <AttendanceCounterWidget />, bare: false },
    scratchpad: { node: <ScratchpadWidget />, bare: false },
  };

  const move = (id: DashboardWidgetId, direction: -1 | 1) => {
    const order = [...state.dashboard.order];
    const i = order.indexOf(id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setDashboard({ ...state.dashboard, order });
  };
  const reorder = (source: string, target: DashboardWidgetId) => {
    const order = [...state.dashboard.order];
    const from = order.indexOf(source as DashboardWidgetId);
    const to = order.indexOf(target);
    if (from < 0 || to < 0 || from === to) return;
    order.splice(to, 0, ...order.splice(from, 1));
    setDashboard({ ...state.dashboard, order });
  };

  return (
    <div className="space-y-7">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-medium text-accent"><Sparkles size={13} /> {greet}, {state.connection.name.split(" ")[0]}</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Command Center</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-white/45">Alles wat er vandaag toe doet — in één oogopslag.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCustomizeOpen(true)} className="btn-secondary"><LayoutGrid size={15} /> Widgets aanpassen</button>
          <Link href="/grades" className="btn-secondary"><GraduationCap size={15} /> Cijferstudio</Link>
          <Link href="/pta" className="btn-primary"><ShieldCheck size={15} /> Slaagcheck <ArrowRight size={14} /></Link>
        </div>
      </motion.div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        {visible.map((id) => {
          const meta = WIDGET_BY_ID[id];
          const { node, bare } = CONTENT[id];
          const index = state.dashboard.order.indexOf(id);
          return (
            <WidgetWrapper key={id} id={id} label={meta?.label ?? id} index={index} total={state.dashboard.order.length}
              wide={meta?.wide}
              bare={bare}
              onMove={(direction) => move(id, direction)}
              onHide={() => setDashboard({ ...state.dashboard, enabled: state.dashboard.enabled.filter((x) => x !== id) })}
              onReorder={(source) => reorder(source, id)}
            >
              {node}
            </WidgetWrapper>
          );
        })}
      </div>

      {visible.length === 0 && (
        <div className="panel p-8 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-white/80">Geen widgets zichtbaar.</p>
          <button onClick={() => setCustomizeOpen(true)} className="btn-primary mt-3"><LayoutGrid size={14} /> Widgets inschakelen</button>
        </div>
      )}

      <DashboardCustomizer open={customizeOpen} onClose={() => setCustomizeOpen(false)} />
    </div>
  );
}
