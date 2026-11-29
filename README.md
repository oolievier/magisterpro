# MagisterPro

Een "Student Operating System" voor Nederlandse middelbare scholieren: een modern alternatief voor Magister/Zermelo met cijferanalyse, rooster, toetsplanner en een echte koppeling naar beide schoolsystemen.

## Modules

- **Command Center** — live-lestracker, actie-radar en cijfer-impactfeed.
- **Cijferstudio Pro** — vakkaarten, "wat moet ik halen?", multi-vak sandbox, slaag/zak-check volgens de officiële regels, analytics, een cijfer-recordboek en een **Cijferdetectie**-tab waarmee je afwijkende Magister-cijferkolommen zelf aan een vak en cijferwaarde koppelt. SE-cijfers staan in een aparte lijst van de overige cijfers; samenvattingskolommen zoals "Voorlopig eindcijfer", "R1", "VG1" en "Eind gemiddelde SE" verschijnen alleen in de diagnose en tellen nooit als cijfer mee.
- **Super-Rooster** — urenraster met dagen bovenaan en uren naar beneden, klikbare lessen met details/acties, dag-/week-/maand-/agendaweergave, Zermelo Hub, KWT-inschrijving met capaciteit en conflictdetectie, tussenuur-optimizer, `.ics`-export en een privé iCal-abonnement. De pijltjestoetsen en de kleine pijlknoppen naast de datum schuiven telkens precies één week.
- **PTA & Examenkluis** — voortgang per PTA-kolom, schoolexamen-gemiddelde en een herkansings-adviseur gesorteerd op rendement.
- **Toets- & Huiswerkplanner** — Kanban met drag-and-drop, automatisch terugrekenend leerplan, tijdblokkades en een Pomodoro/XP-focusdock met omgevingsgeluid.
- **Studiewijzer & ELO** — studiewijzers, inleveropdrachten en markdown-notities per vak; echte leermiddelen openen via de schoolproxy of wisselen naar het portaal.
- **Berichten & gids** — inbox, berichten verzenden en een automatisch opgebouwde docenten-/lokalen-gids.
- **Aanwezigheid & Wrapped** — verzuimanalyse, aanwezigheidsring en een schooljaaroverzicht.

## Koppeling

Er is **geen demo-modus**: de app begint op `/login` en toont uitsluitend echte schoolgegevens.

- **Magister** — in de native MagisterPro-app open je de échte Magister-loginpagina (inclusief MFA en school-SSO). De app vangt de `m6loapp://oauth2redirect/`-redirect op en wisselt de code server-side om. In een gewone browser blijft de QR-koppeling met een companion-app beschikbaar. Je wachtwoord komt nooit in MagisterPro terecht en er is geen geregistreerde webclient nodig.
- **Zermelo** — koppelen met de 12-cijferige koppelingscode uit de Zermelo-portal; die wordt via `/api/auth/zermelo` omgezet naar een access_token. **Zermelo-only is volledig ondersteund**: je kunt de app gebruiken zonder Magister-account, met rooster, vakken, keuzelessen (KWT), roosterwijzigingen en live bezetting. Magister kun je later optioneel toevoegen voor cijfers, PTA en ELO. De Zermelo-access_token wordt apart van de app-state opgeslagen (`magisterpro-zermelo-key-v1`) en automatisch hersteld na uitloggen; in Instellingen kun je de sleutel ook handmatig bewaren of verwijderen.

Alle API-calls gaan via server-side CORS-proxy's (`/api/magister/[...path]` en `/api/zermelo/[...path]`) en via `/api/auth/...` voor de login. Tokens worden alleen als request-header meegestuurd en blijven in de browser (`localStorage`). Zonder koppeling is er geen data zichtbaar.

### Magister-login in de native app (geen andere app nodig)

De publieke Magister-appclient `M6LOAPP` stuurt de autorisatiecode terug naar `m6loapp://oauth2redirect/`. Een gewone browser kan dat scheme niet opvangen; de native MagisterPro-shell wel. De flow is identiek aan die van de officiële app:

1. De webapp maakt een PKCE-verifier/challenge en een willekeurige `state`, en bouwt de authorize-URL voor `accounts.magister.net`.
2. De shell opent die URL (Electron: eigen venster; Android/iOS: systeembrowser). De leerling logt in op de echte Magister-pagina, inclusief MFA/SSO.
3. Magister redirect naar `m6loapp://oauth2redirect/#code=…&state=…`. De shell onderschept die navigatie en geeft code + state aan de webapp terug.
4. `/api/auth/magister/native/token` wisselt de code om met `client_id=M6LOAPP`, `grant_type=authorization_code`, `redirect_uri=m6loapp://oauth2redirect/` en de PKCE-verifier — zonder client secret.
5. De API-basisurl wordt opgehaald uit `https://magister.net/.well-known/host-meta.json?rel=magister-api`; de tokens blijven in `localStorage`.

