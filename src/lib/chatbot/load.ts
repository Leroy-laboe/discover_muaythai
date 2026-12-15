import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { PUBLISHED_CONTENT } from "@/lib/publishedContent";
import { createPublicClient } from "@/lib/supabase/public";
import { buildGuide } from "./guide";
import type { ChatGuide, GuideRows } from "./types";

/** The section text holding the chatbot's greeting. */
const WELCOME_KEY = "chatbot.welcome";

/**
 * The columns the guide uses. All of them are open to visitors; naming them is
 * required, because the internal ones are closed.
 */
const COLUMNS = {
  topics: ["chat_topics", "id,parent_id,slug,label,intro,lists_content,sort_order"],
  entries: ["knowledge_entries", "id,topic_id,question,answer,keywords,time_scope,unconfirmed_details,sort_order"],
  services: ["services", "id,name,summary,description,audiences,time_scope,unconfirmed_details,sort_order"],
  locations: ["locations", "id,name,kind,parent_id,city,address,summary,time_scope,unconfirmed_details,sort_order"],
  serviceLocations: ["service_locations", "service_id,location_id,note,time_scope,unconfirmed_details"],
  programmes: ["academy_programmes", "id,name,summary,description,audience,duration_text,time_scope,unconfirmed_details,sort_order"],
  intakes: ["academy_intakes", "id,programme_id,location_id,batch_label,date_label,enrolment_status,participant_count,summary,time_scope,unconfirmed_details"],
  stats: ["impact_stats", "id,label,value,suffix,basis,period_label,as_of,sort_order"],
  stories: ["success_stories", "id,title,display_name,summary,body,quote,sort_order"],
  partners: ["partners", "id,name,website_url"],
  partnerships: ["partnerships", "id,partner_id,title,summary,date_label,time_scope,unconfirmed_details,sort_order"],
  articles: ["articles", "id,title,summary,body,date_label,source_url,sort_order"],
  options: ["involvement_options", "id,title,summary,features,sort_order"],
  contacts: ["contact_channels", "kind,label,value,url,is_primary,sort_order"],
} as const satisfies Record<Exclude<keyof GuideRows, "welcome" | "sources">, readonly [table: string, columns: string]>;

/**
 * The guided chatbot, from the published records. Read at most once a minute
 * for everyone together, and again at once when something is published or
 * withdrawn (the admin area and /api/revalidate). It never outlives two minutes,
 * so a withdrawn story can't linger even if that message is lost.
 */
export async function loadGuide(): Promise<ChatGuide> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 120 });
  cacheTag(PUBLISHED_CONTENT);

  const supabase = createPublicClient();
  const read = async ([table, columns]: readonly [table: string, columns: string]) => {
    // The row policies already see to it; asking for it too costs nothing.
    const { data, error } = await supabase.from(table).select(columns).eq("status", "published");
    if (error) throw new Error(`${table} could not be read: ${error.message}`);
    return data as unknown[];
  };
  const names = Object.keys(COLUMNS) as (keyof typeof COLUMNS)[];
  const [welcome, sources, ...lists] = await Promise.all([
    supabase.from("site_content_blocks").select("headline_lead,headline_accent,body").eq("status", "published").eq("key", WELCOME_KEY),
    // Sources have no status of their own: they are visible with the question they belong to.
    supabase.from("knowledge_sources").select(
      "entry_id,service_id,location_id,programme_id,intake_id,stat_id,story_id,partner_id,partnership_id,article_id,option_id,source_url",
    ),
    ...names.map((name) => read(COLUMNS[name])),
  ]);
  if (welcome.error) throw new Error(`The greeting could not be read: ${welcome.error.message}`);
  if (sources.error) throw new Error(`The sources could not be read: ${sources.error.message}`);

  return buildGuide({
    welcome: welcome.data[0] ?? null,
    sources: sources.data,
    ...Object.fromEntries(names.map((name, i) => [name, lists[i]])),
  } as GuideRows);
}
