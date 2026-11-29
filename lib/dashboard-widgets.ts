import type { DashboardWidgetId, DashboardPrefs } from "@/lib/types";

export interface WidgetMeta {
  id: DashboardWidgetId;
  label: string;
  description: string;
  wide?: boolean;
}

export const WIDGETS: WidgetMeta[] = [
  { id: "stats", label: "Statistieken", description: "Gemiddelde, slaagstatus, XP en eerstvolgende les", wide: true },
  { id: "live", label: "Live les", description: "Wat er nu of hierna speelt", wide: true },
  { id: "radar", label: "Actie-radar", description: "Uitval, wijzigingen en deadlines", wide: true },
  { id: "errand", label: "Tussenuur · Kan ik naar de appie?", description: "Haalbaarheid, loop-/fietstijd en maps-links", wide: true },
  { id: "sleep", label: "Kan ik uitslapen?", description: "Laatste opstamtijd voor de eerste les" },
  { id: "gap", label: "Tussenuur-optimizer", description: "Slimste taak voor je vrije periode", wide: true },
  { id: "gradeImpact", label: "Cijfer-impact", description: "Nieuwe cijfers en hun weging" },
  { id: "today", label: "Vandaag", description: "Huiswerk en geplande taken" },
  { id: "packing", label: "Paklijst voor morgen", description: "Spullen uit rooster en huiswerk" },
  { id: "week", label: "Deze week", description: "Lessendichtheid per dag" },
  { id: "impact", label: "Weging- & impact-radar", description: "Wat doet 5,0 versus 8,0 met je gemiddelde?" },
  { id: "attendance", label: "Aanwezigheidsteller", description: "Te laat en ongeoorloofd in 4 weken" },
  { id: "scratchpad", label: "Kladblok", description: "Snelle aantekeningen met paklijst-koppeling" },
];

export const WIDGET_BY_ID = Object.fromEntries(WIDGETS.map((w) => [w.id, w])) as Record<DashboardWidgetId, WidgetMeta>;

export const PRESETS: { id: string; label: string; description: string; prefs: DashboardPrefs }[] = [
  {
    id: "standaard-week",
    label: "Standaard Week",
    description: "Rooster en paklijst bovenaan.",
    prefs: {
      enabled: ["stats", "live", "radar", "errand", "sleep", "gap", "gradeImpact", "today", "packing", "week", "impact", "attendance", "scratchpad"],
      order: ["packing", "live", "errand", "sleep", "gap", "stats", "radar", "today", "gradeImpact", "week", "impact", "attendance", "scratchpad"],
    },
  },
  {
    id: "toetsweek-focus",
    label: "Toetsweek Focus",
    description: "Cijfer-impact en aanwezigheid bovenaan.",
    prefs: {
      enabled: ["stats", "impact", "attendance", "gradeImpact", "live", "packing", "today", "radar", "scratchpad"],
      order: ["impact", "attendance", "gradeImpact", "stats", "today", "packing", "live", "radar", "gap", "errand", "sleep", "week", "scratchpad"],
    },
  },
];
