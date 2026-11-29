"use client";

import { useMemo, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface CancellationBurstProps {
  /** Zorgt voor een stabiele, maar per les iets andere explosie. */
  seed?: string;
  size?: "sm" | "lg";
  /** Plaatst het middelpunt van de explosie binnen de relatieve ouder. */
  style?: CSSProperties;
}

const COLORS = ["#fb7185", "#f43f5e", "#fda4af", "#fbbf24", "#a5b4fc", "#f8fafc", "#34d399"];

/**
 * Confetti-explosie voor lesuitval: de deeltjes springen twee keer naar buiten
 * (repeat: 1), met een lichte schokgolf. Respecteert prefers-reduced-motion.
 */
export function CancellationBurst({ seed = "uitval", size = "lg", style }: CancellationBurstProps) {
  const reducedMotion = useReducedMotion();
  const small = size === "sm";
  const spread = small ? 0.42 : 1;

  const particles = useMemo(() => {
    const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const count = small ? 12 : 26;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + ((hash % 23) / 30);
      const distance = (54 + ((i * 29 + hash) % 58)) * spread;
      return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        rotate: ((i * 53 + hash) % 360) - 180,
        color: COLORS[(i + hash) % COLORS.length],
        width: small ? 4 : 5 + (i % 3),
        height: small ? 4 : 3 + (i % 2) * 3,
        round: i % 4 === 0,
        delay: (i % 6) * 0.012,
      };
    });
  }, [seed, small, spread]);

  if (reducedMotion) return null;

  return (
    <span aria-hidden="true" className="pointer-events-none absolute z-20 block h-0 w-0" style={style}>
      {/* schokgolf */}
      <motion.span
        className="absolute rounded-full border-2 border-rose-400/70"
        style={{ left: -32 * spread, top: -32 * spread, width: 64 * spread, height: 64 * spread }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1.1, 2.2], opacity: [0, 0.85, 0] }}
        transition={{ duration: 0.62, times: [0, 0.2, 1], ease: "easeOut", repeat: 1, repeatDelay: 0.14 }}
      />
      {/* korte lichtflits in het middelpunt */}
      <motion.span
        className="absolute rounded-full bg-rose-400/40 blur-[6px]"
        style={{ left: -20 * spread, top: -20 * spread, width: 40 * spread, height: 40 * spread }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.5, 0.3], opacity: [0, 0.8, 0] }}
        transition={{ duration: 0.55, ease: "easeOut", repeat: 1, repeatDelay: 0.14 }}
      />
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{
            left: -p.width / 2, top: -p.height / 2,
            width: p.width, height: p.height,
            background: p.color,
            borderRadius: p.round ? 9999 : 2,
            boxShadow: small ? "none" : "0 0 8px rgba(244,63,94,.45)",
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0, rotate: 0 }}
          animate={{
            x: [0, p.x * 0.32, p.x * 1.06, p.x],
            y: [0, p.y * 0.32 - 12 * spread, p.y - 4 * spread, p.y + 10 * spread],
            opacity: [0, 1, 1, 0],
            scale: [0, 1, 0.85, 0.2],
            rotate: [0, p.rotate * 0.35, p.rotate * 0.75, p.rotate],
          }}
          transition={{
            duration: 0.78,
            times: [0, 0.18, 0.65, 1],
            delay: p.delay,
            ease: "easeOut",
            repeat: 1,
            repeatDelay: 0.14,
          }}
        />
      ))}
    </span>
  );
}
