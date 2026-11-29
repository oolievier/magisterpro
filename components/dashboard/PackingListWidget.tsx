"use client";

import { useMemo, useState } from "react";
import { Backpack, Check, Plus, Settings2, X } from "lucide-react";
import { useApp } from "@/app/providers";
import { Pill } from "@/components/ui/Primitives";
import { packingForDate, tomorrowISO } from "@/lib/calculations/smart";
import { shortDate } from "@/lib/format";

export function PackingListWidget() {
  const { appointments, data, state, togglePacked, addPackingExtra, setSubjectSupplies } = useApp();
  const homework = data.homework;
  const date = tomorrowISO();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [supplyDraft, setSupplyDraft] = useState("");
  const items = useMemo(
    () => packingForDate(date, appointments, homework, data.subjects, state.subjectSupplies, state.packingExtras[date] ?? []),
    [date, appointments, homework, data.subjects, state.subjectSupplies, state.packingExtras]
  );
  const checked = state.packingChecked[date] ?? [];
  const subjectsForTomorrow = data.subjects.filter((s) => appointments.some((a) => a.start.slice(0, 10) === date && a.subjectId === s.id));

  const add = () => {
    if (!draft.trim()) return;
    addPackingExtra(date, draft.trim());
    setDraft("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-xl bg-emerald-500/12 p-2 text-emerald-400"><Backpack size={16} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Paklijst voor morgen</p>
          <p className="text-[11px] text-slate-500 dark:text-white/45">{shortDate(date)} · {items.length} spullen uit rooster & huiswerk</p>
        </div>
        <Pill tone="accent">{checked.filter((k) => items.some((i) => i.key === k)).length}/{items.length}</Pill>
      </div>

      <div className="space-y-1.5">
        {items.map((item) => {
          const done = checked.includes(item.key);
          return (
            <div key={item.key} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition ${done ? "border-emerald-400/25 bg-emerald-400/[0.06]" : "border-slate-200 dark:border-white/[0.08]"}`}>
              <button onClick={() => togglePacked(date, item.key)} className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${done ? "border-emerald-400 bg-emerald-400 text-white" : "border-slate-300 dark:border-white/25"}`} aria-label={done ? "Afvinken ongedaan maken" : "Afvinken"}>
                {done && <Check size={11} />}
              </button>
              <span className={`min-w-0 flex-1 truncate text-xs ${done ? "text-slate-400 line-through" : "text-slate-700 dark:text-white/80"}`}>{item.label}</span>
              {item.source === "huiswerk" && <Pill tone="amber">Uit huiswerk</Pill>}
            </div>
          );
        })}
        {items.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-[11px] text-slate-400 dark:border-white/10">Geen spullen herkend. Voeg iets handmatig toe of stel vaste vakspullen in.</p>}
      </div>

      <div className="flex gap-2">
        <input className="input mono flex-1" placeholder="Extra spul toevoegen…" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <button onClick={add} className="btn-secondary"><Plus size={13} /> Toevoegen</button>
      </div>

      <div className="border-t border-slate-200 pt-3 dark:border-white/[0.08]">
        <button onClick={() => setEditing(editing ? null : (subjectsForTomorrow[0]?.id ?? null))} className="btn-ghost !px-0 text-[11px]"><Settings2 size={13} /> Vaste spullen per vak</button>
        {editing && (
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {subjectsForTomorrow.map((s) => (
                <button key={s.id} onClick={() => { setEditing(s.id); setSupplyDraft(""); }} className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${editing === s.id ? "border-accent bg-accent/10 text-accent" : "border-slate-200 text-slate-500 dark:border-white/10 dark:text-white/45"}`}>{s.short || s.name}</button>
              ))}
            </div>
            {(state.subjectSupplies[editing] ?? []).map((item) => (
              <span key={item} className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-[10px] text-white/70">
                {item}
                <button onClick={() => setSubjectSupplies(editing, (state.subjectSupplies[editing] ?? []).filter((x) => x !== item))} aria-label={`Verwijder ${item}`}><X size={10} /></button>
              </span>
            ))}
            <div className="flex gap-2">
              <input className="input mono flex-1" placeholder="Bijv. Binas, rekenmachine" value={supplyDraft} onChange={(e) => setSupplyDraft(e.target.value)} onKeyDown={(e) => {
                if (e.key === "Enter" && supplyDraft.trim()) { setSubjectSupplies(editing, [...(state.subjectSupplies[editing] ?? []), supplyDraft.trim()]); setSupplyDraft(""); }
              }} />
              <button onClick={() => { if (supplyDraft.trim()) { setSubjectSupplies(editing, [...(state.subjectSupplies[editing] ?? []), supplyDraft.trim()]); setSupplyDraft(""); } }} className="btn-secondary"><Plus size={13} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
