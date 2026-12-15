/**
 * What the admin area can edit: one entry per content table (supabase/migrations),
 * with its fields in the order the form shows them. The database has the last
 * word on every rule; this only describes the forms.
 */

export type Status = "draft" | "in_review" | "published" | "archived";

export type Option = { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  kind: "text" | "textarea" | "slug" | "number" | "boolean" | "date" | "select" | "list" | "relation" | "link";
  help?: string;
  required?: boolean;
  /** Needed before the record can be published (an empty draft is fine). */
  toPublish?: boolean;
  options?: Option[];
  /** relation: the table to choose from, and which of its rows. */
  table?: ContentKey | "article_categories";
  only?: [column: string, value: string];
  rows?: number;
  step?: string;
  /** Sits beside the next half-width field on wide screens. */
  half?: boolean;
  /** Tucked away under "More settings". */
  more?: boolean;
  /** Staff only: never shown on the website. */
  internal?: boolean;
};

export type Section =
  | "homepage" | "about" | "services" | "academy" | "impact" | "partners" | "news" | "media" | "chatbot";

export type ContentType = {
  section: Section;
  one: string;
  many: string;
  intro: string;
  /** The column that names a record. service_locations has none: its title is made of the two names. */
  title: string;
  order: string;
  fields: Field[];
  /** The column of media_links (and so whether photos can be added). */
  mediaColumn?: string;
  /** False when the website's code has to know the record first. */
  canAdd: boolean;
  noAddReason?: string;
  needsConsent?: boolean;
};

const WHEN: Option[] = [
  { value: "current", label: "Current: running now" },
  { value: "planned", label: "Planned: not started yet" },
  { value: "historical", label: "Historical: it has ended" },
];

const timeScope: Field = {
  name: "time_scope", label: "When", kind: "select", options: WHEN, toPublish: true,
  help: "Leave empty while you're not sure. The website and chatbot say clearly when something is planned or over.",
};
const unconfirmed: Field = {
  name: "unconfirmed_details", label: "Not confirmed yet", kind: "list", rows: 3,
  help: "One per line, such as Prices or Opening date. Shown to visitors, so nobody has to guess.",
};
const sortOrder: Field = { name: "sort_order", label: "Position", kind: "number", more: true, help: "Lower numbers come first." };
const slug: Field = {
  name: "slug", label: "Web name", kind: "slug", more: true,
  help: "Used in the page's address. Made from the title when left empty.",
};
const note: Field = {
  name: "internal_note", label: "Note for staff", kind: "textarea", rows: 3, internal: true,
  help: "Never shown on the website.",
};
const button = (name: "primary" | "secondary", label: string): Field[] => [
  { name: `${name}_label`, label, kind: "text", half: true },
  { name: `${name}_target`, label: `${label}: link`, kind: "link", half: true },
];

const define = <T extends Record<string, ContentType>>(types: T) => types;

