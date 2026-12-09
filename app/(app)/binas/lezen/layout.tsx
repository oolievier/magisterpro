import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hele BINAS",
  description: "Blader door alle pagina’s van de BINAS 7e editie.",
  robots: { index: false, follow: false },
};

export default function BinasReaderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
