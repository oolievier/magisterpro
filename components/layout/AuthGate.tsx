"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AlertTriangle, Loader2, RotateCw, Settings2, ExternalLink, X } from "lucide-react";
import { useApp } from "@/app/providers";
import { openMagister } from "@/lib/extension";

/** Blokkeert de app totdat er een echte schoolkoppeling is: Magister óf Zermelo. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { mounted, state, loadError, lastSync, refresh, data } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const connected = Boolean(state.connection.magisterToken || state.connection.zermeloToken);
  const allowSettings = pathname === "/settings";
  const hasData = data.subjects.length > 0 || data.appointments.length > 0 || data.choiceGroups.length > 0;
  // De app nooit meer blokkeren: modules tonen zelf hun lege staat en blijven
  // navigeerbaar, ook als een school-API even faalt.
  const waiting = connected && !allowSettings && !loadError && !lastSync && !hasData;
  const showError = connected && !allowSettings && Boolean(loadError) && !errorDismissed;
  const hasMagister = Boolean(state.connection.magisterToken);

  useEffect(() => { setErrorDismissed(false); }, [loadError]);

  useEffect(() => {
    if (mounted && !connected) router.replace("/login");
  }, [mounted, connected, router]);

  if (!connected) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0a0a0f] text-white">
        <Loader2 className="animate-spin text-indigo-400" size={28} />
        <p className="text-xs tracking-[0.2em] text-white/45">Je wordt doorgestuurd naar de school-login…</p>
      </div>
    );
  }

  const retry = () => {
    // Geef de extensie eerst de kans om een verse sessie aan te bieden.
    if (hasMagister) window.dispatchEvent(new Event("magisterpro:request-extension-session"));
    void refresh();
  };

  return (
    <>
      {(showError || waiting) && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-3">
          {showError && (
            <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-rose-500/40 bg-[#180d14]/95 px-3 py-2.5 text-white shadow-[0_18px_50px_-20px_rgba(244,63,94,0.7)] backdrop-blur">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
                <AlertTriangle size={16} />
              </span>
              <div className="min-w-[180px] flex-1">
                <p className="text-xs font-bold text-rose-100">Schoolgegevens konden niet worden geladen</p>
                <p className="mt-0.5 text-[11px] leading-snug text-white/55">{loadError}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={retry} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/30">
                  <RotateCw size={12} /> Opnieuw
                </button>
                {hasMagister && (
                  <button onClick={() => openMagister(state.connection.magisterSchool)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10">
                    <ExternalLink size={12} /> Magister
                  </button>
                )}
                <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10">
                  <Settings2 size={12} /> Instellingen
                </Link>
                <button onClick={() => setErrorDismissed(true)} aria-label="Melding sluiten" className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white">
                  <X size={13} />
                </button>
              </div>
            </div>
          )}
          {waiting && (
            <div className="pointer-events-none flex items-center gap-2 rounded-full border border-white/10 bg-[#101019]/90 px-3 py-1.5 text-[11px] text-white/70 shadow-lg backdrop-blur">
              <Loader2 className="animate-spin text-indigo-400" size={13} />
              Live schoolgegevens worden geladen…
            </div>
          )}
        </div>
      )}
      {children}
    </>
  );
}
