-- ---------------------------------------------------------------------------
-- 07  News and Get Involved
-- ---------------------------------------------------------------------------

create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.article_categories enable row level security;
create trigger set_updated_at before update on public.article_categories
  for each row execute function private.set_updated_at();

-- A plain list of labels, so it has no drafts: approvers keep it.
create policy visitors_read on public.article_categories for select to anon using (true);
create policy staff_read on public.article_categories for select to authenticated using ((select private.is_staff()));
create policy approvers_insert on public.article_categories for insert to authenticated
  with check ((select private.is_approver()));
create policy approvers_update on public.article_categories for update to authenticated
  using ((select private.is_approver())) with check ((select private.is_approver()));
create policy approvers_delete on public.article_categories for delete to authenticated
  using ((select private.is_approver()));
revoke all on public.article_categories from public, anon, authenticated, service_role;
grant select on public.article_categories to anon;
grant select, delete on public.article_categories to authenticated;
grant insert (slug, name, sort_order), update (slug, name, sort_order) on public.article_categories to authenticated;

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null,
  summary text,
  body text,
  category_id uuid references public.article_categories (id) on delete restrict,
  event_date date,
  -- How much of event_date is known: with "month", only its month and year are.
  date_precision text check (date_precision in ('day', 'month', 'year')),
  date_label text,
  source_url public.link_target,
  partnership_id uuid references public.partnerships (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  intake_id uuid references public.academy_intakes (id) on delete restrict,
  sort_order integer not null default 0,
  check ((event_date is null) = (date_precision is null))
);
alter table public.articles enable row level security;
call private.make_publishable(
  'articles',
  array['slug', 'title', 'summary', 'body', 'category_id', 'event_date', 'date_precision', 'date_label', 'source_url',
        'partnership_id', 'location_id', 'intake_id', 'sort_order']
);
create index articles_status_idx on public.articles (status, sort_order);
create index articles_event_date_idx on public.articles (status, event_date desc);
create index articles_category_idx on public.articles (category_id);
create index articles_partnership_idx on public.articles (partnership_id);
create index articles_location_idx on public.articles (location_id);
create index articles_intake_idx on public.articles (intake_id);

create table public.involvement_options (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null,
  summary text,
  features text[] not null default '{}',
  button_label text,
  enquiry_type public.enquiry_type not null default 'general',
  service_id uuid references public.services (id) on delete restrict,
  sort_order integer not null default 0
);
alter table public.involvement_options enable row level security;
call private.make_publishable(
  'involvement_options',
  array['slug', 'title', 'summary', 'features', 'button_label', 'enquiry_type', 'service_id', 'sort_order']
);
create index involvement_options_status_idx on public.involvement_options (status, sort_order);
create index involvement_options_service_idx on public.involvement_options (service_id);
