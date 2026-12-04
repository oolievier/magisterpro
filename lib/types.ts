/* ---------------------------------------------------------------------------
 * MagisterPro — domeinmodel
 * Eén uniform model waar zowel Magister als Zermelo data naar toe wordt gemapt.
 * ------------------------------------------------------------------------- */

export type Profile = "beta" | "talen" | "maatschappij" | "kern";
export type EducationLevel = "onderbouw" | "havo4" | "havo5" | "vwo4" | "vwo5" | "vwo6";

export interface Teacher {
  id: string;
  name: string;
  abbreviation: string;
  email: string;
  subjects: string[];
  locations: string[];
}

export interface Subject {
  id: string;
  name: string;
  short: string;
  code: string;
  color: string;
  teacherId: string;
  profile: Profile;
  isCore: boolean;
  isExamSubject: boolean;
  description: string;
}

export type GradeType = "SO" | "REP" | "PTA" | "Opdracht" | "Overig";

export interface Grade {
  id: string;
  subjectId: string;
  value: number;
  weight: number;
  date: string; // ISO
  label: string;
  type: GradeType;
  columnCode?: string;
  teacherId?: string;
  description?: string;
  ptaColumnId?: string;
  fake?: boolean;
  isNew?: boolean;
  /** Cijfer dat Magister wel gaf, maar dat we zonder tussenkomst niet konden plaatsen. */
  needsReview?: boolean;
  /** Ruwe waarde/vak/kolom uit de school-API, zichtbaar in Cijferdetectie. */
  rawValue?: string;
  rawSubject?: string;
  rawColumn?: string;
}

/** Door de leerling bevestigde correctie op een detecteerd cijfer. */
export interface GradeOverride {
  subjectId?: string;
  value?: number;
  weight?: number;
  label?: string;
  type?: GradeType;
  /** false = bewust verbergen, ook al is het cijfer geldig. */
  include?: boolean;
}

export interface PtaColumn {
  id: string;
  subjectId: string;
  code: string;
  description: string;
  weight: number;
  date: string;
  retakeable: boolean;
  gradeId?: string;
}

export type AppointmentType = "les" | "toets" | "KWT" | "steun" | "stilte" | "workshop" | "vrij";

export interface Appointment {
  id: string;
  start: string;
  end: string;
  subjectId?: string;
  teacherId?: string;
  location: string;
  originalLocation?: string;
  title: string;
  type: AppointmentType;
  cancelled?: boolean;
  toetsType?: "SO" | "REP" | "PTA";
  source: "magister" | "zermelo" | "merged";
  kwtGroupId?: string;
  isNew?: boolean;
}

/** Eén keuzeles binnen een KWT-blok (bijv. "Wiskunde B steun — 18/24"). */
export interface ChoiceOption {
  id: string;
  groupId: string;
  /** Bron van de inschrijving; bepaalt welke API gebruikt wordt. */
  source: "magister" | "zermelo";
  /** Ruwe ID's zoals de schoolportalen die kennen (zonder UI-prefix). */
  rawId: string;
  rawGroupId: string;
  subjectId?: string;
  teacherId?: string;
  title: string;
  description: string;
  location: string;
  start: string;
  end: string;
  capacity: number;
  enrolled: number;
  kind: "KWT" | "steun" | "stilte" | "workshop";
  alreadyEnrolled?: boolean;
  canEnroll?: boolean;
  /** Acties die Zermelo zelf in liveschedule meegeeft (nooit zelf opgebouwd). */
  actions?: { code?: number; allowed?: boolean; post: string; statusCodes: number[] }[];
}

