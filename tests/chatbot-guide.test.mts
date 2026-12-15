import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTHING_CONFIRMED, buildGuide, safeHref } from "../src/lib/chatbot/guide.ts";
import type { ContactRow, EntryRow, GuideRows, LocationRow, ServiceRow, SourceRow, TopicRow } from "../src/lib/chatbot/types.ts";

const scoped = { time_scope: null, unconfirmed_details: [], sort_order: 0 };
const topic = (id: string, more: Partial<TopicRow> = {}): TopicRow => ({ id, parent_id: null, slug: id, label: id, intro: null, lists_content: null, sort_order: 0, ...more });
const service = (id: string, more: Partial<ServiceRow> = {}): ServiceRow => ({ id, name: id, summary: null, description: null, audiences: [], ...scoped, ...more });
const place = (id: string, more: Partial<LocationRow> = {}): LocationRow => ({ id, name: id, kind: "region", parent_id: null, city: null, address: null, summary: null, ...scoped, ...more });
const entry = (id: string, more: Partial<EntryRow> = {}): EntryRow => ({ id, topic_id: null, question: `${id}?`, answer: null, keywords: [], ...scoped, ...more });
const source = (entry_id: string, more: Partial<SourceRow>): SourceRow => ({
  entry_id, service_id: null, location_id: null, programme_id: null, intake_id: null, stat_id: null, story_id: null, partner_id: null,
  partnership_id: null, article_id: null, option_id: null, source_url: null, ...more,
});
const contact = (more: Partial<ContactRow>): ContactRow => ({ kind: "whatsapp", label: "DMT on WhatsApp", value: null, url: null, is_primary: false, sort_order: 0, ...more });
const rows = (more: Partial<GuideRows> = {}): GuideRows => ({
  welcome: null, topics: [], entries: [], sources: [], services: [], locations: [], serviceLocations: [], programmes: [], intakes: [],
  stats: [], stories: [], partners: [], partnerships: [], articles: [], options: [], contacts: [], ...more,
});

test("nothing published: an empty menu, a greeting and still a way to reach DMT", () => {
  const guide = buildGuide(rows());
  assert.deepEqual(guide.menu, []);
  assert.equal(guide.welcome.text.length, 1);
  assert.deepEqual(guide.contacts.map((link) => link.href), ["/#contact"]);
});

test("the menu follows the topics' order, and subtopics stay under their topic", () => {
  const guide = buildGuide(rows({ topics: [topic("b", { sort_order: 2 }), topic("a", { sort_order: 1 }), topic("sub", { parent_id: "a" }), topic("orphan", { parent_id: "a-draft" })] }));
  assert.deepEqual(guide.menu, ["topic:a", "topic:b"]);
  assert.deepEqual(guide.nodes["topic:a"].options, ["topic:sub"]);
});

test("a topic lists live records, then its questions", () => {
  const guide = buildGuide(rows({
    topics: [topic("t", { lists_content: "services" })],
    services: [service("gym", { sort_order: 1, summary: "One.\n\nTwo." }), service("mobile", { sort_order: 2, audiences: ["Schools", "Companies"] })],
    entries: [entry("q", { topic_id: "t", answer: "Yes." })],
  }));
  assert.deepEqual(guide.nodes["topic:t"].options, ["service:gym", "service:mobile", "question:q"]);
  assert.deepEqual(guide.nodes["service:gym"].text, ["One.", "Two."]);
  assert.deepEqual(guide.nodes["service:mobile"].text, ["For: Schools, Companies"]);
  assert.equal(guide.nodes["service:gym"].links[0].href, "/#contact", "a described service still says how to arrange it");
});

test("a record with nothing to say gets the safe answer and a contact, never an empty bubble", () => {
  const guide = buildGuide(rows({ topics: [topic("stories", { lists_content: "success_stories" })], services: [service("gym")] }));
  for (const id of ["service:gym", "topic:stories"]) {
    assert.deepEqual(guide.nodes[id].text, [NOTHING_CONFIRMED]);
    assert.equal(guide.nodes[id].links[0].href, "/#contact");
  }
});

test("planned places say so, with what isn't confirmed, also when reached through a question", () => {
  const guide = buildGuide(rows({
    locations: [
      place("kedah", { time_scope: "planned" }),
      place("aiu", { kind: "gym", parent_id: "kedah", summary: "DMT will manage the gym.", time_scope: "planned", unconfirmed_details: ["Prices"] }),
    ],
    topics: [topic("t", { lists_content: "locations" })],
    entries: [entry("q", { answer: "Yes, it will.", time_scope: "current" }), entry("bare")],
    sources: [source("q", { location_id: "aiu" }), source("bare", { location_id: "aiu" })],
  }));
  assert.deepEqual(guide.nodes["topic:t"].options, ["location:kedah"]);
  assert.deepEqual(guide.nodes["location:kedah"].options, ["location:aiu"]);
  for (const id of ["location:aiu", "question:q", "question:bare"]) {
    assert.equal(guide.nodes[id].timing, "planned", id);
    assert.deepEqual(guide.nodes[id].unconfirmed, ["Prices"], id);
    assert.equal(guide.nodes[id].links.length, 1, id);
  }
  assert.deepEqual(guide.nodes["question:bare"].text, ["DMT will manage the gym."]);
  assert.deepEqual(guide.nodes["location:aiu"].options, ["question:q"], "a question that only repeats the place isn't offered beside it");
});

