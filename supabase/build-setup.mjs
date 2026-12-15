// Joins the migrations into setup.sql: one transaction, with a check before and after.
//   node supabase/build-setup.mjs           writes supabase/setup.sql
//   node supabase/build-setup.mjs --check   fails if setup.sql is out of date
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(join(here, path), "utf8").replaceAll("\r\n", "\n").trim();
const names = readdirSync(join(here, "migrations")).filter((name) => name.endsWith(".sql")).sort();

const setup = `-- ===========================================================================
-- Discover Muaythai: complete database setup
--
-- For an EMPTY Supabase project. Paste into the SQL Editor and run once.
-- Everything is one transaction: if any step fails, nothing is created.
-- Contains no content, staff accounts, keys or passwords, and nothing is dropped.
--
-- Built from supabase/migrations by supabase/build-setup.mjs. Change the
-- migrations, not this file. Contents:
${names.map((name) => `--   ${name}`).join("\n")}
-- ===========================================================================

begin;

${read("checks/before.sql")}

${names.map((name) => read(`migrations/${name}`)).join("\n\n")}

${read("checks/after.sql")}

commit;

select 'Setup complete: 30 tables, 3 storage buckets. Next: run verify.sql.' as result;
`;

const target = join(here, "setup.sql");
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8").replaceAll("\r\n", "\n") !== setup) {
    console.error("setup.sql is out of date. Run: node supabase/build-setup.mjs");
    process.exit(1);
  }
  console.log("setup.sql matches the migrations.");
} else {
  writeFileSync(target, setup);
  console.log(`setup.sql: ${names.length} migrations, ${Math.round(setup.length / 1024)} KB`);
}