export const CONTENT = define({
  // Homepage -----------------------------------------------------------------
  hero_slides: {
    section: "homepage", one: "Hero slide", many: "Hero slides", title: "chapter_label", order: "sort_order",
    intro: "The large slides at the top of the homepage.", mediaColumn: "hero_slide_id",
    canAdd: false, noAddReason: "Each slide has its own design in the website's code, so a new one needs your developer.",
    fields: [
      { name: "chapter_label", label: "Slide name", kind: "text", required: true },
      { name: "eyebrow", label: "Small heading", kind: "text" },
      { name: "headline_lead", label: "Headline, first part", kind: "textarea", rows: 2, required: true, half: true },
      { name: "headline_accent", label: "Headline, red part", kind: "textarea", rows: 2, half: true, help: "A new line here starts a new line of the headline." },
      { name: "subheadline", label: "Text", kind: "textarea", rows: 3 },
      ...button("primary", "Main button"),
      ...button("secondary", "Second button"),
      {
        name: "secondary_action", label: "Second button does", kind: "select", required: true, more: true,
        options: [{ value: "link", label: "Opens its link" }, { value: "play_video", label: "Plays the slide's video" }],
      },
      { name: "duration_ms", label: "Time on screen (milliseconds)", kind: "number", required: true, more: true, help: "4000 is 4 seconds." },
      sortOrder, note,
    ],
  },
  site_content_blocks: {
    section: "homepage", one: "Section text", many: "Section texts", title: "key", order: "sort_order",
    intro: "The headings, introductions and buttons of each part of the homepage.", mediaColumn: "content_block_id",
    canAdd: false, noAddReason: "The website's code looks these up by name, so a new one needs your developer.",
    fields: [
      { name: "eyebrow", label: "Small heading", kind: "text" },
      { name: "headline_lead", label: "Headline, first part", kind: "textarea", rows: 2, half: true },
      { name: "headline_accent", label: "Headline, red part", kind: "textarea", rows: 2, half: true },
      { name: "body", label: "Text", kind: "textarea", rows: 5 },
      { name: "items", label: "List", kind: "list", rows: 4, help: "One per line." },
      ...button("primary", "Main button"),
      ...button("secondary", "Second button"),
      { ...sortOrder }, note,
    ],
  },
  involvement_options: {
    section: "homepage", one: "Way to get involved", many: "Get Involved cards", title: "title", order: "sort_order",
    intro: "The ways in, under Get Involved.", mediaColumn: "option_id", canAdd: true,
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "summary", label: "Text", kind: "textarea", rows: 3 },
      { name: "features", label: "Key points", kind: "list", rows: 4, help: "One per line." },
      { name: "button_label", label: "Button", kind: "text", half: true },
      {
        name: "enquiry_type", label: "The button asks about", kind: "select", required: true, half: true,
        options: [
          { value: "general", label: "General" }, { value: "service", label: "A service" }, { value: "academy", label: "The Academy" },
          { value: "partnership", label: "A partnership" }, { value: "support", label: "Supporting DMT" },
        ],
      },
      { name: "service_id", label: "About this service", kind: "relation", table: "services" },
      slug, sortOrder, note,
    ],
  },

  // About --------------------------------------------------------------------
  organisation_settings: {
    section: "about", one: "About DMT", many: "About DMT", title: "name", order: "name",
    intro: "The organisation's name, mission and background.", canAdd: false,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      { name: "tagline", label: "Tagline", kind: "text", half: true },
      { name: "descriptor", label: "Description beside the logo", kind: "text", half: true },
      { name: "mission", label: "Mission", kind: "textarea", rows: 4 },
      { name: "background", label: "Background", kind: "textarea", rows: 6 },
      { name: "footer_text", label: "Footer text", kind: "textarea", rows: 3 },
      note,
    ],
  },
  contact_channels: {
    section: "about", one: "Contact", many: "Contacts", title: "label", order: "sort_order",
    intro: "Phone, WhatsApp, email and social pages.", canAdd: true,
    fields: [
      {
        name: "kind", label: "Kind", kind: "select", required: true, half: true,
        options: [
          { value: "whatsapp", label: "WhatsApp" }, { value: "phone", label: "Phone" }, { value: "email", label: "Email" },
          { value: "address", label: "Address" }, { value: "facebook", label: "Facebook" }, { value: "instagram", label: "Instagram" },
          { value: "x", label: "X" }, { value: "youtube", label: "YouTube" }, { value: "other", label: "Other" },
        ],
      },
      { name: "label", label: "Name", kind: "text", required: true, half: true },
      { name: "value", label: "Shown as", kind: "text", help: "The number, address or account name that visitors read." },
      { name: "url", label: "Link", kind: "link", help: "https://…, tel:+60… or mailto:…" },
      { name: "is_primary", label: "The main contact of its kind", kind: "boolean" },
      sortOrder, note,
    ],
  },

  // Services -----------------------------------------------------------------
  services: {
    section: "services", one: "Service", many: "Services", title: "name", order: "sort_order",
    intro: "What DMT offers.", mediaColumn: "service_id", canAdd: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      { name: "summary", label: "Short description", kind: "textarea", rows: 3 },
      { name: "description", label: "Full description", kind: "textarea", rows: 8 },
      { name: "audiences", label: "Who it's for", kind: "list", rows: 3, help: "One per line." },
      timeScope, unconfirmed, slug, sortOrder, note,
    ],
  },
  service_locations: {
    section: "services", one: "Service at a location", many: "Where services run", title: "id", order: "created_at",
    intro: "Which service runs at which location.", canAdd: true,
    fields: [
      { name: "service_id", label: "Service", kind: "relation", table: "services", required: true, half: true },
      { name: "location_id", label: "Location", kind: "relation", table: "locations", required: true, half: true },
      { name: "note", label: "Details", kind: "textarea", rows: 3, help: "Shown on the website." },
      timeScope, unconfirmed, note,
    ],
  },

  // Academy & Locations --------------------------------------------------------
  academy_programmes: {
    section: "academy", one: "Academy programme", many: "Academy programmes", title: "name", order: "sort_order",
    intro: "The DMT Academy and its programmes.", mediaColumn: "programme_id", canAdd: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      { name: "summary", label: "Short description", kind: "textarea", rows: 3 },
      { name: "description", label: "Full description", kind: "textarea", rows: 8 },
      { name: "audience", label: "Who it's for", kind: "text", half: true },
      { name: "duration_text", label: "How long it takes", kind: "text", half: true },
      { name: "partner_id", label: "Run with", kind: "relation", table: "partners" },
      timeScope, unconfirmed, slug, sortOrder, note,
    ],
  },
  academy_intakes: {
    section: "academy", one: "Academy batch", many: "Academy batches", title: "batch_label", order: "created_at",
    intro: "Past and future batches of each programme.", mediaColumn: "intake_id", canAdd: true,
    fields: [
      { name: "programme_id", label: "Programme", kind: "relation", table: "academy_programmes", required: true, half: true },
      { name: "batch_label", label: "Batch", kind: "text", required: true, half: true, help: "Such as Batch 14/26." },
      { name: "location_id", label: "Location", kind: "relation", table: "locations" },
      { name: "starts_on", label: "Starts", kind: "date", half: true },
      { name: "ends_on", label: "Ends", kind: "date", half: true },
      { name: "date_label", label: "Dates in words", kind: "text", help: "Shown instead of the dates, if you fill it in." },
      {
        name: "enrolment_status", label: "Enrolment", kind: "select", required: true, half: true,
        options: [{ value: "not_announced", label: "Not announced" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }],
      },
      { name: "participant_count", label: "Participants", kind: "number", half: true, help: "Only a confirmed number." },
      { name: "summary", label: "Summary", kind: "textarea", rows: 3 },
      timeScope, unconfirmed, note,
    ],
  },
  locations: {
    section: "academy", one: "Location", many: "Locations", title: "name", order: "sort_order",
    intro: "Regions, and the gyms and venues in them.", mediaColumn: "location_id", canAdd: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true, half: true },
      {
        name: "kind", label: "Kind", kind: "select", required: true, half: true,
        options: [{ value: "region", label: "Region or state" }, { value: "gym", label: "Gym" }, { value: "academy", label: "Academy" }, { value: "venue", label: "Venue" }],
      },
      { name: "parent_id", label: "In this region", kind: "relation", table: "locations", only: ["kind", "region"], half: true, help: "Leave empty for a region." },
      { name: "host_partner_id", label: "Hosted by", kind: "relation", table: "partners", half: true },
      { name: "summary", label: "Description", kind: "textarea", rows: 3 },
      { name: "state", label: "State", kind: "text", half: true },
      { name: "city", label: "City", kind: "text", half: true },
      { name: "address", label: "Address", kind: "textarea", rows: 2 },
      { name: "latitude", label: "Latitude", kind: "number", step: "any", half: true, more: true },
      { name: "longitude", label: "Longitude", kind: "number", step: "any", half: true, more: true },
      { name: "show_on_map", label: "Show on the map", kind: "boolean", more: true },
      timeScope, unconfirmed, slug, sortOrder, note,
    ],
  },

  // Impact & Stories -----------------------------------------------------------
  impact_stats: {
    section: "impact", one: "Impact figure", many: "Impact figures", title: "label", order: "sort_order",
    intro: "The numbers on the website. Enter only figures DMT can back up.", canAdd: true,
    fields: [
      { name: "label", label: "What it counts", kind: "text", required: true },
      { name: "value", label: "Figure", kind: "number", step: "any", half: true, toPublish: true },
      { name: "suffix", label: "After the figure", kind: "text", half: true, help: "Such as + or %." },
      { name: "basis", label: "How it was counted", kind: "textarea", rows: 3, help: "Visitors can read this." },
      { name: "period_label", label: "Period", kind: "text", half: true, help: "Such as 2023 to 2026." },
      { name: "as_of", label: "Correct on", kind: "date", half: true },
      slug, sortOrder, note,
    ],
  },
  success_stories: {
    section: "impact", one: "Success story", many: "Success stories", title: "title", order: "sort_order",
    intro: "Real people, with their agreement. A story can't be published without recorded consent.",
    mediaColumn: "story_id", canAdd: true, needsConsent: true,
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "display_name", label: "Name to show", kind: "text", half: true, help: "The name the person agreed to. It needn't be their real one." },
      {
        name: "category", label: "Kind of story", kind: "select", half: true,
        options: [
          { value: "employment", label: "Employment" }, { value: "further_education", label: "Further education" },
          { value: "athlete_development", label: "Athlete development" }, { value: "other", label: "Other" },
        ],
      },
      { name: "summary", label: "Summary", kind: "textarea", rows: 3 },
      { name: "body", label: "Story", kind: "textarea", rows: 10 },
      { name: "quote", label: "Quote", kind: "textarea", rows: 3, help: "Their own words." },
      { name: "programme_id", label: "Programme", kind: "relation", table: "academy_programmes", half: true },
      { name: "location_id", label: "Location", kind: "relation", table: "locations", half: true },
      slug, sortOrder, note,
    ],
  },

  // Partners -------------------------------------------------------------------
  partners: {
    section: "partners", one: "Partner", many: "Partners", title: "name", order: "sort_order",
    intro: "Organisations DMT works with. Each must agree before its name and logo are shown.", mediaColumn: "partner_id", canAdd: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      {
        name: "type", label: "Kind", kind: "select", half: true,
        options: [
          { value: "company", label: "Company" }, { value: "university", label: "University" }, { value: "government", label: "Government" },
          { value: "ngo", label: "NGO" }, { value: "sports_organisation", label: "Sports organisation" }, { value: "other", label: "Other" },
        ],
      },
      { name: "website_url", label: "Website", kind: "link", half: true },
      { name: "permission_confirmed_at", label: "Agreed to be shown on", kind: "date", internal: true, toPublish: true, help: "The day the partner agreed to its name and logo being shown." },
      slug, sortOrder, note,
    ],
  },
  partnerships: {
    section: "partners", one: "Partnership", many: "Partnerships", title: "title", order: "sort_order",
    intro: "Workshops, events and programmes done with partners.", mediaColumn: "partnership_id", canAdd: true,
    fields: [
      { name: "partner_id", label: "Partner", kind: "relation", table: "partners", required: true, half: true },
      { name: "title", label: "Title", kind: "text", required: true, half: true },
      { name: "summary", label: "Text", kind: "textarea", rows: 3 },
      { name: "starts_on", label: "Starts", kind: "date", half: true },
      { name: "ends_on", label: "Ends", kind: "date", half: true },
      { name: "date_label", label: "Dates in words", kind: "text", help: "Shown instead of the dates, if you fill it in." },
      { name: "service_id", label: "Service", kind: "relation", table: "services", half: true },
      { name: "location_id", label: "Location", kind: "relation", table: "locations", half: true },
      { name: "is_featured", label: "Show on the homepage", kind: "boolean" },
      timeScope, unconfirmed, sortOrder, note,
    ],
  },

  // News -----------------------------------------------------------------------
  articles: {
    section: "news", one: "News article", many: "News articles", title: "title", order: "sort_order",
    intro: "News, events and updates.", mediaColumn: "article_id", canAdd: true,
    fields: [
      { name: "title", label: "Title", kind: "text", required: true },
      { name: "summary", label: "Summary", kind: "textarea", rows: 3, help: "Shown on the homepage card." },
      { name: "body", label: "Article", kind: "textarea", rows: 12 },
      { name: "category_id", label: "Category", kind: "relation", table: "article_categories", half: true },
      { name: "source_url", label: "Original post", kind: "link", half: true, help: "Such as the Instagram post." },
      { name: "event_date", label: "Date", kind: "date", half: true },
      {
        name: "date_precision", label: "How exact is the date?", kind: "select", half: true,
        options: [{ value: "day", label: "The exact day" }, { value: "month", label: "Only the month" }, { value: "year", label: "Only the year" }],
      },
      { name: "date_label", label: "Date in words", kind: "text", help: "Shown instead of the date, such as 13–15 Oct 2026." },
      { name: "partnership_id", label: "About this partnership", kind: "relation", table: "partnerships", more: true },
      { name: "location_id", label: "At this location", kind: "relation", table: "locations", half: true, more: true },
      { name: "intake_id", label: "About this batch", kind: "relation", table: "academy_intakes", half: true, more: true },
      slug, sortOrder, note,
    ],
  },

  // Media ----------------------------------------------------------------------
  media_assets: {
    section: "media", one: "File", many: "Media library", title: "path", order: "created_at",
    intro: "Photos, videos and documents.", canAdd: false, needsConsent: true,
    fields: [
      { name: "alt_text", label: "Alt text", kind: "textarea", rows: 2, toPublish: true, help: "Describe what the picture shows, for people who can't see it." },
      { name: "credit", label: "Credit", kind: "text", help: "The photographer or owner, if they should be named." },
      {
        name: "rights_status", label: "Rights", kind: "select", required: true, internal: true, toPublish: true, half: true,
        options: [
          { value: "unknown", label: "Not known yet" }, { value: "owned", label: "DMT owns it" }, { value: "licensed", label: "Licensed" },
          { value: "permission_given", label: "The owner gave permission" }, { value: "ai_generated", label: "Made with AI" }, { value: "mockup", label: "From a mockup: can't be published" },
        ],
      },
      { name: "poster_media_id", label: "Still picture for a video", kind: "relation", table: "media_assets", only: ["kind", "image"], half: true },
      { name: "needs_consent", label: "Shows people who can be recognised, so consent is needed", kind: "boolean", internal: true },
      note,
    ],
  },

  // Chatbot --------------------------------------------------------------------
  knowledge_entries: {
    section: "chatbot", one: "Question", many: "Questions & answers", title: "question", order: "sort_order",
    intro: "What the chatbot may answer. It needs an answer, or a linked source, before it can be published.", canAdd: true,
    fields: [
      { name: "question", label: "Question", kind: "text", required: true },
      { name: "answer", label: "Answer", kind: "textarea", rows: 6 },
      { name: "topic_id", label: "Topic", kind: "relation", table: "chat_topics" },
      { name: "keywords", label: "Other words people use", kind: "list", rows: 4, help: "One per line, in English or Malay. They help the chatbot find this." },
      { ...timeScope, toPublish: false }, unconfirmed, sortOrder, note,
    ],
  },
  chat_topics: {
    section: "chatbot", one: "Menu topic", many: "Menu topics", title: "label", order: "sort_order",
    intro: "The buttons the chatbot offers.", canAdd: true,
    fields: [
      { name: "label", label: "Button text", kind: "text", required: true, half: true },
      { name: "parent_id", label: "Under this topic", kind: "relation", table: "chat_topics", half: true, help: "Leave empty for a main topic." },
      { name: "intro", label: "What the chatbot says first", kind: "textarea", rows: 3 },
      {
        name: "lists_content", label: "Then it lists", kind: "select",
        options: [
          { value: "services", label: "Services" }, { value: "locations", label: "Locations" }, { value: "academy_programmes", label: "Academy programmes" },
          { value: "impact_stats", label: "Impact figures" }, { value: "success_stories", label: "Success stories" }, { value: "partnerships", label: "Partnerships" },
          { value: "articles", label: "News" }, { value: "involvement_options", label: "Ways to get involved" }, { value: "contact_channels", label: "Contacts" },
        ],
      },
      slug, sortOrder, note,
    ],
  },
});

