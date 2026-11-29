import Link from "next/link";

export const metadata = {
  title: "Privacy — MagisterPro",
  description: "Hoe MagisterPro omgaat met sessies, tokens en persoonsgegevens.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-800 dark:text-white/85">
      <Link href="/" className="text-xs font-semibold text-indigo-500">← Terug naar MagisterPro</Link>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Privacyverklaring</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-white/45">Laatst bijgewerkt: 29 november 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed">
        <section>
          <h2 className="mb-2 text-lg font-bold">Wat de browserextensie doet</h2>
          <p>
            De MagisterPro-extensie leest alléén de tijdelijke inlogtokens die de officiële
            Magister-website zelf in <code>sessionStorage</code> of <code>localStorage</code> schrijft
            (sleutels die beginnen met <code>oidc.user:</code>). Er wordt geen wachtwoord gelezen,
            opgeslagen of verstuurd. De meest recente sessie wordt lokaal in
            <code> chrome.storage.local</code> bewaard en alleen aan open MagisterPro-tabbladen
            doorgegeven via browser-events.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">Wat de webapp opslaat</h2>
          <p>
            Voorkeuren, instellingen en door jou toegevoegde notities/huiswerk staan in
            <code> localStorage</code> van je browser. Zermelo-koppelingen staan in een aparte lokale
            sleutel, zodat ze niet verloren gaan bij uitloggen. Er is geen demo-account en geen
            opgeslagen Magister-wachtwoord in de webapp.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">Agenda-abonnement</h2>
          <p>
            De privé-iCal-link bevat een willekeurige token, geen Magister-token of wachtwoord. Je kunt
            de link op elk moment vernieuwen of verwijderen via Instellingen.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">Analyse en derden</h2>
          <p>
            MagisterPro gebruikt geen advertentie- of analyse-scripts die je schoolgegevens verzamelen.
            Gegevens komen rechtstreeks van Magister en Zermelo via de API&apos;s van de school en worden
            alleen in jouw browser/app getoond.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold">Vragen</h2>
          <p>
            Open een issue op{" "}
            <a className="text-indigo-500 underline" href="https://github.com/oolievier/magisterpro/issues">
              GitHub
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
