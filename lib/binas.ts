/* BINAS 7e editie: lokale data, scanpaden en zoeklogica. */

export interface BinasCategory {
  id: string;
  name: string;
  from: number;
  to: number;
  description: string;
}

export interface BinasTable {
  id: number;
  title: string;
  category: string;
  startPage: number;
  endPage: number;
  pages: number[];
  words: number;
}

export interface BinasPage {
  n: number;
  tables: number[];
  text: string;
  scanOnly: boolean;
  confidence: number;
}

export interface BinasFrontPage {
  n: number;
  text: string;
  scanOnly: boolean;
}

export interface BinasData {
  meta: {
    title: string;
    edition: string;
    subtitle: string;
    sourcePages: number;
    generatedAt: string;
    tableCount: number;
    wordCount: number;
    charCount: number;
  };
  categories: BinasCategory[];
  tables: BinasTable[];
  pages: BinasPage[];
  frontMatter: BinasFrontPage[];
  register: BinasFrontPage[];
}

export interface BinasSearchDoc {
  id: string;
  table: number;
  title: string;
  category: string;
  page: number;
  part: number;
  text: string;
}

export interface PreparedBinasDoc extends BinasSearchDoc {
  foldedTitle: string;
  foldedText: string;
}

export interface BinasHit {
  doc: BinasSearchDoc;
  score: number;
  snippet: string;
  terms: string[];
}

export function binasPageImage(n: number): string {
  return `/binas/pages/${String(n).padStart(4, "0")}.webp`;
}

export function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const STOPWORDS = new Set([
  "de", "het", "een", "van", "en", "in", "op", "te", "is", "dat", "die",
  "voor", "met", "tabel", "binas", "het", "der", "des", "aan", "als", "bij",
  "of", "om", "ook", "dan", "maar", "niet", "zijn", "wordt", "worden",
]);

export function queryTerms(query: string): string[] {
  return Array.from(
    new Set(
      fold(query)
        .split(/[^a-z0-9]+/)
        .filter((term) => term.length > 1 && !STOPWORDS.has(term))
    )
  );
}

/** Herkent “35”, “tabel 35” en “binas 35” als tabelnummer. */
export function parseTableQuery(query: string): number | null {
  const match = query
    .trim()
    .toLowerCase()
    .match(/^(?:tabel|binas)?\s*0*(\d{1,3})(?:\s*[a-z])?$/);
  if (!match) return null;
  const number = Number(match[1]);
  return number >= 1 && number <= 100 ? number : null;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let index = 0;
  while ((index = haystack.indexOf(needle, index)) !== -1) {
    count += 1;
    index += needle.length;
    if (count >= 20) break;
  }
  return count;
}

export function makeSnippet(text: string, terms: string[], length = 210): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const folded = fold(flat);
  let at = -1;
  for (const term of terms) {
    const index = folded.indexOf(term);
    if (index >= 0 && (at < 0 || index < at)) at = index;
  }
  if (at < 0) return flat.slice(0, length) + (flat.length > length ? "…" : "");
  const start = Math.max(0, at - 70);
  const end = Math.min(flat.length, start + length);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end).trim()}${end < flat.length ? "…" : ""}`;
}

/** Bouwt de zoekdocumenten uit de echte BINAS-pagina’s; één document per tabel per pagina. */
export function buildBinasSearchDocs(data: BinasData): PreparedBinasDoc[] {
  const pageByNumber = new Map(data.pages.map((page) => [page.n, page]));
  const docs: PreparedBinasDoc[] = [];
  for (const table of data.tables) {
    table.pages.forEach((pageNumber, index) => {
      const page = pageByNumber.get(pageNumber);
      const text = page?.text ?? "";
      docs.push({
        id: `${table.id}-${pageNumber}`,
        table: table.id,
        title: table.title,
        category: table.category,
        page: pageNumber,
        part: index + 1,
        text,
        foldedTitle: fold(table.title),
        foldedText: fold(text),
      });
    });
  }
  return docs;
}

/**
 * Zoekt op tabelnummer, titel en herkende tekst. Resultaten worden per tabel
 * ontdubbeld, zodat je altijd de best passende pagina van een tabel ziet.
 */
export function searchBinas(
  docs: PreparedBinasDoc[],
  rawQuery: string,
  limit = 40
): BinasHit[] {
  const query = rawQuery.trim();
  if (!query) return [];

  const tableNumber = parseTableQuery(query);
  if (tableNumber !== null) {
    const seen = new Set<number>();
    return docs
      .filter((doc) => {
        if (doc.table !== tableNumber || seen.has(doc.table)) return false;
        seen.add(doc.table);
        return true;
      })
      .map((doc) => ({
        doc,
        score: 1,
        snippet: `${doc.title} · pagina ${doc.page}`,
        terms: [],
      }))
      .slice(0, limit);
  }

  const foldedQuery = fold(query);
  const terms = queryTerms(query);
  if (!terms.length) return [];

  const scored: BinasHit[] = [];
  for (const doc of docs) {
    let matched = 0;
    let score = 0;

    for (const term of terms) {
      const inTitle = countOccurrences(doc.foldedTitle, term);
      const inText = countOccurrences(doc.foldedText, term);
      if (inTitle > 0 || inText > 0) matched += 1;
      score += inTitle * 12 + Math.min(inText, 8) * 1.8;
    }

    if (matched === 0) continue;
    if (matched < terms.length) score *= 0.3;
    if (terms.length > 1 && terms.every((term) => doc.foldedTitle.includes(term))) score += 18;
    if (foldedQuery.length >= 3 && doc.foldedText.includes(foldedQuery)) score += 25;
    if (doc.foldedTitle.includes(foldedQuery)) score += 40;

    scored.push({ doc, score, snippet: makeSnippet(doc.text, terms), terms });
  }

  scored.sort(
    (a, b) => b.score - a.score || a.doc.table - b.doc.table || a.doc.page - b.doc.page
  );

  const seen = new Set<number>();
  const unique: BinasHit[] = [];
  for (const hit of scored) {
    if (seen.has(hit.doc.table)) continue;
    seen.add(hit.doc.table);
    unique.push(hit);
    if (unique.length >= limit) break;
  }
  return unique;
}

export function tableCategory(data: BinasData, table: BinasTable): BinasCategory | undefined {
  return data.categories.find((category) => category.id === table.category);
}