export type ContentKey =
  | "hero_slides" | "site_content_blocks" | "involvement_options" | "organisation_settings" | "contact_channels"
  | "services" | "service_locations" | "academy_programmes" | "academy_intakes" | "locations" | "impact_stats"
  | "success_stories" | "partners" | "partnerships" | "articles" | "media_assets" | "knowledge_entries" | "chat_topics";

export const CONTENT_KEYS = Object.keys(CONTENT) as ContentKey[];

/** Checks a name that came from an address or a form. */
export function isContentKey(key: unknown): key is ContentKey {
  return typeof key === "string" && Object.hasOwn(CONTENT, key);
}

export const contentType = (key: ContentKey): ContentType => CONTENT[key];

export const SECTIONS: Record<Section, { title: string; intro: string }> = {
  homepage: { title: "Homepage", intro: "The slides, headings and cards on the homepage." },
  about: { title: "About DMT", intro: "Who DMT is, and how to get in touch." },
  services: { title: "Services", intro: "What DMT offers, and where." },
  academy: { title: "Academy & Locations", intro: "Programmes, batches and places." },
  impact: { title: "Impact & Stories", intro: "Confirmed figures and the people behind them." },
  partners: { title: "Partners", intro: "Partner organisations and the work done together." },
  news: { title: "News & Updates", intro: "Articles and events." },
  media: { title: "Media Library", intro: "Photos, videos and documents." },
  chatbot: { title: "Chatbot (FAQs)", intro: "Questions, answers and the chatbot's menu." },
};

