"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUp, ExternalLink, Loader2 } from "lucide-react";
import { Pill } from "@/components/ui/Primitives";
import { toast } from "@/components/ui/Toaster";
import { binasPageImage } from "@/lib/binas";
import type { BinasData, BinasTable } from "@/lib/binas";

interface ReaderPage {
  n: number;
  tables: BinasTable[];
  section: "Voorwerk" | "Register" | "Tabellen" | "BINAS";
  text: string;
}

function pageTitle(page: ReaderPage): string {
  if (page.tables.length) return page.tables.map((table) => `Tabel ${table.id} · ${table.title}`).join("  /  ");
  return page.section;
}

export default function BinasReaderPage() {
  const [data, setData] = useState<BinasData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [currentPage, setCurrentPage] = useState(1);
  const [progress, setProgress] = useState(0);
  const [jump, setJump] = useState("");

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

  const pages = useMemo<ReaderPage[]>(() => {
    if (!data) return [];
    const mainPages = new Map(data.pages.map((page) => [page.n, page]));
    const frontPages = new Map(data.frontMatter.map((page) => [page.n, page]));
    const registerPages = new Map(data.register.map((page) => [page.n, page]));
    const tableById = new Map(data.tables.map((table) => [table.id, table]));
    const highest = Math.max(
      data.meta.sourcePages,
      ...mainPages.keys(),
      ...frontPages.keys(),
      ...registerPages.keys()
    );

    return Array.from({ length: highest }, (_, index) => {
      const n = index + 1;
      const main = mainPages.get(n);
      const front = frontPages.get(n);
      const register = registerPages.get(n);
      const tables = (main?.tables ?? [])
        .map((id) => tableById.get(id))
        .filter((table): table is BinasTable => Boolean(table));
      const section: ReaderPage["section"] = front
        ? "Voorwerk"
        : register
          ? "Register"
          : tables.length
            ? "Tabellen"
            : "BINAS";
      return {
        n,
        tables,
        section,
        text: main?.text || front?.text || register?.text || "",
      };
    });
  }, [data]);

  useEffect(() => {
    if (!pages.length) return;
    const elements = pages
      .map((page) => document.getElementById(`lees-${page.n}`))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        const pageNumber = Number(visible[0].target.getAttribute("data-page"));
        if (Number.isFinite(pageNumber) && pageNumber > 0) setCurrentPage(pageNumber);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [pages]);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pages.length]);

  const scrollToPage = (pageNumber: number) => {
    document.getElementById(`lees-${pageNumber}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setCurrentPage(pageNumber);
  };

  const submitJump = (event: React.FormEvent) => {
    event.preventDefault();
    const pageNumber = Number(jump);
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pages.length) {
      return toast("Ongeldige pagina", "warning", `Kies een pagina tussen 1 en ${pages.length}.`);
    }
    scrollToPage(pageNumber);
    setJump("");
  };

  if (status === "loading") {
    return (
      <div className="panel flex flex-col items-center justify-center gap-3 p-12 text-center">
        <Loader2 size={24} className="animate-spin text-accent" />
        <p className="text-sm font-semibold text-slate-700 dark:text-white/80">Hele BINAS laden…</p>
        <p className="text-xs text-slate-400">De pagina’s worden klaargezet.</p>
      </div>
    );
  }

  if (status === "error" || !data) {
    return (
      <div className="panel p-10 text-center">
        <p className="text-sm font-semibold text-slate-700 dark:text-white/80">BINAS kon niet worden geladen</p>
        <p className="mt-1 text-xs text-slate-400">Vernieuw de pagina om het opnieuw te proberen.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Link href="/binas" className="mb-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 transition hover:text-accent">
            <ArrowLeft size={12} /> Terug naar BINAS
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Hele BINAS</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-white/45">
            Blader door alle {pages.length} pagina’s van de 7e editie. De scans laden vanzelf terwijl je scrolt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="accent">7e editie</Pill>
          <Pill tone="neutral">{pages.length} pagina’s</Pill>
        </div>
      </div>

      <div className="sticky top-16 z-20 -mx-1 rounded-xl border border-slate-200 bg-white/90 p-2 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-[#0b0b12]/90">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/binas" className="btn-secondary !px-2.5 !py-1.5 text-[11px]">
            <ArrowLeft size={13} /> <span className="hidden sm:inline">BINAS</span>
          </Link>

          <div className="min-w-[140px] flex-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold uppercase tracking-wider text-slate-400">Pagina</span>
              <span className="mono font-bold text-slate-600 dark:text-white/70">{currentPage} / {pages.length}</span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div className="h-full rounded-full bg-accent transition-[width] duration-150" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <form onSubmit={submitJump} className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={pages.length}
              value={jump}
              onChange={(event) => setJump(event.target.value)}
              placeholder="Pagina"
              aria-label="Ga naar pagina"
              className="input mono !w-24 !py-1.5 text-xs"
            />
            <button type="submit" className="btn-primary !px-2.5 !py-1.5 text-[11px]">Ga</button>
          </form>

          <select
            value=""
            onChange={(event) => {
              const table = data.tables.find((entry) => String(entry.id) === event.target.value);
              if (table) scrollToPage(table.pages[0] ?? table.startPage);
            }}
            className="input !w-auto max-w-[230px] !py-1.5 text-[11px]"
            aria-label="Ga naar tabel"
          >
            <option value="">Ga naar tabel…</option>
            {data.tables.map((table) => (
              <option key={table.id} value={table.id}>{table.id}. {table.title}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="btn-ghost !p-2"
            title="Terug naar boven"
            aria-label="Terug naar boven"
          >
            <ArrowUp size={15} />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {pages.map((page, index) => {
          const title = pageTitle(page);
          return (
            <article
              key={page.n}
              id={`lees-${page.n}`}
              data-page={page.n}
              className="scroll-mt-36 overflow-hidden rounded-2xl border border-slate-200 bg-white [content-visibility:auto] [contain-intrinsic-size:1600px] dark:border-white/10 dark:bg-[#0f0f17]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-white/[0.06]">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="mono shrink-0 rounded-md bg-accent/10 px-1.5 py-0.5 text-[10px] font-black text-accent">p. {page.n}</span>
                  <span className="truncate text-[11px] font-semibold text-slate-700 dark:text-white/75">{title}</span>
                </div>
                <a
                  href={binasPageImage(page.n)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-accent hover:underline"
                >
                  Volledige scan <ExternalLink size={11} />
                </a>
              </div>

              <a href={binasPageImage(page.n)} target="_blank" rel="noopener noreferrer" className="block bg-white">
                <img
                  src={binasPageImage(page.n)}
                  alt={`BINAS pagina ${page.n}${page.tables.length ? ` – ${page.tables.map((table) => table.title).join(", ")}` : ""}`}
                  loading={index < 2 ? "eager" : "lazy"}
                  decoding="async"
                  className="mx-auto block h-auto w-full max-w-4xl"
                />
              </a>

              {page.text.trim().length > 40 ? (
                <details className="border-t border-slate-100 px-4 py-2.5 dark:border-white/[0.06]">
                  <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Herkende tekst
                  </summary>
                  <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap text-[10px] leading-relaxed text-slate-500 dark:text-white/45">
                    {page.text}
                  </pre>
                </details>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="flex justify-center py-4">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="btn-secondary text-xs"
        >
          <ArrowUp size={14} /> Terug naar boven
        </button>
      </div>
    </div>
  );
}
