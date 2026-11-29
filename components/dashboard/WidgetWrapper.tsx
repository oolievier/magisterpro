"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, EyeOff, GripVertical } from "lucide-react";

export function WidgetWrapper({
  id, label, index, total, onMove, onHide, onReorder, children, wide, bare,
}: {
  id: string;
  label: string;
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
  onHide: () => void;
  onReorder: (source: string) => void;
  children: ReactNode;
  wide?: boolean;
  /** Voor bestaande widgets die hun eigen panel+navigatiekop hebben. */
  bare?: boolean;
}) {
  const [dropTarget, setDropTarget] = useState(false);
  const controls = (
    <div className="flex items-center gap-0.5">
      <button
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/magisterpro-widget", id)}
        className="cursor-grab rounded-md p-1 text-slate-300 transition hover:bg-white/5 hover:text-accent active:cursor-grabbing dark:text-white/25"
        title={`Sleep ${label} om te herordenen`}
        aria-label={`Sleep ${label}`}
      >
        <GripVertical size={14} />
      </button>
      <button onClick={() => onMove(-1)} disabled={index === 0} className="rounded-md p-1 text-slate-400 transition hover:bg-white/5 hover:text-accent disabled:opacity-25" title="Omhoog" aria-label="Omhoog"><ArrowUp size={13} /></button>
      <button onClick={() => onMove(1)} disabled={index === total - 1} className="rounded-md p-1 text-slate-400 transition hover:bg-white/5 hover:text-accent disabled:opacity-25" title="Omlaag" aria-label="Omlaag"><ArrowDown size={13} /></button>
      <button onClick={onHide} className="rounded-md p-1 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400" title="Verberg widget" aria-label="Verberg widget"><EyeOff size={13} /></button>
    </div>
  );
  const dropProps = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDropTarget(true); },
    onDragLeave: () => setDropTarget(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDropTarget(false);
      const source = e.dataTransfer.getData("text/magisterpro-widget");
      if (source && source !== id) onReorder(source);
    },
  };

  if (bare) {
    return (
      <div className={`${wide ? "xl:col-span-2" : ""} ${dropTarget ? "rounded-2xl ring-2 ring-accent/60" : ""}`} {...dropProps}>
        <div className="mb-2 flex items-center justify-end gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-white/30">
          <span>{label}</span>{controls}
        </div>
        {children}
      </div>
    );
  }

  return (
    <section className={`panel relative transition-shadow ${wide ? "xl:col-span-2" : ""} ${dropTarget ? "ring-2 ring-accent/60" : ""}`} {...dropProps}>
      <div className="flex items-center gap-2 border-b border-slate-200/70 px-4 py-2 dark:border-white/[0.06]">
        <p className="min-w-0 flex-1 truncate text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-white/35">{label}</p>
        {controls}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