/** What DMT's own staff work on. The rest of the website is for administrators. */
export const NEWS_TYPES: ContentKey[] = ["articles", "media_assets"];

export const typesOf = (section: Section) => CONTENT_KEYS.filter((key) => CONTENT[key].section === section);

export const STATUS_NAMES: Record<Status, string> = {
  draft: "Draft", in_review: "In review", published: "Published", archived: "Archived",
};

/** Readable names for the section texts, whose own names are codes such as "news.header". */
const BLOCK_PARTS: Record<string, string> = { header: "heading", cta: "call to action", recent: "recent engagements", who: "who can get involved", welcome: "welcome message" };
const BLOCK_SECTIONS: Record<string, string> = {
  impact: "Impact at a Glance", stories: "Success stories", programmes: "Programmes & Services", reach: "Reach", news: "News & Updates",
  partners: "Partners", locations: "Where We Work", involved: "Get Involved", contact: "Contact", chatbot: "Chatbot",
};

type Named = { name?: string | null } | null | undefined;

/** A record's name in lists and headings. */
export function titleOf(key: ContentKey, row: Record<string, unknown>): string {
  if (key === "service_locations") {
    return `${(row.services as Named)?.name ?? "Service"} at ${(row.locations as Named)?.name ?? "a location"}`;
  }
  if (key === "site_content_blocks") {
    const [section, part] = String(row.key).split(".");
    return `${BLOCK_SECTIONS[section] ?? section}: ${BLOCK_PARTS[part] ?? part ?? "text"}`;
  }
  if (key === "media_assets") {
    const alt = String(row.alt_text ?? "").trim();
    // The file's own name: uploads are stored as folder/code-name.jpg.
    return alt || String(row.path).split("/").pop()!.replace(/^[0-9a-f]{8}-/, "");
  }
  return String(row[CONTENT[key].title] ?? "").replace(/\s+/g, " ") || "Untitled";
}

/** The columns titleOf needs. */
export function titleColumns(key: ContentKey): string {
  if (key === "service_locations") return "services(name),locations(name)";
  if (key === "media_assets") return "path,alt_text";
  return CONTENT[key].title;
}
