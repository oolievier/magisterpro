import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Verstuurt een cijfermelding naar een https-webhook (Discord, WhatsApp-bridge, enz.). */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null) as {
      url?: unknown; title?: unknown; message?: unknown;
    } | null;
    const rawUrl = String(body?.url ?? "").trim();
    const title = String(body?.title ?? "MagisterPro").slice(0, 120);
    const message = String(body?.message ?? "").slice(0, 1000);
    let target: URL;
    try { target = new URL(rawUrl); } catch {
      return NextResponse.json({ error: "Geen geldige webhook-URL." }, { status: 400 });
    }
    const host = target.hostname.toLowerCase();
    const privateHost = host === "localhost" || host === "::1"
      || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host);
    if (target.protocol !== "https:" || privateHost) {
      return NextResponse.json({ error: "Alleen publieke https-webhooks zijn toegestaan." }, { status: 400 });
    }
    const res = await fetch(target.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `${title}\n${message}`, title, text: `${title}: ${message}` }),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Webhook gaf HTTP ${res.status}.` }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Webhook niet bereikbaar." }, { status: 502 });
  }
}
