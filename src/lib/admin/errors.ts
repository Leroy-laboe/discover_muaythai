type DatabaseError = { code?: string; message: string };

/** Each rule of the database that a form can run into, in words that say what to do. */
const RULES: [test: string, message: string][] = [
  ["link_target", "Links must start with https://, / (a page on this site), # (a section), mailto: or tel:, without spaces."],
  ["slug_check", "The web name may only have lower-case letters, numbers and single hyphens, like youth-camp-2026."],
  ["partner_published_has_permission", "Record when the partner agreed to its name and logo being shown before publishing."],
  ["contact_published_has_detail", "Add the number, address or link before publishing."],
  ["has_time_scope", "Choose whether this is current, planned or historical before publishing."],
  ["stat_published_has_value", "Enter the confirmed figure before publishing."],
  ["media_published_has_rights", "Say who owns this file (Rights) before publishing. Mockup images can't be published."],
  ["media_published_has_alt_text", "Describe the image (Alt text) before publishing, for people who can't see it."],
  ["media_published_is_public", "This file is not in the public folder yet. Use the Publish button on the file's own page."],
  ["contact_channels_one_primary", "Another contact of this kind is already the main one."],
  ["media_links_one_per_role", "There is already a file in that place. Remove it first."],
  ["knowledge_source_once", "That source is already linked."],
];

const CONSTRAINT_COLUMNS: [test: RegExp, message: string][] = [
  [/hero_slides_.*check|site_content_blocks_.*check/, "A button needs both its text and its link: fill in both, or leave both empty."],
  [/articles_check/, "A date needs to say how exact it is, and the other way round: fill in both, or leave both empty."],
  [/academy_intakes_check|partnerships_check/, "Check the dates: the end can't be before the start. A past batch can't be open for enrolment."],
  [/locations_.*check/, "Check the map details: latitude and longitude go together, and a place needs both to be shown on the map."],
];

/** What went wrong, for the person at the screen. The database's own messages are already written for them. */
export function explain(error: DatabaseError): string {
  const text = error.message;
  for (const [test, message] of RULES) if (text.includes(test)) return message;
  if (error.code === "23505") return "Another record already uses that web name or label. Choose a different one.";
  if (error.code === "23503") return "Something else still uses this record, so it can't be removed.";
  if (error.code === "23502") return "A required field is empty.";
  if (error.code === "22P02" || error.code === "22007" || error.code === "22008") return "One of the values isn't in the right form. Check the numbers and dates.";
  if (error.code === "23514") {
    for (const [test, message] of CONSTRAINT_COLUMNS) if (test.test(text)) return message;
    if (!text.includes("violates")) return text;
    return "One of the values isn't allowed. Check the form.";
  }
  if (error.code === "42501") return text.includes("row-level security") || text.includes("permission denied") ? "You don't have permission to do that." : text;
  if (error.code === "P0001" || error.code === "P0002") return text;
  console.error("Admin database error:", error);
  return "That didn't work. Try again, and tell your developer if it keeps happening.";
}
