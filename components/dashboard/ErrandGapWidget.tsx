"use client";

import { useMemo, useState } from "react";
import { Bike, Footprints, MapPin, ShoppingBag, Timer } from "lucide-react";
import { useApp } from "@/app/providers";
import { Pill } from "@/components/ui/Primitives";
import { findFreeGaps } from "@/lib/calculations/planner";
import { clock, dayISO, planErrand, schoolLocationLabel } from "@/lib/calculations/smart";
import { timeLabel } from "@/lib/format";

export function ErrandGapWidget() {
  const { appointments, now, state, patch, setAlarm } = useApp();
  const [needed, setNeeded] = useState(15);
  const [travel, setTravel] = useState(8);
  const gaps = useMemo(
    () => findFreeGaps(appointments.filter((a) => a.start.slice(0, 10) === dayISO(now))),
    [appointments, now]
  );
  const plan = useMemo(
    () => planErrand(gaps, needed, travel, state.errandLocation, state.alarm.schoolAddress, now),
    [gaps, needed, travel, state.errandLocation, state.alarm.schoolAddress, now]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-xl bg-amber-500/12 p-2 text-amber-400"><ShoppingBag size={16} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Kan ik naar de appie?</p>
          <p className="text-[11px] text-slate-500 dark:text-white/45">Berekend uit je echte tussenuur van vandaag.</p>
        </div>
        <Pill tone={plan.possible ? "green" : "amber"}>{plan.possible ? "Haalbaar" : "Niet haalbaar"}</Pill>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
          <span className="label !mb-1">Tijd in de winkel</span>
          <div className="flex items-center gap-2"><Timer size={14} className="text-accent" /><input type="number" min={0} max={120} className="input mono !w-20" value={needed} onChange={(e) => setNeeded(Number(e.target.value))} /><span className="text-[11px] text-slate-400">min</span></div>
        </label>
        <label className="rounded-xl border border-slate-200 p-3 dark:border-white/[0.08]">
          <span className="label !mb-1">Reistijd enkele reis</span>
          <div className="flex items-center gap-2"><Bike size={14} className="text-accent" /><input type="number" min={0} max={120} className="input mono !w-20" value={travel} onChange={(e) => setTravel(Number(e.target.value))} /><span className="text-[11px] text-slate-400">min</span></div>
        </label>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="label !mb-1">Waar zit je op school?</span>
          <input className="input mono" placeholder="Bijv. lokaal 204 / gebouw B" value={state.errandLocation}
            onChange={(e) => patch({ errandLocation: e.target.value })} />
        </label>
        <label className="block">
          <span className="label !mb-1">Schooladres voor de route (optioneel)</span>
          <input className="input mono" placeholder="Straat + plaats" value={state.alarm.schoolAddress}
            onChange={(e) => setAlarm({ schoolAddress: e.target.value })} />
        </label>
      </div>

      {plan.gap ? (
        <>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs dark:border-white/[0.08] dark:bg-white/[0.02]">
            <p className="flex items-center gap-2 font-semibold text-slate-800 dark:text-white/90">
              <MapPin size={13} className="text-accent" /> {schoolLocationLabel(state.errandLocation || plan.location)}
            </p>
            <p className="mono mt-1 text-[11px] text-slate-500 dark:text-white/50">
              Tussenuur {timeLabel(plan.gap.start)}–{timeLabel(plan.gap.end)} · {plan.gap.minutes} min · {plan.totalNeeded} min nodig
            </p>
            <p className={`mt-1 text-[11px] font-semibold ${plan.spare >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {plan.spare >= 0 ? `${plan.spare} min over` : `${Math.abs(plan.spare)} min tekort`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={plan.links.googleWalk} target="_blank" rel="noreferrer" className="btn-secondary"><Footprints size={13} /> Google · lopen</a>
            <a href={plan.links.googleBike} target="_blank" rel="noreferrer" className="btn-secondary"><Bike size={13} /> Google · fiets</a>
            <a href={plan.links.appleWalk} target="_blank" rel="noreferrer" className="btn-secondary">Apple Maps · lopen</a>
            <a href={plan.links.appleBike} target="_blank" rel="noreferrer" className="btn-secondary">Apple Maps · fiets</a>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-white/35">De reistijd is jouw eigen schatting; de links openen de route vanaf jouw opgave of de lokaalcode uit het rooster naar een Albert Heijn.</p>
        </>
      ) : (
        <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-white/[0.08]">Geen tussenuur gevonden in het rooster van vandaag ({clock(now)}).</p>
      )}
    </div>
  );
}
