/* Opslag voor de privé-wekker-sync. Alleen een berekende wekkertijd wordt
 * bewaard achter dezelfde willekeurige token als de iCal-feed — geen token,
 * wachtwoord of schoolgegevens. */

import { del, get, put } from "@vercel/blob";

const PREFIX = "magisterpro-alarm/";
const TOKEN_PATTERN = /^[a-f0-9]{32,64}$/i;
const pathFor = (token: string) => `${PREFIX}${token}.json`;

const globalStore = globalThis as typeof globalThis & { __magisterAlarms?: Map<string, string> };
const memory = (globalStore.__magisterAlarms ??= new Map<string, string>());

export function isValidAlarmToken(value: string): boolean {
  return TOKEN_PATTERN.test(value);
}

async function readBlob(token: string): Promise<string | null> {
  const result = await get(pathFor(token), { access: "private", useCache: false });
  if (!result?.stream) return null;
  const reader = result.stream.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  return `${text}${decoder.decode()}`;
}

export async function writeAlarm(token: string, payload: unknown): Promise<void> {
  if (!isValidAlarmToken(token)) throw new Error("Ongeldige token.");
  const json = JSON.stringify(payload);
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    await put(pathFor(token), json, {
      access: "private", contentType: "application/json; charset=utf-8",
      addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 0,
    });
    return;
  }
  memory.set(token, json);
}

export async function readAlarm(token: string): Promise<unknown | null> {
  if (!isValidAlarmToken(token)) return null;
  try {
    const raw = process.env.BLOB_READ_WRITE_TOKEN?.trim() ? await readBlob(token) : memory.get(token) ?? null;
    return raw ? JSON.parse(raw) as unknown : null;
  } catch {
    return null;
  }
}

export async function deleteAlarm(token: string): Promise<void> {
  if (!isValidAlarmToken(token)) return;
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    try { await del(pathFor(token)); } catch { /* al weg */ }
    return;
  }
  memory.delete(token);
}
