import type {
  ChatFigure, ChatGuide, ChatLink, ChatNode, ContactRow, EntryRow, GuideRows, ListedContent, SourceRow, StatRow, TimeScope,
} from "./types";

/**
 * Turns the published records into the guided chatbot: its menu, its buttons and
 * what each one answers. Every fact comes from a record. The sentences written
 * here only guide the visitor, or say that something isn't confirmed.
 */

/** The text shown when DMT has published nothing to answer with. */
export const NOTHING_CONFIRMED = "We don’t have confirmed information about this yet. Please contact DMT and the team will help you.";
const CHOOSE = "Choose one to find out more:";
const GREETING = "Hello! Choose a topic and we’ll show you what we can tell you about it.";
const LATEST_ARTICLES = 6;

/** The page's own Contact section: always there, whatever is published. */
const CONTACT_SECTION: ChatLink = { kind: "page", label: "See how to contact DMT", href: "/#contact" };

/** Only the kinds of address the database accepts (its link_target type). */
export function safeHref(url: string | null | undefined): string | undefined {
  return url && /^(\/([^/\\]|$)|#|https:\/\/|mailto:|tel:)/.test(url) && !/\s/.test(url) ? url : undefined;
}

/** "a\n\nb" → two paragraphs. Single line breaks stay inside their paragraph. */
const paragraphs = (...texts: (string | null | undefined)[]) =>
  texts.flatMap((text) => (text ?? "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)).map((text) => text.trim()).filter(Boolean);

const unique = <T>(list: T[]) => [...new Set(list)];
const byOrder = <T extends { sort_order: number }>(rows: T[]) => [...rows].sort((a, b) => a.sort_order - b.sort_order);
const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));
const digits = (text: string) => text.replace(/\D/g, "");

function contactLink(row: ContactRow): ChatLink {
  const { kind, label, value } = row;
  let href = safeHref(row.url);
  if (!href && value) {
    if (kind === "email") href = safeHref(`mailto:${value.trim()}`);
    if (kind === "phone" && digits(value)) href = `tel:${value.trim().startsWith("+") ? "+" : ""}${digits(value)}`;
    if (kind === "whatsapp" && value.trim().startsWith("+")) href = `https://wa.me/${digits(value)}`;
  }
  return { kind, label, ...(value && value !== label ? { detail: value } : {}), ...(href ? { href } : {}) };
}

/** A link added to an answer has no name of its own, so it is named after where it goes. */
function sourceLink(url: string, contacts: ChatLink[]): ChatLink | null {
  const href = safeHref(url);
  if (!href) return null;
  const known = contacts.find((contact) => contact.href === href);
  if (known) return known;
  if (href.startsWith("mailto:")) return { kind: "email", label: "Send an email", detail: href.slice(7).split("?")[0], href };
  if (href.startsWith("tel:")) return { kind: "phone", label: "Call", detail: href.slice(4), href };
  if (!href.startsWith("https:")) {
    return { kind: "page", label: "See it on this website", href: href.startsWith("#") ? `/${href}` : href };
  }
  const host = URL.canParse(href) ? new URL(href).hostname.replace(/^www\./, "") : "";
  if (!host) return null;
  if (host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com")) return { kind: "whatsapp", label: "Chat on WhatsApp", href };
  return { kind: "other", label: `Open ${host}`, href };
}

function figure(stat: StatRow): ChatFigure | null {
  if (stat.value === null) return null;
  const when = stat.period_label ?? (stat.as_of ? `as of ${stat.as_of}` : null);
  const note = [stat.basis, when].filter(Boolean).join(", ");
  return { value: `${stat.value.toLocaleString("en-MY")}${stat.suffix ?? ""}`, label: stat.label, ...(note ? { note } : {}) };
}

/** Planned is said first: nobody should turn up for something that hasn't started. */
function timing(...scopes: (TimeScope | undefined)[]): ChatNode["timing"] {
  return scopes.includes("planned") ? "planned" : scopes.includes("historical") ? "historical" : undefined;
}

const RECORDS = [
  ["service_id", "service"], ["location_id", "location"], ["programme_id", "programme"], ["intake_id", "intake"], ["stat_id", "stat"],
  ["story_id", "story"], ["partner_id", "partner"], ["partnership_id", "partnership"], ["article_id", "article"], ["option_id", "option"],
] as const satisfies readonly (readonly [keyof SourceRow, string])[];

/** The record a source points to, as the id of its node ("service:…"). Null for a plain link. */
function recordOf(source: SourceRow): string | null {
  for (const [column, name] of RECORDS) if (source[column]) return `${name}:${source[column]}`;
  return null;
}

export function buildGuide(rows: GuideRows): ChatGuide {
  const allContacts = byOrder(rows.contacts).map(contactLink);
  const main = byOrder(rows.contacts).filter((row) => row.is_primary && ["whatsapp", "phone", "email"].includes(row.kind)).map(contactLink);
  const contacts = main.length ? main : [CONTACT_SECTION];

  const nodes: Record<string, ChatNode> = {};
  const add = (id: string, label: string, parts: Partial<Omit<ChatNode, "id" | "label">> = {}) => {
    nodes[id] = { id, label, text: [], figures: [], unconfirmed: [], links: [], options: [], ...parts };
  };

  const locations = byId(rows.locations);
  const services = byId(rows.services);
  const partners = byId(rows.partners);

  // Questions -----------------------------------------------------------------
  const sourcesOf = new Map<string, SourceRow[]>();
  for (const source of rows.sources) sourcesOf.set(source.entry_id, [...(sourcesOf.get(source.entry_id) ?? []), source]);
  const recordsOf = (entry: EntryRow) => unique((sourcesOf.get(entry.id) ?? []).map(recordOf).filter((id) => id !== null));
  const entries = byOrder(rows.entries);
  /** Questions about one record only are offered beside it too. One that covers several is not. */
  const questionsAbout = (record: string) => entries
    .filter((entry) => { const about = recordsOf(entry); return about.length === 1 && about[0] === record; })
    // Without an answer of its own it would only repeat the record.
    .filter((entry) => entry.answer?.trim() || (sourcesOf.get(entry.id) ?? []).some((source) => source.source_url))
    .map((entry) => `question:${entry.id}`);

  // Records -------------------------------------------------------------------
  const places = rows.serviceLocations.filter((row) => services.has(row.service_id) && locations.has(row.location_id));
  for (const service of rows.services) {
    const here = places.filter((row) => row.service_id === service.id);
    add(`service:${service.id}`, service.name, {
      text: [
        ...paragraphs(service.summary, service.description),
        ...(service.audiences.length ? [`For: ${service.audiences.join(", ")}`] : []),
        ...here.filter((row) => row.note).map((row) => `${locations.get(row.location_id)!.name}: ${row.note}`),
      ],
      timing: timing(service.time_scope),
      unconfirmed: service.unconfirmed_details,
      options: [...questionsAbout(`service:${service.id}`), ...here.map((row) => `location:${row.location_id}`)],
    });
  }
  for (const place of rows.locations) {
    const here = places.filter((row) => row.location_id === place.id);
    add(`location:${place.id}`, place.name, {
      text: [
        ...paragraphs(place.summary),
        ...(place.address ? [place.address] : []),
        ...here.filter((row) => row.note).map((row) => `${services.get(row.service_id)!.name}: ${row.note}`),
      ],
      timing: timing(place.time_scope),
      unconfirmed: place.unconfirmed_details,
      options: [
        ...byOrder(rows.locations).filter((other) => other.parent_id === place.id).map((other) => `location:${other.id}`),
        ...questionsAbout(`location:${place.id}`),
        ...here.map((row) => `service:${row.service_id}`),
      ],
    });
  }
  const batchText = (batch: GuideRows["intakes"][number]) => {
    const place = batch.location_id ? locations.get(batch.location_id)?.name : undefined;
    const about = [
      batch.date_label, place, batch.participant_count === null ? null : `${batch.participant_count} participants`,
      batch.enrolment_status === "open" ? "enrolment open" : batch.enrolment_status === "closed" ? "enrolment closed" : null,
      batch.time_scope === "planned" ? "planned" : batch.time_scope === "historical" ? "completed" : null,
    ].filter(Boolean).join(", ");
    return [`${batch.batch_label}${about ? ` (${about})` : ""}`, batch.summary].filter(Boolean).join(": ");
  };
  for (const programme of rows.programmes) {
    add(`programme:${programme.id}`, programme.name, {
      text: [
        ...paragraphs(programme.summary, programme.description),
        ...(programme.audience ? [`For: ${programme.audience}`] : []),
        ...(programme.duration_text ? [`Duration: ${programme.duration_text}`] : []),
        ...rows.intakes.filter((batch) => batch.programme_id === programme.id).map(batchText),
      ],
      timing: timing(programme.time_scope),
      unconfirmed: programme.unconfirmed_details,
      options: questionsAbout(`programme:${programme.id}`),
    });
  }
  for (const batch of rows.intakes) {
    add(`intake:${batch.id}`, batch.batch_label, { text: [batchText(batch)], timing: timing(batch.time_scope), unconfirmed: batch.unconfirmed_details });
  }
  for (const stat of rows.stats) {
    const value = figure(stat);
    if (value) add(`stat:${stat.id}`, stat.label, { figures: [value] });
  }
  for (const story of rows.stories) {
    add(`story:${story.id}`, story.title, {
      text: [
        ...(story.display_name ? [story.display_name] : []),
        ...paragraphs(story.summary, story.body),
        ...(story.quote ? [`“${story.quote.trim().replace(/^["“]|["”]$/g, "")}”`] : []),
      ],
      options: questionsAbout(`story:${story.id}`),
    });
  }
  for (const partner of rows.partners) {
    const href = safeHref(partner.website_url);
    add(`partner:${partner.id}`, partner.name, {
      text: [`${partner.name} is one of DMT’s partners.`],
      links: href ? [{ kind: "other", label: `Visit ${partner.name}`, href }] : [],
      options: byOrder(rows.partnerships).filter((work) => work.partner_id === partner.id).map((work) => `partnership:${work.id}`),
    });
  }
  for (const work of rows.partnerships) {
    const partner = partners.get(work.partner_id)?.name;
    add(`partnership:${work.id}`, partner ? `${partner}: ${work.title}` : work.title, {
      text: [...paragraphs(work.summary), ...(work.date_label ? [`When: ${work.date_label}`] : [])],
      timing: timing(work.time_scope),
      unconfirmed: work.unconfirmed_details,
      options: questionsAbout(`partnership:${work.id}`),
    });
  }
  for (const article of rows.articles) {
    const href = safeHref(article.source_url);
    add(`article:${article.id}`, article.title, {
      text: [...(article.date_label ? [article.date_label] : []), ...paragraphs(article.summary, article.body)],
      links: href ? [{ kind: "other", label: "Read the original post", href }] : [],
    });
  }
  for (const option of rows.options) {
    add(`option:${option.id}`, option.title, {
      text: [...paragraphs(option.summary), ...(option.features.length ? [`Includes: ${option.features.join(", ")}`] : [])],
      links: contacts,
      options: questionsAbout(`option:${option.id}`),
    });
  }

  for (const entry of entries) {
    const sources = sourcesOf.get(entry.id) ?? [];
    const records = recordsOf(entry).map((id) => nodes[id]).filter((node) => node !== undefined);
    const own = paragraphs(entry.answer);
    const only = records.length === 1 ? records[0] : null;
    add(`question:${entry.id}`, entry.question, {
      ...(entry.keywords.length ? { keywords: entry.keywords } : {}),
      text: own.length ? own : only ? only.text : [],
      // The records' own warnings always come along, whatever the answer says.
      figures: records.flatMap((node) => node.figures),
      timing: timing(entry.time_scope, ...(only ? [only.timing] : [])),
      unconfirmed: unique([...entry.unconfirmed_details, ...(only ? only.unconfirmed : [])]),
      links: unique([
        ...sources.flatMap((source) => {
          if (!source.source_url) return [];
          // A link to the Contact section stands for "ask DMT": the contacts themselves, once they are published.
          if (/^\/?#contact$/.test(source.source_url)) return contacts;
          return sourceLink(source.source_url, allContacts) ?? [];
        }),
        ...(only ? only.links : []),
      ]),
      // Several records: one button each. A figure has been shown already.
      options: records.length > 1 ? records.filter((node) => !node.figures.length).map((node) => node.id) : [],
    });
  }

  // Topics --------------------------------------------------------------------
  const listed: Record<Exclude<ListedContent, "impact_stats" | "contact_channels">, () => string[]> = {
    services: () => byOrder(rows.services).map((row) => `service:${row.id}`),
    // The regions; their places follow from them.
    locations: () => byOrder(rows.locations.filter((row) => !row.parent_id || !locations.has(row.parent_id))).map((row) => `location:${row.id}`),
    academy_programmes: () => byOrder(rows.programmes).map((row) => `programme:${row.id}`),
    success_stories: () => byOrder(rows.stories).map((row) => `story:${row.id}`),
    partnerships: () => byOrder(rows.partnerships).map((row) => `partnership:${row.id}`),
    articles: () => byOrder(rows.articles).slice(0, LATEST_ARTICLES).map((row) => `article:${row.id}`),
    involvement_options: () => byOrder(rows.options).map((row) => `option:${row.id}`),
  };
  for (const topic of rows.topics) {
    const list = topic.lists_content;
    add(`topic:${topic.id}`, topic.label, {
      slug: topic.slug,
      text: paragraphs(topic.intro),
      figures: list === "impact_stats" ? byOrder(rows.stats).map(figure).filter((value) => value !== null) : [],
      links: list !== "contact_channels" ? [] : allContacts.length ? allContacts : contacts,
      options: [
        ...(list && list !== "impact_stats" && list !== "contact_channels" ? listed[list]() : []),
        ...entries.filter((entry) => entry.topic_id === topic.id).map((entry) => `question:${entry.id}`),
        ...byOrder(rows.topics).filter((sub) => sub.parent_id === topic.id).map((sub) => `topic:${sub.id}`),
      ],
    });
  }

  // Nothing is left without an answer, and "ask DMT" always comes with a way to.
  for (const node of Object.values(nodes)) {
    const isTopic = node.id.startsWith("topic:");
    const empty = !node.text.length && !node.figures.length && !node.links.length;
    if (empty) {
      // A region with places in it, or a topic with buttons, leads on to them.
      node.text = [node.options.length && (isTopic || !node.id.startsWith("service:")) ? CHOOSE : NOTHING_CONFIRMED];
    } else if (isTopic && !node.text.length && node.links.length) {
      node.text = [allContacts.length ? "Here is how to reach DMT:" : "This website’s Contact section shows how to reach the team:"];
    }
    const asksDmt = node.text[0] === NOTHING_CONFIRMED || node.unconfirmed.length > 0 || node.timing === "planned"
      // Someone reading about a service may want to arrange it.
      || node.id.startsWith("service:");
    if (asksDmt && !node.links.length) {
      // A service with its own booking link shows that one, so nobody books in the wrong place.
      const own = node.id.startsWith("service:") ? node.options.filter((id) => id.startsWith("question:")).flatMap((id) => nodes[id].links) : [];
      node.links = own.length ? unique(own) : contacts;
    }
  }

  const heading = [rows.welcome?.headline_lead, rows.welcome?.headline_accent].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  const welcome = paragraphs(rows.welcome?.body);
  return {
    welcome: { ...(heading ? { title: heading } : {}), text: welcome.length ? welcome : [GREETING] },
    menu: byOrder(rows.topics).filter((topic) => !topic.parent_id).map((topic) => `topic:${topic.id}`),
    nodes,
    contacts,
  };
}
