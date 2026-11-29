"use client";

import { NotebookPen, Send } from "lucide-react";
import { useApp } from "@/app/providers";
import { toast } from "@/components/ui/Toaster";
import { tomorrowISO } from "@/lib/calculations/smart";

export function ScratchpadWidget() {
  const { state, setScratchpad, addPackingExtra } = useApp();
  const lines = state.scratchpad.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1] ?? "";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="rounded-xl bg-violet-500/12 p-2 text-violet-400"><NotebookPen size={16} /></span>
        <div><p className="text-sm font-bold text-slate-900 dark:text-white">Snelle kladblok</p><p className="text-[11px] text-slate-500 dark:text-white/45">Automatisch bewaard op dit apparaat.</p></div>
      </div>
      <textarea
        className="input mono min-h-[110px] w-full resize-y text-[11px] leading-relaxed"
        placeholder="Aantekeningen tijdens de les…"
        value={state.scratchpad}
        onChange={(e) => setScratchpad(e.target.value)}
      />
      <button
        disabled={!last}
        onClick={() => { addPackingExtra(tomorrowISO(), last); toast("Toegevoegd aan paklijst", "success", last); }}
        className="btn-secondary disabled:opacity-40"
      >
        <Send size={13} /> Laatste regel naar paklijst morgen
      </button>
      <p className="truncate text-[10px] text-slate-400 dark:text-white/35">{last ? `Laatste regel: ${last}` : "Nog geen regels geschreven."}</p>
    </div>
  );
}
