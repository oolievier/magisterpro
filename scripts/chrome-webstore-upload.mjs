#!/usr/bin/env node
/* Upload + publiceer een nieuwe versie van de MagisterPro-extensie.
 *
 * Vereiste omgevingvariabelen (geen ervan wordt gelogd):
 *   CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN,
 *   CWS_PUBLISHER_ID, CWS_EXTENSION_ID
 * Optioneel: CWS_ZIP (default extension.zip)
 *
 * De eerste publicatie moet handmatig in het Developer Dashboard; daarna
 * gebruikt dit script de Chrome Web Store API v2.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const REQUIRED = [
  "CWS_CLIENT_ID",
  "CWS_CLIENT_SECRET",
  "CWS_REFRESH_TOKEN",
  "CWS_PUBLISHER_ID",
  "CWS_EXTENSION_ID",
];

const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Ontbrekende Chrome Web Store-secrets: ${missing.join(", ")}`);
  console.error("Zet ze in GitHub Secrets (repository Settings → Secrets → Actions).");
  process.exit(1);
}

const { CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN, CWS_PUBLISHER_ID, CWS_EXTENSION_ID } = process.env;
const zipPath = resolve(process.env.CWS_ZIP || "extension.zip");
const base = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(CWS_PUBLISHER_ID)}/items/${encodeURIComponent(CWS_EXTENSION_ID)}`;
const uploadUrl = `https://chromewebstore.googleapis.com/upload/v2/publishers/${encodeURIComponent(CWS_PUBLISHER_ID)}/items/${encodeURIComponent(CWS_EXTENSION_ID)}:upload`;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function accessToken() {
  const body = new URLSearchParams({
    client_id: CWS_CLIENT_ID,
    client_secret: CWS_CLIENT_SECRET,
    refresh_token: CWS_REFRESH_TOKEN,
    grant_type: "refresh_token",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) throw new Error(`OAuth-tokenaanvraag mislukt (HTTP ${response.status}).`);
  const data = await response.json();
  if (!data.access_token) throw new Error("Geen access_token ontvangen.");
  return data.access_token;
}

async function api(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text.slice(0, 300) }; }
  if (!response.ok) throw new Error(`API-aanroep mislukt (HTTP ${response.status}): ${JSON.stringify(data)}`);
  return data;
}

async function main() {
  const token = await accessToken();
  const zip = await readFile(zipPath);
  console.log(`Upload ${zipPath} (${zip.length} bytes)…`);

  const uploaded = await api(uploadUrl, token, {
    method: "POST",
    headers: { "Content-Type": "application/zip" },
    body: zip,
  });
  console.log("Upload ingediend:", uploaded.uploadState || "Ontvangen");

  let status = uploaded;
  for (let attempt = 0; attempt < 12 && status.uploadState === "IN_PROGRESS"; attempt += 1) {
    await wait(5000);
    status = await api(`${base}:fetchStatus`, token);
    console.log(`Uploadstatus: ${status.uploadState}`);
  }
  if (status.uploadState === "IN_PROGRESS") throw new Error("Upload bleef in behandeling.");

  console.log("Publicatie ingediend voor review…");
  await api(`${base}:publish`, token, { method: "POST" });
  const final = await api(`${base}:fetchStatus`, token);
  console.log("Status:", final.status || final.uploadState || "INGEDIEND");
  console.log("Klaar. Google reviewt de versie; daarna updaten gebruikers automatisch.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
