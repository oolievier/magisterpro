import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/* Valideert een webhook-bestemming op https, publieke host én publiek IP.
 * De DNS-controle verkleint SSRF via hosts die naar privé-adressen wijzen. */

function privateAddress(address: string): boolean {
  const ip = address.toLowerCase().replace(/^::ffff:/, "");
  if (ip === "::" || ip === "::1" || ip === "0.0.0.0" || ip === "0:0:0:0:0:0:0:0") return true;
  if (/^f[cd]/.test(ip) || /^fe[89ab]/.test(ip)) return true; // IPv6 ULA / link-local

  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true; // cloud metadata
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

export async function safeWebhookTarget(raw: string): Promise<URL | null> {
  let url: URL;
  try { url = new URL(String(raw).trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (isIP(host)) return privateAddress(host) ? null : url;

  try {
    const addresses = await lookup(host, { all: true });
    if (!addresses.length || addresses.some((entry) => privateAddress(entry.address))) return null;
  } catch {
    return null;
  }
  return url;
}
