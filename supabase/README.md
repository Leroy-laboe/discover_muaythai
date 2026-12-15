# Discover Muaythai database

The scripts that build the website's Supabase database. Nothing here connects to Supabase by itself: you paste each script into the SQL Editor.

| File | What it does | When |
|---|---|---|
| `setup.sql` | Creates everything | Once, on an empty project |
| `verify.sql` | Checks what was created; changes nothing | After setup, and any time |
| `tests/security_tests.sql` | Tries 174 actions as a visitor, editor, approver, admin and others, then undoes them | After setup, and after any change |
| `first-admin.sql` | Makes one person the first admin | Once DMT names the person |
| `seed.sql` | Loads the initial content | Once, after the first admin exists |
| `chatbot-content.sql` | Loads the chatbot's menu and first answers | Once, after `seed.sql` |
| `chatbot-knowledge.sql` | Adds DMT's knowledge brief as drafts and proposals; publishes nothing. Not in the repository: it holds DMT's internal notes | Once, after `chatbot-content.sql` |
| `chatbot-publish.sql` | Publishes what is marked READY in it | After reading it all in `/admin/website` |
| `functions/dmt-chat/index.ts` | The chatbot's AI answers: an Edge Function, not SQL | Step 6 |
| `migrations/` | The 16 parts `setup.sql` is built from | For reading and later changes |

## Before you start

- Use a project with nothing in it. `setup.sql` stops if the `public` schema has tables, a `private` schema exists, or its storage buckets do.
- Only the technical owner should have access to the Supabase dashboard. Anyone in it can read enquiries and switch protections off.
- Never put a real name, email, key or password in these files. Fill in placeholders in the SQL Editor only.

## 1. Create the database

1. Open **SQL Editor**, start a new query and paste all of `setup.sql`.
2. Make sure the role is `postgres` (the default), and press **Run**.
3. The editor may warn about destructive statements. That is the retention job, which is only being defined: it deletes old enquiries later, if an admin switches that on. Nothing is deleted or dropped now.
4. If it offers to add row level security, choose to run the script as it is. The script already turns it on for all 30 tables.

**Success:** one row, `Setup complete: 30 tables, 3 storage buckets.`

**An error:** the script is one transaction, so nothing was created. Copy the message, fix the cause and run the whole script again. A message starting with `STOPPED` says what it found.

Run it once. A second run stops and changes nothing.

## 2. Check it

**`verify.sql`**: paste and run. All 12 rows should say `OK`:

| Item | Expected |
|---|---|
| Tables in `public` (content and workflow) | 23 |
| Tables in `private` (staff, enquiries, consent, limits) | 7 |
| Tables without row level security | 0 |
| Content tables with the publishing rules | 18 |
| Tables that refresh the website | 19 |
| Row policies on public tables | 130 |
| Storage buckets, of which public | 3, 1 |
| Storage policies | 9 |
| Daily jobs | 2 |
| Retention settings | 6 |
| Private tables the API can read | 0 |

**`tests/security_tests.sql`**: paste and run. All 174 rows should say `PASS`; failures are listed first. The temporary logins and records it makes are undone, even if it fails.

**In the dashboard**
- **Table Editor:** 23 tables in `public`, all empty.
- **Storage:** `site-media` (public), `media-drafts` and `consent-documents` (private).
- **Integrations > Cron:** `dmt-archive-expired-consent` and `dmt-purge-expired-data`.

