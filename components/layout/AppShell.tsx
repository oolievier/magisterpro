"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Keyboard } from "lucide-react";
import { useApp } from "@/app/providers";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { CommandPalette } from "./CommandPalette";
import { MobileTabBar, MobileMoreSheet } from "./MobileTabBar";
import { FocusDock } from "./FocusDock";
import { Toaster } from "@/components/ui/Toaster";
import { Modal } from "@/components/ui/Modal";
import { notifyCancellations } from "@/lib/native/notifications";

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "Cmd/Ctrl + K", label: "Command palette openen" },
  { keys: "/", label: "Zoeken" },
  { keys: "g d", label: "Naar Command Center" },
  { keys: "g c", label: "Naar Cijferstudio" },
  { keys: "g r", label: "Naar Rooster" },
  { keys: "j / k", label: "Omlaag / omhoog scrollen" },
  { keys: "Shift + P", label: "Privacy-modus aan/uit" },
  { keys: "?", label: "Deze lijst openen/sluiten" },
  { keys: "Esc", label: "Sluiten" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, appointments, setPrivacy } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const gPending = useRef(false);
  const gTimer = useRef(0);
  const privacyRef = useRef(state.privacyMode);
  privacyRef.current = state.privacyMode;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = Boolean(target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      const key = e.key.toLowerCase();

      if ((e.metaKey || e.ctrlKey) && key === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (e.key === "?" && !typing) {
        e.preventDefault();
        setHelpOpen((o) => !o);
        return;
      }
      if (e.shiftKey && !e.metaKey && !e.ctrlKey && key === "p" && !typing) {
        e.preventDefault();
        setPrivacy(!privacyRef.current);
        return;
      }
      if (e.key === "Escape") {
        gPending.current = false;
        return;
      }
      if (typing || paletteOpen || helpOpen || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "g") {
        gPending.current = true;
        window.clearTimeout(gTimer.current);
        gTimer.current = window.setTimeout(() => { gPending.current = false; }, 1500);
        return;
      }
      if (gPending.current) {
        const route = { d: "/dashboard", c: "/grades", r: "/schedule" }[key];
        gPending.current = false;
        window.clearTimeout(gTimer.current);
        if (route) {
          e.preventDefault();
          router.push(route);
        }
        return;
      }
      if (key === "j" || key === "k") {
        e.preventDefault();
        window.scrollBy({ top: key === "j" ? window.innerHeight * 0.45 : -window.innerHeight * 0.45, behavior: "smooth" });
      }
      if (e.key === "/" ) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => { window.removeEventListener("keydown", handler); window.clearTimeout(gTimer.current); };
  }, [paletteOpen, helpOpen, router, setPrivacy]);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    let disposed = false;
    const markNative = () => {
      document.documentElement.classList.add("native-app");
      document.documentElement.setAttribute("data-native-app", "true");
    };
    const win = window as Window & { Capacitor?: { isNativePlatform?: () => boolean } };
    if (win.Capacitor?.isNativePlatform?.()) markNative();
    else {
      void import("@capacitor/core")
        .then(({ Capacitor }) => { if (!disposed && Capacitor.isNativePlatform()) markNative(); })
        .catch(() => {});
    }
    return () => {
      disposed = true;
      document.documentElement.classList.remove("native-app");
      document.documentElement.removeAttribute("data-native-app");
    };
  }, []);

  useEffect(() => {
    if (!appointments.length) return;
    const timer = window.setTimeout(() => { void notifyCancellations(appointments); }, 1500);
    return () => window.clearTimeout(timer);
  }, [appointments]);

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className={`transition-[padding] duration-300 ${state.sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"}`}>
        <Topbar onSearch={() => setPaletteOpen(true)} onHelp={() => setHelpOpen(true)} />
        {/* Geen AnimatePresence mode="wait": bij client-side navigatie bleef
            de oude pagina staan tot de exit-animatie klaar was, waardoor je op
            rooster soms niets zag tot een harde herlading. De nieuwe pagina
            mount direct en krijgt alleen een korte enter-animatie via CSS. */}
        <main
          key={pathname}
          className="page-enter mx-auto w-full max-w-[1600px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12"
        >
          {children}
        </main>
      </div>
      <MobileTabBar onMore={() => setMoreOpen(true)} />
      <MobileMoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Sneltoetsen" subtitle="Vim-achtige navigatie en power-user acties.">
        <div className="space-y-2">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 dark:border-white/[0.08]">
              <span className="text-xs text-slate-700 dark:text-white/75">{s.label}</span>
              <kbd className="mono shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-white/50">{s.keys}</kbd>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 text-[11px] text-slate-400 dark:text-white/35"><Keyboard size={13} /> Sneltoetsen werken niet terwijl je in een invoerveld typt.</p>
      </Modal>
      <FocusDock />
      <Toaster />
    </div>
  );
}