Bestanden: `lib/native/magister-auth.ts` (brug + PKCE), `electron/main.cjs` + `electron/preload.cjs` (desktop), `android/app/src/main/AndroidManifest.xml` en `ios/App/App/Info.plist` (scheme-registratie), `ios/App/App/AppDelegate.swift` (callback-forwarding).

```bash
# Desktop (standaard: https://magisterpro.vercel.app)
npm run electron
# Desktop tegen lokale server op poort 3000
npm run electron:dev

# Mobiel: native projecten zijn al toegevoegd
MAGISTERPRO_URL=https://magisterpro.vercel.app npx cap sync android   # daarna build in Android Studio
MAGISTERPRO_URL=https://magisterpro.vercel.app npx cap sync ios       # op macOS, daarna build in Xcode
```

### APK downloaden op je telefoon

De gesigneerde release-APK wordt automatisch gebouwd door `.github/workflows/android-apk.yml` en staat op:

**[Download MagisterPro.apk](https://github.com/oolievier/magisterpro/releases/download/android-apk/magisterpro.apk)**

Open de link op je telefoon, tik op het bestand en sta installatie van onbekende bronnen toe. De app laadt de live webapp van `https://magisterpro.vercel.app`, zodat je altijd de nieuwste versie hebt. Nieuwe APK's gebruiken dezelfde signing key, dus een update overschrijft de vorige installatie. Om een APK opnieuw te bouwen: `gh workflow run android-apk.yml` (of push een `v*`-tag). De signing key staat in GitHub Secrets, niet in de repo.

Op Android kan het systeem een keuzedialog tonen als de officiële Magister-app hetzelfde `m6loapp`-scheme heeft geregistreerd; kies dan MagisterPro.

### MagisterPro-browserextensie (skin + sessie-overdracht)

De map `extension/` bevat een Manifest V3-extensie voor Chrome en Edge. Laad hem via `chrome://extensions` → **Ontwikkelaarsmodus** → **Uitpakken** en selecteer de map `extension/`.

Directe download: [`extension.zip`](https://github.com/oolievier/magisterpro/raw/main/extension.zip). Pak het zipbestand uit en selecteer de uitgepakte map bij **Uitpakken**.

#### Chrome Web Store (automatische updates)

De **eerste** publicatie moet handmatig in het [Developer Dashboard](https://chrome.google.com/webstore/devconsole/): de API kan geen nieuwe items aanmaken. Upload daar `extension.zip`, vul de winkelvermelding in en link het privacybeleid op `https://magisterpro.vercel.app/privacy` (`store/` bevat het 128×128-icoon). Zet 2FA aan op het Google-account.

Eenmalige API-koppeling daarna:

1. Google Cloud Console → project → **Chrome Web Store API** inschakelen.
2. **OAuth consent screen** (External), eigen e-mail als testgebruiker.
3. **Credentials → OAuth client ID → Web application**, met `https://developers.google.com/oauthplayground` als redirect-URI.
4. In de [OAuth Playground](https://developers.google.com/oauthplayground): eigen credentials gebruiken, scope `https://www.googleapis.com/auth/chromewebstore`, autoriseren en ** Exchange authorization code for tokens ** om een refresh token te krijgen.
5. In het Developer Dashboard: Publisher ID (Publisher → Settings) en item ID (Package-tab) opzoeken.
6. Vijf GitHub Secrets toevoegen: `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`, `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`.

Daarna is uploaden/publisheren geautomatiseerd: verhoog de versie in `extension/manifest.json` en start `gh workflow run chrome-webstore.yml` (of push een `cws-v*`-tag). Het script bouwt de zip, uploadt die via API v2 en dient de versie in voor review; gebruikers krijgen de update daarna automatisch. Secrets worden nooit gelogd.

- De content scripts op `accounts.magister.net` en de schoolportals lezen de `oidc.user:…`-sessie die de officiële Magister-site zelf in `sessionStorage` schrijft. Er wordt geen wachtwoord verstuurd of door MagisterPro opgeslagen.
- De service worker bewaart de laatste echte sessie in `chrome.storage.local` en geeft die aan open MagisterPro-tabbladen door via het `magisterpro:extension-session`-event.
- Op Magister-pagina's verschijnt een klein paneel met **Terug naar MagisterPro** en snelkoppelingen naar Startscherm, Cijferstudio, Rooster, Planner en Instellingen, plus een subtiele donker/glas-skin die je aan en uit kunt zetten. De UI staat in een Shadow DOM (versie 1.0.6), zodat CSS van andere extensies zoals StudyTools de knop niet meer kan uitrekken of een zwarte balk kan tonen.
- Sleep de **M** met muis, pen of vinger naar een andere plek; de positie wordt lokaal bewaard en het paneel draait automatisch mee naar de kant waar ruimte is. **Knop terugzetten** in het paneel zet hem weer rechtsonder.
- In MagisterPro staat de knop **Wissel naar Magister** in de topbalk, op `/login` en in Instellingen. Met de extensie focus je een bestaande Magister-tab of opent hij er een; zonder extensie valt hij terug op `accounts.magister.net`. Zonder tokenoverdracht blijft de echte login op de Magister-pagina.
- `app/providers.tsx` neemt de sessie automatisch over. Je hoeft op `/login` niets in te vullen; daarna laden alle modules live data.
- Extensiesessies worden niet via de algemene tokenendpoint vernieuwd: een accountcenter-`refresh_token` gaf `invalid_grant`. Bij verloping vraagt de app je de echte Magister-pagina te verversen. Instellingen bevat ook een schoolveld als de school niet automatisch herkend wordt.

De extensie is getest met een gesimuleerde oidc-sessie. Een volledige login met een echt schoolaccount kon niet worden geverifieerd omdat daar geen credentials beschikbaar zijn. Firefox gebruikt een ander background-model en vraagt een kleine manifest-aanpassing.

### Magister QR-koppeling in de browser

Buiten de native shell gebruikt MagisterPro de QR-handshake van de open-source [magister-auth-gateway](https://github.com/DiscipulusApp/magister-auth-gateway): de webapp is zelf de tijdelijke gateway-backend.

1. `/api/auth/magister/qr/initiate` maakt een willekeurige `requestId` (5 minuten geldig).
2. De loginpagina toont een QR-code naar `/discipulus/login?requestId=…&backendUrl=…&requireRefreshToken=true` op de eigen origin (geen 404 bij scannen met een gewone camera), plus een knop die via `discipulus://login?...` direct de [Discipulus-app](https://github.com/DiscipulusApp/Discipulus) opent.
3. De companion-app (Discipulus, Android/iOS) voert de echte Magister-OAuth uit en POST de tokens naar `/api/auth/custom-login/complete` — dezelfde implementatie als `/api/auth/magister/qr/complete`.
4. De browser poll `/api/auth/magister/qr/status/[requestId]` en slaat de tokens daarna lokaal op.
5. Verlopen tokens worden via `/api/auth/magister/token` vernieuwd (publieke client `iam-profile`).

De koppelsessies leven kort in Vercel Blob (`BLOB_READ_WRITE_TOKEN`, automatisch aan dit project verbonden). Zonder die token gebruikt een lokale ontwikkelomgeving een in-memory opslag. Er is geen extra service of geregistreerde OAuth-client nodig. De QR-code kan alleen worden gescand met een app die dit gateway-protocol ondersteunt.

### Rooster in je agenda (iCal-abonnement)

In **Instellingen → Agenda-abonnement (iCal)** maak je één willekeurige privé-link: `/api/calendar/<token>.ics`. Plak die link bij *Abonneren op URL* in Google Agenda, Apple Kalender of Outlook. De feed bevat het gecombineerde Magister + Zermelo-rooster, inclusief gekozen KWT-lessen, locaties, docenten en uitval.

De link wordt bijgewerkt bij elke echte sync en bij gewijzigde inschrijvingen. Hij bevat standaard de afgelopen maand plus de komende 8 weken; afspraken worden daarvoor in blokken van 4 weken bij Magister/Zermelo opgehaald, zodat een serverlimiet niet stilletjes later data afkapt. De token staat alléén in `localStorage` van jouw browser; er staat geen Magister-wachtwoord of sessie in de URL of op de server. De .ics zelf wordt anoniem in Vercel Blob bewaard (lokaal: in-memory), met een 5-minuten CDN-cache. **Nieuwe link maken** trekt de oude direct in; **Verwijder link** verwijdert zowel de lokale token als de feed. Zonder de app of extensie te openen kan de server niet zelfstandig bij Magister vernieuwen — dat zou een opgeslagen sessie vereisen, en die willen we juist niet hebben.

## Techniek

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts en Lucide. Data en voorkeuren worden lokaal bewaard via `localStorage`; de PWA heeft een manifest en service worker.

```bash
npm install
npm run dev
npm run typecheck
npm run build
```