test("a question over several records offers each; a withdrawn source leaves the safe answer", () => {
  const guide = buildGuide(rows({
    services: [service("a"), service("b")],
    entries: [entry("many"), entry("gone")],
    sources: [source("many", { service_id: "a" }), source("many", { service_id: "b" }), source("gone", { story_id: "withdrawn" })],
  }));
  assert.deepEqual(guide.nodes["question:many"].options, ["service:a", "service:b"]);
  assert.deepEqual(guide.nodes["question:gone"].text, [NOTHING_CONFIRMED]);
  assert.deepEqual(guide.nodes["service:a"].options, []);
});

test("a service's booking link comes from its question", () => {
  const guide = buildGuide(rows({
    services: [service("gym")],
    entries: [entry("book", { answer: "On WhatsApp." })],
    sources: [source("book", { service_id: "gym" }), source("book", { source_url: "https://wa.me/60100000000" })],
  }));
  assert.deepEqual(guide.nodes["service:gym"].options, ["question:book"]);
  assert.deepEqual(guide.nodes["question:book"].links, [{ kind: "whatsapp", label: "Chat on WhatsApp", href: "https://wa.me/60100000000" }]);
  assert.deepEqual(guide.nodes["service:gym"].links, guide.nodes["question:book"].links, "shown on the service itself, instead of DMT's contacts");
});

test("a link to the Contact section becomes DMT's contacts", () => {
  const ask = { entries: [entry("ask", { answer: "Ask us." })], sources: [source("ask", { source_url: "#contact" })] };
  assert.deepEqual(buildGuide(rows(ask)).nodes["question:ask"].links.map((link) => link.href), ["/#contact"]);
  const guide = buildGuide(rows({ ...ask, contacts: [contact({ kind: "email", value: "a@example.test", is_primary: true })] }));
  assert.deepEqual(guide.nodes["question:ask"].links.map((link) => link.href), ["mailto:a@example.test"]);
});

test("a service with two questions that end with the contacts shows them once", () => {
  const guide = buildGuide(rows({
    services: [service("mobile", { summary: "Mobile." })],
    entries: [entry("a", { answer: "A." }), entry("b", { answer: "B." })],
    sources: ["a", "b"].flatMap((id) => [source(id, { service_id: "mobile" }), source(id, { source_url: "#contact" })]),
  }));
  assert.deepEqual(guide.nodes["service:mobile"].links.map((link) => link.href), ["/#contact"]);
});

test("figures show their value and basis; one without a value isn't shown", () => {
  const stat = { suffix: "+", basis: "Graduates", period_label: "2020–2026", as_of: null, sort_order: 0 };
  const guide = buildGuide(rows({
    topics: [topic("impact", { lists_content: "impact_stats" })],
    stats: [{ id: "1", label: "Youth", value: 1400, ...stat }, { id: "2", label: "Unknown", value: null, ...stat }, { id: "3", label: "None", value: 0, ...stat, suffix: null }],
  }));
  assert.deepEqual(guide.nodes["topic:impact"].figures.map((f) => [f.value, f.label]), [["1,400+", "Youth"], ["0", "None"]]);
  assert.equal(guide.nodes["topic:impact"].figures[0].note, "Graduates, 2020–2026");
});

test("contacts: links are made from the value when there is no address, and the main ones are offered elsewhere", () => {
  const guide = buildGuide(rows({
    topics: [topic("ask", { lists_content: "contact_channels" })],
    services: [service("gym")],
    contacts: [
      contact({ value: "+60 10-000 0000", is_primary: true, sort_order: 1 }),
      contact({ kind: "email", label: "Email", value: "hello@example.test", sort_order: 2 }),
      contact({ kind: "address", label: "Office", value: "Kuala Lumpur", sort_order: 3 }),
    ],
  }));
  assert.deepEqual(guide.nodes["topic:ask"].links.map((link) => link.href), ["https://wa.me/60100000000", "mailto:hello@example.test", undefined]);
  assert.deepEqual(guide.nodes["service:gym"].links.map((link) => link.label), ["DMT on WhatsApp"]);
});

test("only the kinds of link the database accepts get through", () => {
  for (const good of ["https://example.test/a", "/news", "#contact", "mailto:a@example.test", "tel:+60100000000"]) assert.equal(safeHref(good), good);
  for (const bad of ["javascript:alert(1)", "http://example.test", "//example.test", "/\\example.test", "data:text/html,x", "https://a b", "", null]) assert.equal(safeHref(bad), undefined);
});

test("every button leads somewhere", () => {
  const guide = buildGuide(rows({
    topics: [topic("t", { lists_content: "partnerships" })],
    partners: [{ id: "p", name: "Partner", website_url: "javascript:alert(1)" }],
    partnerships: [{ id: "w", partner_id: "p", title: "Workshop", summary: "Text", date_label: "2025", ...scoped }],
    services: [service("s")], locations: [place("l")],
    serviceLocations: [{ service_id: "s", location_id: "l", note: "Weekly", ...scoped }, { service_id: "s", location_id: "draft", note: null, ...scoped }],
  }));
  for (const node of Object.values(guide.nodes)) {
    for (const option of node.options) assert.ok(guide.nodes[option], `${node.id} → ${option}`);
    assert.ok(node.text.length || node.figures.length, node.id);
  }
  assert.deepEqual(guide.nodes["partner:p"].links, []);
  assert.deepEqual(guide.nodes["service:s"].text, ["l: Weekly"]);
});