**Two settings to change by hand.** SQL can't reach them:
- **[Authentication > Sign In / Providers](https://supabase.com/dashboard/project/_/auth/providers):** turn off *Allow new users to sign up*. Staff are added by you, never by signing up.
- **[Integrations > Data API > Settings](https://supabase.com/dashboard/project/_/integrations/data_api/settings)** (older dashboards: [Project Settings > API](https://supabase.com/dashboard/project/_/settings/api)): *Exposed schemas* must **not** include `private`. It isn't there unless someone adds it, so this is only a check.

## 3. The first admin

Do this when DMT has named its representative and given you their email. Agree with them that their name will stand as the approver of the six records in step 4.

1. Give the person a login under **Authentication > Users > Add user**, one of two ways:
   - **Create new user**, with *Auto Confirm User* ticked and a long random password. Hand it over privately; they sign in at `/admin` and change it under their name, *Your account*.
   - **Send invitation.** Better, because only they ever know their password, but it needs the email setup below first.
2. Paste `first-admin.sql` into the SQL Editor, replace the two placeholders there, and run it. It returns the new admin's id.
3. Clear the query, so their details aren't kept in a saved snippet.

Why this is safe:
- It works once. It refuses as soon as any staff account exists.
- It can only be run from the SQL Editor, never through the website or with any API key.
- It refuses an unknown or unconfirmed login.
- It is recorded in the audit log.

The admin adds everyone else in the admin area: give each person a login as in point 1, then open the menu under your name, **Full website admin > Settings > Staff > Give someone access**. Roles:

| Role | Can do |
|---|---|
| Editor | Write drafts, submit them, propose changes to published content |
| Approver | Also publish, archive and edit published content, including their own drafts |
| Admin | Also manage staff and retention, read the audit log, enquiries and consent |

Access to enquiries and to consent records are separate permissions, off unless an admin turns them on.

**If the only admin loses access:** recover their login under **Authentication > Users**. Don't delete it: the database won't let you, because their approvals refer to it.

### Invitation and password emails

Until this is done, "Forgot your password?" and invitations don't work. You can still set a password by creating the login yourself.

1. **[Authentication > URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration):** set *Site URL* to the website's address, without `/admin`. While testing on your PC, `http://localhost:3000`. Under *Redirect URLs*, add that address followed by `/admin/confirm`.
2. **Authentication > Emails**, in the templates *Invite user* and *Reset password*, replace the link's `{{ .ConfirmationURL }}` with the line below (`type=recovery` in *Reset password*). It leads to a page with a button, so a mail scanner that opens links doesn't use them up.

   ```
   {{ .SiteURL }}/admin/confirm?token_hash={{ .TokenHash }}&type=invite
   ```
3. **Authentication > Emails > SMTP Settings:** add your own mail server. Supabase's built-in one only writes to members of your Supabase team, two emails an hour.

## 4. Load the initial content

1. Paste `seed.sql` into the SQL Editor.
2. Near the top, replace `REPLACE-WITH-APPROVER-EMAIL` with the first admin's email. Do this in the editor only.
3. Run it once.

**Success:** a list of the six published records:

| Published | Time scope |
|---|---|
| Dragon Muay Thai Gym, Mobile Muay Thai, Sports Entrepreneurship and Personal Development, CSR Partnerships | current (names only, no descriptions) |
| Gym at Albukhary International University (AIU) | planned, listing as unconfirmed: opening date, class schedule, prices, membership fees, enrolment details, public access |
| Kedah | planned (name only, because the gym is in it) |

Everything else is a **draft** visitors can't see: seven news articles, four hero slides, 13 section texts, four Academy batches, three partners and their work with DMT, Get Involved, the chatbot menu, and the Facebook and Instagram links. Each has an `internal_note` saying what DMT must confirm.

**Not loaded**, because DMT hasn't confirmed it:
- the website's WhatsApp, phone and email;
- the value of every impact figure (only the labels are there);
- the placeholder success stories;
- PETRONAS, IQUINAS and YaSan Hatalega;
- photos and videos, which are uploaded later.

The AIU gym isn't linked to Dragon Muay Thai Gym or any other service. To link it once DMT confirms, add a row to `service_locations`.

## 5. Load the chatbot's menu

1. Paste `chatbot-content.sql` into a new query in the SQL Editor.
2. To publish the menu straight away, replace `REPLACE-WITH-APPROVER-EMAIL` with the approver's email. Do this in the editor only, and with their agreement: their name is recorded as the approver. Left as it is, everything stays a draft.
3. Run it. It can be run again safely, and changes no tables.

**Success:** a list of the greeting, topics and questions. With an email, these nine are `published`: the greeting, the five main topics, *Success Stories*, *What does DMT do?* and *Will DMT run a gym at AIU in Kedah?*. The written answers stay drafts until DMT confirms them; finish and publish them in `/admin/website`, under *Chatbot (FAQs)*.

Then the fuller knowledge, in three steps:

1. Run `chatbot-knowledge.sql`, with your own admin email filled in. Everything arrives as a draft, or as a proposal for what is already live. Each draft's staff note starts with `READY:` or `CONFIRM FIRST:` and says where the text comes from.
2. Read it in `/admin/website` (*Chatbot*, *Academy & Locations*, and *Updates* for the proposals). Edit freely. To hold something back, change `READY` in its note to `HOLD`, or reject the proposal.
3. Run `chatbot-publish.sql`, with the approver's email filled in. It publishes the remaining `READY` drafts and proposals together.

## 6. Switch on the chatbot's AI

No SQL to run: the search, the limits and the counters are part of `setup.sql`.

1. **Groq key:** at [console.groq.com/keys](https://console.groq.com/keys), create an API key. Under [Data Controls](https://console.groq.com/settings/data-controls), switch on *Zero Data Retention*, so Groq keeps none of the visitors' questions.
2. **Secret:** in Supabase, [Edge Functions > Secrets](https://supabase.com/dashboard/project/_/functions/secrets), add `GROQ_API_KEY` with that key. It goes nowhere else: not in `.env.local`, the website's host or the code.
3. **Function:** [Edge Functions](https://supabase.com/dashboard/project/_/functions) > *Deploy a new function* > *Via Editor*. Name it exactly `dmt-chat`, replace the sample with all of `functions/dmt-chat/index.ts`, and deploy.
4. **Website:** add `NEXT_PUBLIC_CHAT_AI=on` on a line of its own in `.env.local`, and restart `npm run dev`. Online, set it on the website's host and build again.

| Optional secret | What it does |
|---|---|
| `CHAT_DAILY_LIMIT` | Questions a day for all visitors together; 500 without it |
| `GROQ_MODEL` | Another Groq model, if `openai/gpt-oss-120b` is retired. It must support strict structured outputs |

- **Limits:** a visitor can ask 6 questions a minute and 40 a day. Groq's own limits come on top ([yours](https://console.groq.com/settings/limits)). Past any of them, the chat answers from its own search.
- **If it doesn't answer**, look under *Edge Functions > dmt-chat > Logs*. `GROQ_API_KEY is not set`: the secret's name is wrong. `Groq answered 401`: the key is wrong. Status 401 without a log line: in the function's settings, switch off JWT verification; the function has its own limits.
- **How much it is used** (no questions are kept): `select * from private.chat_usage_daily order by day desc;`. `fallbacks` counts the questions it couldn't answer.
- **Changing the function:** edit the file here, then paste it again. The dashboard keeps no earlier versions.

## Working with it

- **Publishing from the dashboard doesn't work, on purpose.** The Table Editor doesn't say which member of staff is acting, so the database refuses. Drafts can be edited there. Publish in the website's admin area (`/admin`).
- **Self-approval.** An approver may publish their own work. The audit log marks it `is_self_approval` when they created the record or made its last edit. Photos and videos are marked too when the approver is the one whose click moves the file to the public folder, because the move is an edit.
- **Retention.** The three enquiry periods are suggestions and are **switched off**. Nothing is deleted until an admin confirms them with `set_retention_policy`. Do that before the enquiry form goes live. Deleted data can stay in Supabase's backups until they expire.
- **Withdrawn consent.** The story or photo goes offline at once. Then delete its file from `site-media`, because anyone with the old link can open it until you do. The same goes for consent that runs out.
- **Deleting files:** always through the Storage page or API, never with SQL, which would leave the file behind.

### Connecting the website

Do this once the website is online; Supabase can't reach your own PC. The database tells the website when published content changes, so something withdrawn disappears at once. Set `WEBSITE_REVALIDATE_SECRET` on the website's host to a long random value, then run this with the same value:

```sql
select vault.create_secret('https://YOUR-SITE/api/revalidate', 'website_revalidate_url');
select vault.create_secret('A-LONG-RANDOM-VALUE', 'website_revalidate_secret');
```

## Changing the database later

1. Add a new file to `migrations/`; don't edit one that has been run.
2. Run that file alone in the SQL Editor. `setup.sql` is for empty projects only.
3. Run `node supabase/build-setup.mjs` to rebuild `setup.sql`. Update its table count in `checks/after.sql` and `verify.sql` if it changed.
4. Run `tests/security_tests.sql` again.

A new table or column is invisible until it is granted. `private.make_publishable` gives a new content table all the usual rules, and its comment shows how to grant a new column.

If you move to the Supabase CLI, mark the 16 migrations as applied first (`supabase migration repair --status applied <version>`), because the SQL Editor doesn't record them.

### Tests on this computer

```bash
cd supabase/tests/local
npm install
npm test
```

This runs the real scripts on a temporary Postgres 17 in memory, with a stand-in for Supabase's own parts (`supabase-shim.sql`). It also checks that a failure leaves nothing behind, and that the migrations and `setup.sql` build the same database. It needs no Docker and connects to nothing.

## Good to know

- **The secret key** can do three things in this database: save an enquiry, count a request and record chatbot usage. It can still manage logins and open every stored file, so keep it inside Edge Functions.
- **Columns must be named.** Visitors can't use `select *`, because the internal columns are closed to them.
- **`created_by`, `updated_by` and `verified_by` have no indexes.** Staff are never deleted, so nothing looks them up.