/** Een openstaand keuzeblok in het rooster. */
export interface ChoiceGroup {
  id: string;
  title: string;
  start: string;
  end: string;
  mandatory: boolean;
  deadline: string;
  source: "magister" | "zermelo";
  options: ChoiceOption[];
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export type HomeworkStatus = "todo" | "doing" | "done";

export interface Homework {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  due: string;
  createdAt: string;
  status: HomeworkStatus;
  subtasks: SubTask[];
  note: string;
  source: "magister" | "elo" | "self";
  isNew?: boolean;
  estimatedMinutes?: number;
}

export interface StudyGuideAttachment {
  id: string;
  name: string;
  /** Relatief API-pad bij Magister; leeg als de school geen directe link geeft. */
  url: string;
  mime?: string;
}

export interface StudyGuide {
  id: string;
  subjectId: string;
  title: string;
  week: number;
  goals: string[];
  attachments: StudyGuideAttachment[];
  updatedAt: string;
}

export type EloStatus = "open" | "submitted" | "graded";

export interface EloAssignment {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  deadline: string;
  status: EloStatus;
  grade?: number;
  attachmentCount: number;
  attachments: StudyGuideAttachment[];
  guideId?: string;
  isNew?: boolean;
}

export interface Message {
  id: string;
  from: string;
  fromId: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  read: boolean;
  attachments: number;
  folder: "inbox" | "sent";
}

export type AbsenceType = "ziek" | "geoorloofd" | "ongeoorloofd" | "te-laat" | "uitval";

export interface Absence {
  id: string;
  date: string;
  type: AbsenceType;
  reason: string;
  durationMinutes: number;
  subjectId?: string;
  approved: boolean;
}

export interface BlockedSlot {
  id: string;
  label: string;
  start: string;
  end: string;
}

export interface FocusSession {
  id: string;
  subjectId?: string;
  taskId?: string;
  minutes: number;
  completedAt: string;
}

/** Een leerblok dat aan een echte toets uit het rooster is gekoppeld. */
export interface StudySessionDraft {
  testId?: string;
  subjectId: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  start: string;
  /** HH:mm */
  end: string;
  minutes: number;
  source: "auto" | "self";
}

export interface PlannedStudySession extends StudySessionDraft {
  id: string;
  done: boolean;
  createdAt: string;
}

export interface SchoolYearStats {
  lessonsAttended: number;
  lessonsCancelled: number;
  favoriteLocation: string;
  mostCancelledSubjectId: string;
  bestWeekday: string;
}

export type MagisterSessionSource = "" | "extension" | "native" | "qr" | "web";

export interface ConnectionSettings {
  /** Volledige school-host, bijv. "school.magister.net". */
  magisterSchool: string;
  magisterToken: string;
  /** Leeg in Zermelo-only-modus; anders uit het echte Magister-account. */
  magisterPersonId: string;
  magisterRefreshToken: string;
  magisterExpiresAt: number;
  /** Bron van de huidige sessie; bepaalt of vernieuwen via de tokenendpoint mag. */
  magisterSessionSource: MagisterSessionSource;
  /** Optioneel: een door de school geregistreerde OAuth-webclient. */
  magisterClientId: string;
  magisterRedirectUri: string;
  zermeloSubdomain: string;
  zermeloToken: string;
  zermeloTokenExpiresAt: number;
  /** Leerlingcode uit de echte Zermelo-session; nodig voor liveschedule-acties. */
  zermeloStudentCode: string;
  level: EducationLevel;
  name: string;
  school: string;
}

export type AccentName = "indigo" | "emerald" | "rose" | "amber" | "cyan";
export type ThemeName = "dark" | "light" | "system";

export type DashboardWidgetId =
  | "stats" | "live" | "radar" | "gap" | "errand" | "sleep"
  | "gradeImpact" | "today" | "week" | "packing" | "impact"
  | "attendance" | "scratchpad";

export interface DashboardPrefs {
  enabled: DashboardWidgetId[];
  order: DashboardWidgetId[];
}

export type EffortLevel = "geen" | "beetje" | "goed" | "alles";

export interface WebhookSettings {
  url: string;
  enabled: boolean;
  /** Cijfers onder de 5,5 blijven in de app staan tot handmatige vrijgave. */
  quarantine: boolean;
}

export interface QuarantinedGrade {
  id: string;
  gradeId: string;
  value: number;
  label: string;
  subject: string;
  date: string;
  receivedAt: string;
}

export interface AlarmSettings {
  /** Minuten die je nodig hebt om op te staan/aan te kleden. */
  wakeMinutes: number;
  /** Minuten reistijd van deur naar het gebouw. */
  travelMinutes: number;
  /** Adres of plaats voor de maps-link; leeg = alleen lokaalcode gebruiken. */
  schoolAddress: string;
}

export interface PersistedState {
  theme: ThemeName;
  accent: AccentName;
  connection: ConnectionSettings;
  enrollments: Record<string, string>; // groupId -> optionId
  homework: Record<string, HomeworkStatus>;
  subtasks: Record<string, string[]>; // homeworkId -> [subtaskId]
  extraSubtasks: Record<string, SubTask[]>; // homeworkId -> door de leerling toegevoegde subtaken
  homeworkNotes: Record<string, string>;
  customHomework: Homework[];
  messages: Message[];
  sentMessages: Message[];
  notes: Record<string, string>; // subjectId -> markdown
  eloStatus: Record<string, EloStatus>;
  blockedSlots: BlockedSlot[];
  focusSessions: FocusSession[];
  /** Door de leerling bewaarde leerblokken voor aankomende toetsen. */
  studySessions: PlannedStudySession[];
  completedChores: string[];
  fakeGrades: Grade[];
  seenIds: string[];
  sidebarCollapsed: boolean;
  /** Scherm dat direct na het openen van de app wordt getoond. */
  startupRoute: string;
  /** Door de leerling gekozen vakkleuren, gesleuteld op subjectId. */
  subjectColors: Record<string, string>;
  /** Handmatige correcties op cijferdetectie, op cijfer-id. */
  gradeOverrides: Record<string, GradeOverride>;
  /** Wanneer een taak (ook via bulk) is afgerond. */
  homeworkCompletedAt: Record<string, string>;
  /** Huiswerk uit het verleden dat bewust uit zicht is gehaald. */
  hiddenHomeworkIds: string[];
  /** Welke dashboard-widgets staan aan, en in welke volgorde. */
  dashboard: DashboardPrefs;
  /** Inspanning per cijfer-id, voor de cijfer-voorspeller. */
  effortTags: Record<string, EffortLevel>;
  /** Vaste spullen per vak-id, gebruikt door de paklijst van morgen. */
  subjectSupplies: Record<string, string[]>;
  /** Afgevinkte paklijst-items per datum. */
  packingChecked: Record<string, string[]>;
  /** Extra spullen per datum. */
  packingExtras: Record<string, string[]>;
  /** Automatisch bewaard kladblokje. */
  scratchpad: string;
  webhook: WebhookSettings;
  /** Cijfers onder de 5,5 die wachten op vrijgave. */
  gradeQueue: QuarantinedGrade[];
  /** Cijfers waarvoor al een webhook is verstuurd. */
  sentGradeIds: string[];
  /** Lesuitval waarvoor al een webhook is verstuurd. */
  sentCancellationIds: string[];
  privacyMode: boolean;
  alarm: AlarmSettings;
  /** Waar de leerling op school zit (lokaal/gebouw) voor de route-link. */
  errandLocation: string;
}

export interface AppData {
  subjects: Subject[];
  teachers: Teacher[];
  grades: Grade[];
  /** Cijfers die eerst handmatig aan een vak/waarde gekoppeld moeten worden. */
  gradeCandidates: Grade[];
  /** Gemiddelde-/samenvattingskolommen: alleen zichtbaar in de diagnose. */
  summaryGrades: Grade[];
  gradeDiagnostics: {
    raw: number; accepted: number; review: number; dropped: number; summary: number; errors: string[];
    sources: { path: string; rows: number; error?: string }[];
  };
  /** Ruwe cijferrijen voor diagnose-export; bevat geen token of wachtwoord. */
  rawGradeRows: Record<string, unknown>[];
  ptaColumns: PtaColumn[];
  appointments: Appointment[];
  choiceGroups: ChoiceGroup[];
  homework: Homework[];
  studyGuides: StudyGuide[];
  eloAssignments: EloAssignment[];
  messages: Message[];
  absences: Absence[];
  stats: SchoolYearStats;
}
