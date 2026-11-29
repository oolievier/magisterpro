import { NextResponse } from "next/server";
import { computeAlarm } from "@/lib/calculations/smart";
import { deleteAlarm, isValidAlarmToken, readAlarm, writeAlarm } from "@/lib/server/alarm-store";
import type { Appointment } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Lesson = Pick<Appointment, "start" | "cancelled" | "type">;
const num = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback;
};

/**
 * POST berekent de wekkertijd uit de echte lessen van morgen en bewaart het
 * resultaat achter de privé-token. GET geeft JSON of `HH:MM` als plain-text,
 * zodat Apple Opdrachten hem rechtstreeks kan opvragen.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null) as {
      token?: unknown; lessons?: unknown; date?: unknown;
      wakeMinutes?: unknown; travelMinutes?: unknown;
    } | null;
    const token = String(body?.token ?? "");
    if (!isValidAlarmToken(token)) {
      return NextResponse.json({ error: "Ongeldige token." }, { status: 400 });
    }
    const lessons = Array.isArray(body?.lessons) ? body.lessons as Lesson[] : [];
    const date = String(body?.date ?? "");
    const result = computeAlarm(lessons, num(body?.wakeMinutes, 30), num(body?.travelMinutes, 10), date);
    const payload = result ?? { time: "--:--", date, lessonCount: 0, message: "Geen lessen gevonden." };
    await writeAlarm(token, payload);
    return NextResponse.json({ ok: true, ...payload }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Wekker kon niet worden berekend." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!isValidAlarmToken(token)) {
    return new NextResponse("Ongeldige wekker-link.", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const payload = await readAlarm(token);
  if (!payload) {
    return new NextResponse("Nog geen wekkertijd gepubliceerd. Open MagisterPro om je rooster te synchroniseren.", {
      status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  const record = payload as { time?: string };
  const wantsText = new URL(request.url).searchParams.get("format") === "text"
    || String(request.headers.get("accept") ?? "").includes("text/plain");
  if (wantsText) {
    return new NextResponse(record.time ?? "--:--", {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (isValidAlarmToken(token)) await deleteAlarm(token);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
