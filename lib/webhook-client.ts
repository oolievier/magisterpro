"use client";

/** Registreert de URL in een httpOnly-cookie en verstuurt daarna de melding. */
export async function sendWebhookMessage(url: string, title: string, message: string): Promise<void> {
  const register = await fetch("/api/webhooks/grade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!register.ok) {
    const body = await register.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? "Webhook kon niet worden geregistreerd.");
  }
  const res = await fetch("/api/webhooks/grade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, message }),
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? "Webhook versturen mislukt.");
  }
}
