"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, BookOpenCheck, BookOpenText, ExternalLink, FileImage,
  FlaskConical, Hash, Loader2, Search, X,
} from "lucide-react";
import { Pill, StatCard } from "@/components/ui/Primitives";
import {
  binasPageImage, buildBinasSearchDocs, fold, searchBinas, tableCategory,
} from "@/lib/binas";
import type { BinasData, BinasHit, BinasTable } from "@/lib/binas";

const POPULAR_TABLE_IDS = [7, 30, 35, 37, 40, 71, 99];

const formatNumber = (value: number) => new Intl.NumberFormat("nl-NL").format(value);

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const escaped = terms
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter(Boolean);
  if (!escaped.length) return <>{text}</>;
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const foldedTerms = new Set(terms.map(fold));
  return (
    <>
      {text.split(regex).filter(Boolean).map((part, index) =>
        foldedTerms.has(fold(part)) ? (
          <mark key={index} className="rounded bg-accent/15 px-0.5 text-accent">{part}</mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

export default function BinasPage() {
  const [data, setData] = useState<BinasData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [focusPage, setFocusPage] = useState<number | null>(null);
  const viewerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/binas/binas.json")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<BinasData>;
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const docs = useMemo(() => (data ? buildBinasSearchDocs(data) : []), [data]);
  const hits = useMemo(
    () => (query.trim() && docs.length ? searchBinas(docs, query) : []),
    [docs, query]
  );

  const popularTables = useMemo(
    () => (data ? POPULAR_TABLE_IDS.map((id) => data.tables.find((t) => t.id === id)).filter((t): t is BinasTable => Boolean(t)) : []),
    [data]
  );

  const visibleTables = useMemo(() => {
    if (!data) return [];
    if (category === "all") return data.tables;
    return data.tables.filter((table) => table.category === category);
  }, [data, category]);

  const selected = data?.tables.find((table) => table.id === selectedId) ?? null;
  const selectedCategory = data && selected ? tableCategory(data, selected) : undefined;
  const previousTable = data && selected ? data.tables.find((table) => table.id === selected.id - 1) : undefined;
  const nextTable = data && selected ? data.tables.find((table) => table.id === selected.id + 1) : undefined;
  const activeScanPage = selected ? focusPage ?? selected.pages[0] ?? selected.startPage : null;

  const openTable = (table: BinasTable, page?: number) => {
    setSelectedId(table.id);
    setFocusPage(page ?? table.pages[0] ?? null);
  };

  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setTimeout(() => {
      const target = focusPage
        ? document.getElementById(`binas-page-${focusPage}`)
        : viewerRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [selectedId, focusPage]);

  if (status === "loading") {
    return (
      <div className="panel flex flex-col items-center justify-center gap-3 p-12 text-center">
        <Loader2 size={24} className="animate-spin text-accent" />
        <p className="text-sm font-semibold text-slate-700 dark:text-white/80">BINAS laden…</p>
        <p className="text-xs text-slate-400">De tabellen en scans worden klaargezet.</p>
      </div>
    );
  }

  if (status === "error" || !data) {
    return (
      <div className="panel p-10 text-center">
        <FlaskConical size={26} className="mx-auto mb-3 text-slate-300 dark:text-white/20" />
        <p className="text-sm font-semibold text-slate-700 dark:text-white/80">BINAS kon niet worden geladen</p>
        <p className="mt-1 text-xs text-slate-400">Vernieuw de pagina om het opnieuw te proberen.</p>
      </div>
    );
  }

  const searching = query.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-xs font-medium text-accent">Naslagwerk</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">BINAS</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-white/45">
            De complete 7e editie, doorzoekbaar op tabelnummer, onderwerp en formule.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/binas/lezen" className="btn-primary !py-2 text-xs">
            <BookOpenText size={14} /> Hele BINAS openen
          </Link>
          <Pill tone="accent">7e editie</Pill>
          <Pill tone="neutral">{data.meta.tableCount} tabellen</Pill>
          <Pill tone="neutral">{formatNumber(data.meta.sourcePages)} scans</Pill>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Tabellen" value={data.meta.tableCount} hint="alle BINAS-tabellen" icon={BookOpenCheck} delay={0.02} />
        <StatCard label="Scans" value={formatNumber(data.meta.sourcePages)} hint="originele pagina's" icon={FileImage} tone="blue" delay={0.04} />
        <StatCard label="Trefwoorden" value={formatNumber(data.meta.wordCount)} hint="doorzoekbaar gemaakt" icon={Search} tone="emerald" delay={0.06} />
        <StatCard label="Vakgebieden" value={data.categories.length} hint="natuurkunde, scheikunde, biologie" icon={FlaskConical} tone="amber" delay={0.08} />
      </div>

      <div className="panel p-4 sm:p-5">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Zoek op tabelnummer, onderwerp of formule… (bijv. 35, zwaartekracht, pH)"
            className="input !py-3 !pl-11 !pr-11 text-sm"
            autoComplete="off"
            spellCheck={false}
            aria-label="Zoek in de BINAS"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="btn-ghost absolute right-2 top-1/2 !p-1.5 -translate-y-1/2"
              aria-label="Zoekopdracht wissen"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Snel openen</span>
          {popularTables.map((table) => (
            <button
              key={table.id}
              onClick={() => openTable(table)}
              className="max-w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 transition hover:border-accent/40 hover:text-accent dark:border-white/10 dark:bg-white/[0.03] dark:text-white/55"
            >
              <strong className="mono mr-1 text-accent">{table.id}</strong>
              {table.title}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-400">
            Zoeken werkt op tabelnummer, titel en de herkende tekst van alle scans. Gebruik bijvoorbeeld “35”, “formules” of “soortelijke warmte”.
          </p>
          <Link href="/binas/lezen" className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-accent hover:underline">
            Hele BINAS doorbladeren <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {selected && (
        <section ref={viewerRef} className="panel scroll-mt-20 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/[0.08]">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-sm font-black text-accent">{selected.id}</span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">{selected.title}</h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {selectedCategory?.name}
                  {selected.pages.length > 1 ? ` · pagina ${selected.startPage}–${selected.endPage}` : ` · pagina ${selected.startPage}`}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button
                onClick={() => previousTable && openTable(previousTable)}
                disabled={!previousTable}
                className="btn-secondary !px-2.5 !py-1.5 text-[11px] disabled:opacity-40"
                title={previousTable ? `Tabel ${previousTable.id}: ${previousTable.title}` : "Geen vorige tabel"}
              >
                <ArrowLeft size={13} /> {previousTable ? `Tabel ${previousTable.id}` : "Vorige"}
              </button>
              <button
                onClick={() => nextTable && openTable(nextTable)}
                disabled={!nextTable}
                className="btn-secondary !px-2.5 !py-1.5 text-[11px] disabled:opacity-40"
                title={nextTable ? `Tabel ${nextTable.id}: ${nextTable.title}` : "Geen volgende tabel"}
              >
                {nextTable ? `Tabel ${nextTable.id}` : "Volgende"} <ArrowRight size={13} />
              </button>
              {activeScanPage && (
                <a
                  href={binasPageImage(activeScanPage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary !px-2.5 !py-1.5 text-[11px]"
                >
                  <ExternalLink size={13} /> Open scan
                </a>
              )}
              <button onClick={() => setSelectedId(null)} className="btn-ghost !p-1.5" aria-label="Sluiten">
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="space-y-4 bg-slate-50/70 p-3 dark:bg-white/[0.015] sm:p-4">
            {selected.pages.map((pageNumber, index) => {
              const page = data.pages.find((entry) => entry.n === pageNumber);
              return (
                <article
                  key={pageNumber}
                  id={`binas-page-${pageNumber}`}
                  className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0f0f17]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-white/[0.06]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Pagina {pageNumber}
                      {selected.pages.length > 1 ? ` · ${index + 1}/${selected.pages.length}` : ""}
                    </span>
                    <a
                      href={binasPageImage(pageNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-semibold text-accent hover:underline"
                    >
                      Volledige scan
                    </a>
                  </div>
                  <a href={binasPageImage(pageNumber)} target="_blank" rel="noopener noreferrer" className="block bg-white">
                    <img
                      src={binasPageImage(pageNumber)}
                      alt={`BINAS tabel ${selected.id} – ${selected.title}, pagina ${pageNumber}`}
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className="mx-auto h-auto w-full max-w-3xl"
                    />
                  </a>
                  {page?.text && page.text.trim().length > 40 ? (
                    <details className="border-t border-slate-100 px-3 py-2 dark:border-white/[0.06]">
                      <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Herkende tekst
                      </summary>
                      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-[10px] leading-relaxed text-slate-500 dark:text-white/45">
                        {page.text}
                      </pre>
                    </details>
                  ) : null}
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 dark:border-white/[0.08]">
            <button
              onClick={() => previousTable && openTable(previousTable)}
              disabled={!previousTable}
              className="text-left text-[11px] text-slate-500 disabled:opacity-40 dark:text-white/45"
            >
              {previousTable && <><span className="block text-[9px] uppercase tracking-wider text-slate-400">Vorige</span>{previousTable.id}. {previousTable.title}</>}
            </button>
            <button
              onClick={() => nextTable && openTable(nextTable)}
              disabled={!nextTable}
              className="text-right text-[11px] text-slate-500 disabled:opacity-40 dark:text-white/45"
            >
              {nextTable && <><span className="block text-[9px] uppercase tracking-wider text-slate-400">Volgende</span>{nextTable.id}. {nextTable.title}</>}
            </button>
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="section-title">{searching ? "Zoekresultaten" : "Tabellen"}</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {searching
                ? `Resultaten voor “${query.trim()}” op tabelnummer, titel en tekst.`
                : "Kies een vakgebied of open direct een tabel."}
            </p>
          </div>
          <span className="text-[11px] text-slate-400" aria-live="polite">
            {searching ? `${hits.length} ${hits.length === 1 ? "resultaat" : "resultaten"}` : `${visibleTables.length} tabellen`}
          </span>
        </div>

        {searching ? (
          hits.length === 0 ? (
            <div className="panel p-8 text-center">
              <Search size={26} className="mx-auto mb-3 text-slate-300 dark:text-white/20" />
              <p className="text-sm font-semibold text-slate-700 dark:text-white/80">Geen resultaten</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-400">
                Probeer een kortere zoekterm, een synoniem of zoek op tabelnummer (bijv. “35”).
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {hits.map((hit: BinasHit) => {
                const table = data.tables.find((entry) => entry.id === hit.doc.table);
                if (!table) return null;
                return (
                  <button
                    key={hit.doc.id}
                    onClick={() => openTable(table, hit.doc.page)}
                    className="panel flex w-full flex-col gap-1.5 p-3.5 text-left transition hover:border-accent/40"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="mono flex h-7 min-w-7 items-center justify-center rounded-lg bg-accent/10 px-1.5 text-xs font-black text-accent">{table.id}</span>
                      <span className="text-xs font-bold text-slate-800 dark:text-white/85">{table.title}</span>
                      <Pill tone="neutral">p. {hit.doc.page}</Pill>
                    </span>
                    <span className="line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-white/45">
                      <Highlight text={hit.snippet} terms={hit.terms} />
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <>
            <div className="mb-3 flex flex-wrap gap-1.5">
              <button
                onClick={() => setCategory("all")}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  category === "all"
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-slate-200 bg-white text-slate-500 hover:border-accent/30 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/50"
                }`}
              >
                Alles <span className="mono ml-1 text-[10px] opacity-60">{data.tables.length}</span>
              </button>
              {data.categories.map((entry) => {
                const count = data.tables.filter((table) => table.category === entry.id).length;
                const active = category === entry.id;
                return (
                  <button
                    key={entry.id}
                    onClick={() => setCategory(entry.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-accent/40 bg-accent/10 text-accent"
                        : "border-slate-200 bg-white text-slate-500 hover:border-accent/30 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/50"
                    }`}
                  >
                    {entry.name} <span className="mono ml-1 text-[10px] opacity-60">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {visibleTables.map((table) => {
                const entry = tableCategory(data, table);
                return (
                  <button
                    key={table.id}
                    onClick={() => openTable(table)}
                    className={`panel flex items-start gap-3 p-3.5 text-left transition hover:border-accent/40 ${selectedId === table.id ? "border-accent/40" : ""}`}
                  >
                    <span className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-sm font-black text-accent">{table.id}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-800 dark:text-white/85">{table.title}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        {entry?.name} · p. {table.startPage}{table.startPage !== table.endPage ? `–${table.endPage}` : ""}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
        <Hash size={11} /> Bron: BINAS 7e editie · {data.meta.subtitle}
      </p>
    </div>
  );
}
