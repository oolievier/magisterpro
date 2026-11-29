"use client";

import { ensureCalendarToken, getCalendarToken } from "@/lib/calendar";
import { computeAlarm, tomorrowISO } from "@/lib/calculations/smart";
import type { AlarmResult } from "@/lib/calculations/smart";
import type { AlarmSettings, Appointment } from "@/lib/types";

/** Dezelfde privé-token als de iCal-feed: geen extra geheime link. */
export function alarmSyncUrl(token = getCalendarToken(), text = false): string {
  if (!token || typeof window === "undefined") return "";
  return `${window.location.origin}/api/alarm-sync?token=${token}${text ? "&format=text" : ""}`;
}

/** Publiceert de wekkertijd voor de eerste echte les van morgen. */
export async function publishAlarmSync(
  appointments: Appointment[],
  alarm: AlarmSettings
): Promise<AlarmResult | null> {
  const token = ensureCalendarToken();
  const date = tomorrowISO();
  const lessons = appointments.filter((a) => a.start.slice(0, 10) === date);
  try {
    const res = await fetch("/api/alarm-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token, date, lessons,
        wakeMinutes: alarm.wakeMinutes,
        travelMinutes: alarm.travelMinutes,
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json() as AlarmResult;
  } catch {
    return null;
  }
}
