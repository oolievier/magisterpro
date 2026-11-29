"use client";

import { useMemo, useState } from "react";
import { AlarmClock, MoonStar, Send } from "lucide-react";
import { useApp } from "@/app/providers";
import { toast } from "@/components/ui/Toaster";
import { publishAlarmSync } from "@/lib/alarm-sync";
import { dayISO, planSleepIn } from "@/lib/calculations/smart";
import { longDate } from "@/lib/format";

export function SleepInWidget() {
  const { appointments, now, state, setAlarm } = useApp();
  const [busy, setBusy] = useState(false);
  const plan = useMemo(
    () => planSleepIn(appointments, now, state.alarm.wakeMinutes, state.alarm.travelMinutes),
    [appointments, now, state.alarm.wakeMinutes, state.alarm.travelMinutes]
  );

  const publish = async () => {
    setBusy(true);
    const result = await publishAlarmSync(appointments, state.alarm);
    setBusy(false);
    toast(result ? "Wekker gepubliceerd" : "Geen wekkertijd beschikbaar", result ? "success" : "warning",
      result ? `${result.time} voor de eerste les van ${result.date}.` : "Geen lessen gevonden voor morgen.");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="rounded-xl bg-indigo-500/12 p-2 text-indigo-400"><MoonStar size={16} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Kan ik uitslapen?</p>
          <p className="text-[11px] text-slate-500 dark:text-white/45">{plan.mode === "avond" ? "Check voor morgen" : "Check vanmorgen"} · {longDate(plan.firstStart ?? new Date().toISOString())}</p>
        </div>
      </div>

      <div className="rounded-xl border border-accent/20 bg-accent/[0.05] p-4">
        <p className="mono text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{plan.alarm ?? "—"}</p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-white/50">{plan.reason}</p>
        {plan.latestWake && <p className="mono mt-2 text-[11px] text-accent">Uiterlijk opstaan: {plan.latestWake}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label><span className="label !mb-1">Opsta-marge</span><input type="number" min={0} max={180} className="input mono" value={state.alarm.wakeMinutes} onChange={(e) => setAlarm({ wakeMinutes: Number(e.target.value) })} /></label>
        <label><span className="label !mb-1">Reistijd</span><input type="number" min={0} max={180} className="input mono" value={state.alarm.travelMinutes} onChange={(e) => setAlarm({ travelMinutes: Number(e.target.value) })} /></label>
      </div>
      <button onClick={() => void publish()} disabled={busy} className="btn-secondary"><Send size={13} /> Wekker publiceren voor {dayISO(now) === plan.date ? "vandaag" : "morgen"}</button>
      <p className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-white/35"><AlarmClock size={11} /> Dezelfde privé-link als je agenda-feed; geen wachtwoord in de URL.</p>
    </div>
  );
}
