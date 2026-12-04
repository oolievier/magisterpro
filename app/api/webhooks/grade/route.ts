import { NextResponse } from "next/server";
import { clientIp, withinLimit } from "@/lib/server/rate-limit";
import { safeWebhookTarget } from "@/lib/server/webhook-target";

export const runtime = "nodejs";

const COOKIE = "magisterpro-webhook";
const MAX_AGE = 30 * 24 * 60 * 60;

/**
 * Registreert en verstuurt cijfermeldingen. De bestemming staat in een
 * httpOnly-cookie op het apparaat van de gebruiker; de server gebruikt nooit
 * een URL uit het verzendverzoek. Daardoor is dit geen open relay.
 */
export async function POST(request: Request) {
  if (!withinLimit(`webhook-ip:${clientIp(request)}`, 20, 10 * 60_000)) {
    return NextResponse.json({ error: "Te veel webhook-acties. Probeer het later opnieuw." }, { status: 429 });
  }

  const body = await request.json().catch(() => null) as {
    url?: unknown; title?: unknown; message?: unknown;
  } | null;

  // Registratie: valideer de URL en bewaar hem in een httpOnly-cookie.
  if (body?.url !== undefined) {
    const target = await safeWebhookTarget(String(body.url));
    if (!target) {
      return NextResponse.json({ error: "Alleen publieke https-webhooks zijn toegestaan." }, { status: 400 });
    }
    const response = NextResponse.json({ ok: true, registered: true });
    // Next encodeert cookie-waarden zelf; geen dubbele encoding.
    response.cookies.set(COOKIE, target.toString(), {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: MAX_AGE,
    });
    return response;
  }

  // Verzending: de bestemming komt uit de cookie, nooit uit het verzoek.
  const raw = request.headers.get("cookie")?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!raw) {
    return NextResponse.json({ error: "Registreer eerst de webhook-URL in Instellingen." }, { status: 400 });
  }
  let stored = "";
  try { stored = decodeURIComponent(raw); } catch { stored = ""; }
  const target = await safeWebhookTarget(stored);
  if (!target) {
    return NextResponse.json({ error: "Geregistreerde webhook is niet meer toegestaan." }, { status: 400 });
  }

  const title = String(body?.title ?? "MagisterPro").slice(0, 120);
  const message = String(body?.message ?? "").slice(0, 1000);
  try {
    const res = await fetch(target.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `${title}\n${message}`, title, text: `${title}: ${message}` }),
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json({ error: `Webhook gaf HTTP ${res.status}.` }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Webhook niet bereikbaar." }, { status: 502 });
  }
}
