import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BINAS",
  description:
    "Doorzoekbare BINAS 7e editie: vind snel tabellen, formules en gegevens voor natuurkunde, scheikunde en biologie.",
  robots: { index: false, follow: false },
};

export default function BinasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
