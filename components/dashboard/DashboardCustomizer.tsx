"use client";

import { ArrowDown, ArrowUp, Check, LayoutGrid, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PRESETS, WIDGETS } from "@/lib/dashboard-widgets";
import { useApp } from "@/app/providers";
import { toast } from "@/components/ui/Toaster";
import type { DashboardWidgetId } from "@/lib/types";

export function DashboardCustomizer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setDashboard } = useApp();
  const prefs = state.dashboard;
  const toggle = (id: DashboardWidgetId) => {
    const enabled = prefs.enabled.includes(id) ? prefs.enabled.filter((x) => x !== id) : [...prefs.enabled, id];
    setDashboard({ ...prefs, enabled });
  };
  const move = (id: DashboardWidgetId, direction: -1 | 1) => {
    const order = [...prefs.order];
    const i = order.indexOf(id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setDashboard({ ...prefs, order });
  };

  return (
    <Modal open={open} onClose={onClose} title="Dashboard & Functies aanpassen" subtitle="Kies je widgets, sleep ze in de gewenste volgorde of gebruik een preset." wide>
      <div className="mb-5 grid gap-2 sm:grid-cols-2">
        {PRESETS.map((preset) => (
          <button key={preset.id} onClick={() => { setDashboard(preset.prefs); toast("Preset toegepast", "success", preset.label); }}
            className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-left transition hover:border-accent/50 hover:bg-accent/[0.04] dark:border-white/[0.08]">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-accent" />
            <span><span className="block text-xs font-bold text-slate-800 dark:text-white/90">{preset.label}</span><span className="mt-0.5 block text-[11px] text-slate-500 dark:text-white/45">{preset.description}</span></span>
          </button>
        ))}
      </div>

      <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400"><LayoutGrid size={13} /> Widgets</div>
      <div className="space-y-2">
        {WIDGETS.map((widget) => {
          const active = prefs.enabled.includes(widget.id);
          const order = prefs.order.indexOf(widget.id);
          return (
            <div key={widget.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-white/[0.08]">
              <button onClick={() => toggle(widget.id)} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${active ? "border-accent bg-accent text-white" : "border-slate-300 dark:border-white/20"}`} aria-label={active ? `Verberg ${widget.label}` : `Toon ${widget.label}`}>
                {active && <Check size={12} />}
              </button>
              <div className="min-w-[160px] flex-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-white/90">{widget.label}</p>
                <p className="text-[10px] text-slate-400 dark:text-white/35">{widget.description}</p>
              </div>
              <span className="mono text-[10px] text-slate-400">#{order + 1}</span>
              <button onClick={() => move(widget.id, -1)} className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-accent" aria-label={`${widget.label} omhoog`}><ArrowUp size={13} /></button>
              <button onClick={() => move(widget.id, 1)} className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-accent" aria-label={`${widget.label} omlaag`}><ArrowDown size={13} /></button>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[11px] text-slate-400 dark:text-white/35">Wijzigingen worden direct opgeslagen op dit apparaat. Je kunt widgets ook op het dashboard zelf slepen of verbergen.</p>
    </Modal>
  );
}
