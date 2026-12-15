/**
 * The guided chatbot's content, as the browser gets it: every button and answer,
 * already worked out from the published records (guide.ts). It is small, so it
 * is sent whole and moving around in it needs no further requests.
 */
export type ChatLinkKind =
  | "whatsapp" | "phone" | "email" | "address" | "facebook" | "instagram" | "x" | "youtube" | "other" | "page";

export interface ChatLink {
  kind: ChatLinkKind;
  label: string;
  /** The number, address or account name, where it says more than the label. */
  detail?: string;
  /** None for a postal address: it is only shown. */
  href?: string;
}

export interface ChatFigure {
  value: string;
  label: string;
  /** How it was counted, and for when. */
  note?: string;
}

/** A button, and what the chatbot says when it is pressed. */
export interface ChatNode {
  id: string;
  /** The button's text. */
  label: string;
  /** Topics only: their fixed name, for the icon they are drawn with. */
  slug?: string;
  /** Questions only: other words people use for it (search.ts). */
  keywords?: string[];
  /** Paragraphs. */
  text: string[];
  figures: ChatFigure[];
  /** Planned or past: said in words above the answer. Nothing is said when it is current or unknown. */
  timing?: "planned" | "historical";
  /** What DMT has not confirmed yet, such as "Prices". */
  unconfirmed: string[];
  links: ChatLink[];
  /** The buttons that follow: ids of other nodes. */
  options: string[];
}

export interface ChatGuide {
  welcome: { title?: string; text: string[] };
  /** The main menu: ids of nodes. */
  menu: string[];
  nodes: Record<string, ChatNode>;
  /** How to reach DMT, for when there is nothing else to offer. Never empty. */
  contacts: ChatLink[];
}

// The rows the guide is built from --------------------------------------------

export type TimeScope = "current" | "planned" | "historical" | null;

interface Scoped {
  time_scope: TimeScope;
  unconfirmed_details: string[];
}

export type ListedContent =
  | "services" | "locations" | "academy_programmes" | "impact_stats" | "success_stories" | "partnerships" | "articles"
  | "involvement_options" | "contact_channels";

export interface TopicRow {
  id: string; parent_id: string | null; slug: string; label: string; intro: string | null;
  lists_content: ListedContent | null; sort_order: number;
}
export interface EntryRow extends Scoped {
  id: string; topic_id: string | null; question: string; answer: string | null; keywords: string[]; sort_order: number;
}
export interface SourceRow {
  entry_id: string;
  service_id: string | null; location_id: string | null; programme_id: string | null; intake_id: string | null;
  stat_id: string | null; story_id: string | null; partner_id: string | null; partnership_id: string | null;
  article_id: string | null; option_id: string | null; source_url: string | null;
}
export interface ServiceRow extends Scoped {
  id: string; name: string; summary: string | null; description: string | null; audiences: string[]; sort_order: number;
}
export interface LocationRow extends Scoped {
  id: string; name: string; kind: string; parent_id: string | null; city: string | null; address: string | null;
  summary: string | null; sort_order: number;
}
export interface ServiceLocationRow extends Scoped {
  service_id: string; location_id: string; note: string | null;
}
export interface ProgrammeRow extends Scoped {
  id: string; name: string; summary: string | null; description: string | null; audience: string | null;
  duration_text: string | null; sort_order: number;
}
export interface IntakeRow extends Scoped {
  id: string; programme_id: string; location_id: string | null; batch_label: string; date_label: string | null;
  enrolment_status: "not_announced" | "open" | "closed"; participant_count: number | null; summary: string | null;
}
export interface StatRow {
  id: string; label: string; value: number | null; suffix: string | null; basis: string | null;
  period_label: string | null; as_of: string | null; sort_order: number;
}
export interface StoryRow {
  id: string; title: string; display_name: string | null; summary: string | null; body: string | null;
  quote: string | null; sort_order: number;
}
export interface PartnerRow { id: string; name: string; website_url: string | null }
export interface PartnershipRow extends Scoped {
  id: string; partner_id: string; title: string; summary: string | null; date_label: string | null; sort_order: number;
}
export interface ArticleRow {
  id: string; title: string; summary: string | null; body: string | null; date_label: string | null;
  source_url: string | null; sort_order: number;
}
export interface OptionRow {
  id: string; title: string; summary: string | null; features: string[]; sort_order: number;
}
export interface ContactRow {
  kind: Exclude<ChatLinkKind, "page">; label: string; value: string | null; url: string | null;
  is_primary: boolean; sort_order: number;
}
export interface BlockRow { headline_lead: string | null; headline_accent: string | null; body: string | null }

/** Published rows only. */
export interface GuideRows {
  welcome: BlockRow | null;
  topics: TopicRow[];
  entries: EntryRow[];
  sources: SourceRow[];
  services: ServiceRow[];
  locations: LocationRow[];
  serviceLocations: ServiceLocationRow[];
  programmes: ProgrammeRow[];
  intakes: IntakeRow[];
  stats: StatRow[];
  stories: StoryRow[];
  partners: PartnerRow[];
  partnerships: PartnershipRow[];
  articles: ArticleRow[];
  options: OptionRow[];
  contacts: ContactRow[];
}
