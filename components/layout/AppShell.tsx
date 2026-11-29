"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/app/providers";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { CommandPalette } from "./CommandPalette";
import { MobileTabBar, MobileMoreSheet } from "./MobileTabBar";
import { FocusDock } from "./FocusDock";
import { Toaster } from "@/components/ui/Toaster";
import { notifyCancellations } from "@/lib/native/notifications";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, appointments } = useApp();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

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
        <Topbar onSearch={() => setPaletteOpen(true)} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[1600px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
      <MobileTabBar onMore={() => setMoreOpen(true)} />
      <MobileMoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <FocusDock />
      <Toaster />
    </div>
  );
}
