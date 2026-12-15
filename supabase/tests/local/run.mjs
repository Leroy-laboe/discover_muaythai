// Runs the real scripts on a throwaway Postgres held in memory. It connects to
// nothing: no Supabase project, keys or Docker needed. See README.md, "Tests on this computer".
//   cd supabase/tests/local && npm install && npm test
import { createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (path) => readFileSync(join(root, path), "utf8");
// The extensions only Supabase has are played by supabase-shim.sql.
const local = (sql) => sql.replace(/^create extension if not exists \w+ with schema \w+;$/gm, "");

const setup = local(read("setup.sql"));
const migrations = readdirSync(join(root, "migrations")).sort().map((name) => [name, local(read(`migrations/${name}`))]);
const ADMIN = "first-admin@example.invalid";
const firstAdmin = read("first-admin.sql").replace("REPLACE-WITH-THEIR-EMAIL", ADMIN).replace("REPLACE-WITH-THEIR-NAME", "First Admin");
const seed = read("seed.sql").replace("'REPLACE-WITH-APPROVER-EMAIL'", `'${ADMIN}'`);

let failures = 0;
function check(name, passed, detail = "") {
  if (!passed) failures++;
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${passed || !detail ? "" : `\n      ${detail}`}`);
}

async function freshDatabase() {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(read("tests/local/supabase-shim.sql"));
  await db.exec("set session authorization db_owner");
  return db;
}
const last = (results) => results.at(-1).rows;
const rows = async (db, sql) => (await db.query(sql)).rows;
async function failsWith(db, sql, text) {
  try {
    await db.exec(sql);
    return "it did not fail";
  } catch (error) {
    await db.exec("rollback").catch(() => {});
    return error.message.includes(text) ? "" : error.message;
  }
}
async function run(db, name, sql) {
  try {
    const result = await db.exec(sql);
    check(name, true);
    return result;
  } catch (error) {
    check(name, false, `${error.message} ${error.where ?? ""} ${error.detail ?? ""}`);
    process.exit(1);
  }
}
/** Tables, columns, constraints, indexes, policies, triggers, functions and grants, as text. */
const fingerprint = (db) => rows(db, `
  select 'column' k, table_schema || '.' || table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '') v
    from information_schema.columns where table_schema in ('public', 'private')
  union all select 'constraint', conrelid::regclass || ' ' || conname || ' ' || pg_get_constraintdef(oid)
    from pg_constraint where connamespace in ('public'::regnamespace, 'private'::regnamespace) and conrelid <> 0
  union all select 'index', indexdef from pg_indexes where schemaname in ('public', 'private')
  union all select 'policy', schemaname || tablename || policyname || cmd || roles::text || coalesce(qual, '') || coalesce(with_check, '') from pg_policies
  union all select 'trigger', pg_get_triggerdef(oid) from pg_trigger where not tgisinternal
  union all select 'function', pg_get_functiondef(oid) || coalesce(proacl::text, '') from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
  union all select 'grant', relname || coalesce(relacl::text, '') from pg_class where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind in ('r', 'v')
  union all select 'column grant', attrelid::regclass || '.' || attname || attacl::text from pg_attribute where attacl is not null
  order by 1, 2`).then((r) => r.map((x) => `${x.k} ${x.v}`));
async function securityTests(db, when) {
  const results = last(await db.exec(read("tests/security_tests.sql")));
  const failed = results.filter((r) => r.result !== "PASS");
  check(`security tests ${when}: ${results.length - failed.length} of ${results.length} passed`, failed.length === 0,
    failed.map((r) => `${r.who}: ${r.test} | expected ${r.expected}, got ${r.got}`).join("\n      "));
}
async function verify(db, when) {
  const results = last(await db.exec(read("verify.sql")));
  const wrong = results.filter((r) => r.result !== "OK");
  check(`verify.sql ${when}: ${results.length} checks`, wrong.length === 0, JSON.stringify(wrong));
}

// 1. From an empty project to seeded content --------------------------------------------------
const db = await freshDatabase();
console.log((await rows(db, "select version()"))[0].version.split(" (")[0], "\n");
await run(db, "setup.sql runs on an empty project", setup);
await verify(db, "after setup");
await securityTests(db, "after setup");
check("the tests leave nothing behind", (await rows(db, `
  select 1 from auth.users union all select 1 from private.staff_profiles union all select 1 from public.services
  union all select 1 from private.audit_log union all select 1 from storage.objects union all select 1 from private.enquiries`)).length === 0);

check("seed.sql refuses before there is an approver", !(await failsWith(db, seed, "is not an active approver")));
check("first-admin.sql refuses someone without a login", !(await failsWith(db, firstAdmin, "No login found")));
await db.exec(`insert into auth.users (id, email) values ('11111111-1111-4111-8111-111111111111', '${ADMIN}')`);
check("first-admin.sql refuses an invitation not accepted yet", !(await failsWith(db, firstAdmin, "not accepted")));
await db.exec("update auth.users set email_confirmed_at = now()");
await run(db, "first-admin.sql makes the first admin", firstAdmin);
check("first-admin.sql works only once", !(await failsWith(db, firstAdmin, "already exist")));
check("seed.sql refuses while its placeholder is not filled in", !(await failsWith(db, read("seed.sql"), "is not an active approver")));
await run(db, "seed.sql runs", seed);
check("seed.sql runs only once", !(await failsWith(db, seed, "there is content already")));

const published = (await rows(db, `select string_agg(format('select %L as t, count(*)::int as n from public.%I where status = ''published''', relname, relname), ' union all ') q
  from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and private.is_content_table(relname)`))[0].q;
const counts = Object.fromEntries((await rows(db, published)).filter((r) => r.n).map((r) => [r.t, r.n]));
check("only the four services, Kedah and the AIU gym are published", JSON.stringify(counts) === '{"services":4,"locations":2}' || JSON.stringify(counts) === '{"locations":2,"services":4}', JSON.stringify(counts));
const [aiu] = await rows(db, "select * from public.locations where slug = 'aiu-gym-kedah'");
check("the AIU gym is planned, with nothing invented", aiu.time_scope === "planned" && aiu.unconfirmed_details.length === 6 && !aiu.latitude && !aiu.address && !aiu.city);
check("the AIU gym is not linked to any service", (await rows(db, "select 1 from public.service_locations")).length === 0);
check("seven news articles, all drafts", (await rows(db, "select 1 from public.articles where status = 'draft'")).length === 7);
check("no impact figure has a value", (await rows(db, "select 1 from public.impact_stats where value is not null")).length === 0);
check("no WhatsApp, phone or email is loaded", (await rows(db, "select 1 from public.contact_channels where kind in ('whatsapp', 'phone', 'email', 'address')")).length === 0);
check("the publications are logged under the approver", (await rows(db, "select 1 from private.audit_log where action = 'publish' and actor_id = '11111111-1111-4111-8111-111111111111'")).length === 6);
await db.exec("set role anon");
const found = await rows(db, "select source_type, title, time_scope, unconfirmed_details from public.search_published_content('When does the AIU gym in Kedah open and what are the prices?')");
check("a visitor's search finds the AIU gym first, marked as planned", found[0]?.title.includes("AIU") && found[0].time_scope === "planned", JSON.stringify(found));
await db.exec("reset role");
await verify(db, "after the seed");
await securityTests(db, "after the seed");

check("setup.sql refuses to run on top of itself", !(await failsWith(db, setup, "schema already exists")));
check("... and leaves the content alone", (await rows(db, "select 1 from public.services")).length === 4);

// 2. Telling the website ----------------------------------------------------------------------
await db.exec("reset role; set session authorization postgres");
await db.exec("insert into vault.secrets (name, secret) values ('website_revalidate_url', 'https://example.invalid/api/revalidate'), ('website_revalidate_secret', 'test-secret'); delete from net.sent");
await db.exec("set session authorization db_owner");
await db.exec(`begin; select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
  update public.services set summary = 'x' where slug = 'csr-partnerships';
  update public.articles set summary = 'x' where slug = 'isbce-2026';
  select private.archive_content('services', id) from public.services where slug = 'csr-partnerships'; commit`);
const sent = await rows(db, "select * from net.sent order by id");
check("live changes tell the website; changes to drafts don't", sent.map((s) => `${s.body.table} ${s.body.event}`).join() === "services publish,services archive", JSON.stringify(sent));
check("each message is signed, and does not contain the secret", sent.every(({ body, headers }) =>
  headers["X-DMT-Signature"] === createHmac("sha256", "test-secret").update(`${body.sent_at}.${body.table}.${body.event}`).digest("hex")
  && !JSON.stringify([body, headers]).includes("test-secret")));
await db.exec("set session authorization postgres; revoke execute on function net.http_post(text, jsonb, jsonb, jsonb, integer) from public, db_owner; set session authorization db_owner");
await run(db, "a failed message does not undo a publication", `begin; select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
  update public.services set summary = 'y' where slug = 'mobile-muay-thai'; commit`);
check("... the change was kept", (await rows(db, "select 1 from public.services where summary = 'y'")).length === 1);

// 3. Expired consent --------------------------------------------------------------------------
await db.exec(`begin; select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
  insert into public.success_stories (slug, title) values ('zz-story', 'Test');
  select private.save_consent('success_stories', id, private.today() - 10, 'Website', false, private.today(), null, null) from public.success_stories;
  select private.publish_content('success_stories', id, updated_at) from public.success_stories; commit`);
await db.exec("select private.archive_expired_consent()");
check("a story stays up on the last day of its consent", (await rows(db, "select 1 from public.success_stories where status = 'published'")).length === 1);
await db.exec("update private.consent_records set expires_on = private.today() - 1; select private.archive_expired_consent()");
check("... and is taken offline the day after", (await rows(db, "select 1 from public.success_stories where status = 'archived'")).length === 1);
await db.close();

// 4. A failure leaves nothing behind ------------------------------------------------------------
const steps = migrations.map(([, sql]) => sql.replaceAll("\r\n", "\n").trim().slice(0, 200));
for (const at of [1, 5, 10, 13, 15, "the end"]) {
  const partial = await freshDatabase();
  const marker = at === "the end" ? "commit;" : steps[at];
  const broken = setup.replace(marker, () => `select 1 / 0;\n${marker}`);
  const problem = await failsWith(partial, broken, "division by zero");
  const left = await rows(partial, `
    select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'v')
    union all select nspname from pg_namespace where nspname = 'private'
    union all select id from storage.buckets union all select jobname from cron.job
    union all select policyname from pg_policies union all select typname from pg_type where typnamespace = 'public'::regnamespace`);
  check(`a failure ${at === "the end" ? "at the end" : `before step ${at + 1}`} undoes everything`, !problem && left.length === 0, problem || JSON.stringify(left));
  await partial.close();
}
const used = await freshDatabase();
await used.exec("create table public.something_else (id int)");
check("setup.sql refuses a project that is not empty", !(await failsWith(used, setup, 'the "public" schema is not empty')));
await used.close();

// 5. The migrations, one by one, give the same database -------------------------------------------
const whole = await freshDatabase();
await whole.exec(setup);
const stepwise = await freshDatabase();
for (const [, sql] of migrations) await stepwise.exec(sql);
const [a, b] = [await fingerprint(whole), await fingerprint(stepwise)];
check(`the 16 migrations and setup.sql build the same database (${a.length} details compared)`, migrations.length === 16 && a.length > 500 && JSON.stringify(a) === JSON.stringify(b));

console.log(failures ? `\n${failures} FAILED` : "\nAll passed.");
process.exit(failures ? 1 : 0);
