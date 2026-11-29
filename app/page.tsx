"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useApp } from "@/app/providers";

/** `/` is het startpunt: doorsturen naar het scherm dat de leerling koos. */
export default function Home() {
  const router = useRouter();
  const { mounted, state } = useApp();

  useEffect(() => {
    if (!mounted) return;
    router.replace(state.startupRoute || "/dashboard");
  }, [mounted, router, state.startupRoute]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#0a0a10] text-white" style={{ paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-2xl font-black shadow-glow"
      >
        M
        <motion.span
          className="absolute inset-0 rounded-2xl ring-2 ring-indigo-400/50"
          animate={{ scale: [1, 1.25, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
        className="text-xs font-semibold uppercase tracking-[0.22em] text-white/45"
      >
        MagisterPro wordt geladen…
      </motion.p>
    </div>
  );
}
