/* ===========================================================================
 * Meldingen voor lesuitval.
 * OP = WHAT: één melding per nieuw geannuleerd lesuur, zonder wachtwoord of
 * server-sessie. De webapp gebruikt Web Notifications; de Capacitor-app
 * gebruikt echte lokale systeemmeldingen.
 * ========================================================================= */

import type { Appointment } from "@/lib/types";

const SEEN_KEY = "magisterpro-cancellation-notices-v1";
const DAY = 86_400_000;

interface Notice {
  id: string;
  title: string;
  body: string;
}

const timeText = (iso: string): string =>
  new Date(iso).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });

function readSeen(): string[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-300)));
  } catch { /* opslag kan vol of geblokkeerd zijn */ }
}

async function deliver(notices: Notice[]): Promise<void> {
  if (!notices.length || typeof window === "undefined") return;

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const permission = await LocalNotifications.requestPermissions();
      if (permission.display === "granted") {
        const base = Date.now() % 100_000_000;
        await LocalNotifications.schedule({
          notifications: notices.slice(0, 5).map((notice, index) => ({
            id: base + index,
            title: notice.title,
            body: notice.body,
            schedule: { at: new Date(Date.now() + index * 800) },
            extra: { kind: "cancellation", appointmentId: notice.id },
          })),
        });
        return;
      }
    }
  } catch { /* plugin niet beschikbaar: val terug op browser/toast */ }

  try {
    if ("Notification" in window && Notification.permission === "granted") {
      notices.slice(0, 3).forEach((notice) => {
        try { new Notification(notice.title, { body: notice.body }); } catch { /* sommige WebViews blokkeren dit */ }
      });
      return;
    }
  } catch { /* Web Notifications niet beschikbaar */ }

  const { toast } = await import("@/components/ui/Toaster");
  toast(notices[0].title, "warning", notices.length > 1
    ? `${notices[0].body} · en nog ${notices.length - 1} uitval${notices.length === 2 ? "" : "len"}`
    : notices[0].body);
}

/** Vraag toestemming aan voor systeemmeldingen (Android 13+ / browser). */
export async function requestLessonNotificationPermission(): Promise<"granted" | "denied" | "unsupported"> {
  if (typeof window === "undefined") return "unsupported";
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const permission = await LocalNotifications.requestPermissions();
      return permission.display === "granted" ? "granted" : "denied";
    }
  } catch { /* geen native plugin */ }

  if ("Notification" in window) {
    const permission = await Notification.requestPermission();
    return permission === "granted" ? "granted" : "denied";
  }
  return "unsupported";
}

/**
 * Wordt na elke sync aangeroepen. Alleen nieuwe annuleringen geven een melding;
 * bij de eerste run wordt de huidige uitval als "gezien" gemarkeerd (met een
 * melding voor lessen die vandaag of morgen began).
 */
export async function notifyCancellations(appointments: Appointment[]): Promise<void> {
  if (typeof window === "undefined") return;

  const now = Date.now();
  const cancelled = appointments
    .filter((a) => a.cancelled && new Date(a.end).getTime() > now)
    .sort((a, b) => a.start.localeCompare(b.start));
  const seen = readSeen();
  const allIds = cancelled.map((a) => a.id);

  if (seen === null) {
    writeSeen(allIds);
    const soon = cancelled.filter((a) => new Date(a.start).getTime() <= now + DAY);
    await deliver(soon.slice(0, 3).map(toNotice));
    return;
  }

  const fresh = cancelled.filter((a) => !seen.includes(a.id));
  writeSeen([...new Set([...seen, ...allIds])]);
  await deliver(fresh.slice(0, 5).map(toNotice));
}

function toNotice(a: Appointment): Notice {
  return {
    id: a.id,
    title: "Les uitgevallen",
    body: `${a.title} · ${timeText(a.start)}${a.location ? ` · ${a.location}` : ""}`,
  };
}
