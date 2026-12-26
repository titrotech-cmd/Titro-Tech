-- TitroTech Supabase schema
-- Run once in Supabase SQL Editor. This creates tables and access rules only;
-- it does not connect the website or copy existing MongoDB data.
--
-- Public website access:
--   Read: services, founders, projects, approved reviews
--   Submit: unapproved reviews and contact inquiries
-- Private data (admins, invoices, settings, audit log) is server-only.

create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 3000),
  hash text not null check (char_length(hash) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 3000 and length(btrim(title)) > 0),
  description text check (description is null or char_length(description) <= 3000),
  price numeric(12, 2) check (price is null or price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.founders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 3000 and length(btrim(name)) > 0),
  role text check (role is null or char_length(role) <= 3000),
  bio text check (bio is null or char_length(bio) <= 3000),
  photo text check (photo is null or char_length(photo) <= 3000),
  link text check (link is null or char_length(link) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 3000 and length(btrim(title)) > 0),
  category text check (category is null or char_length(category) <= 3000),
  description text check (description is null or char_length(description) <= 3000),
  tech text check (tech is null or char_length(tech) <= 3000),
  image text check (image is null or char_length(image) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 3000 and length(btrim(name)) > 0),
  text text not null check (char_length(text) <= 3000 and length(btrim(text)) > 0),
  rating smallint not null check (rating between 1 and 5),
  logo text check (logo is null or char_length(logo) <= 3000),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 3000 and length(btrim(name)) > 0),
  email text not null check (char_length(email) <= 3000 and length(btrim(email)) > 0),
  phone text not null check (char_length(phone) <= 3000 and length(btrim(phone)) > 0),
  service text check (service is null or char_length(service) <= 3000),
  budget text check (budget is null or char_length(budget) <= 3000),
  description text not null check (char_length(description) <= 3000 and length(btrim(description)) > 0),
  status text not null default 'new' check (char_length(status) <= 3000),
  notes text check (notes is null or char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.website_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (char_length(key) <= 3000 and length(btrim(key)) > 0),
  value text check (value is null or char_length(value) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  invoice_date date,
  client_name text not null check (char_length(client_name) <= 3000 and length(btrim(client_name)) > 0),
  client_email text check (client_email is null or char_length(client_email) <= 3000),
  client_phone text check (client_phone is null or char_length(client_phone) <= 3000),
  client_address text check (client_address is null or char_length(client_address) <= 3000),
  project text check (project is null or char_length(project) <= 3000),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax numeric(7, 3) not null default 0 check (tax >= 0),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'partial', 'paid', 'cancelled')),
  terms text check (terms is null or char_length(terms) <= 3000),
  notes text check (notes is null or char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null check (char_length(description) <= 3000 and length(btrim(description)) > 0),
  qty numeric(12, 3) not null check (qty >= 0),
  price numeric(12, 2) not null check (price >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.invoice_counters (
  invoice_year integer primary key check (invoice_year between 2000 and 9999),
  last_number bigint not null default 0 check (last_number >= 0)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin text check (admin is null or char_length(admin) <= 3000),
  action text check (action is null or char_length(action) <= 3000),
  target text check (target is null or char_length(target) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_created_at_idx on public.services (created_at desc);
create index if not exists founders_created_at_idx on public.founders (created_at desc);
create index if not exists projects_created_at_idx on public.projects (created_at desc);
create index if not exists reviews_approved_created_at_idx on public.reviews (created_at desc) where approved = true;
create index if not exists contact_inquiries_status_created_at_idx on public.contact_inquiries (status, created_at desc);
create index if not exists invoices_created_at_idx on public.invoices (created_at desc);
create index if not exists invoice_items_invoice_id_idx on public.invoice_items (invoice_id);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists admins_set_updated_at on public.admins;
create trigger admins_set_updated_at before update on public.admins
for each row execute function public.set_updated_at();
drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at before update on public.services
for each row execute function public.set_updated_at();
drop trigger if exists founders_set_updated_at on public.founders;
create trigger founders_set_updated_at before update on public.founders
for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();
drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at before update on public.reviews
for each row execute function public.set_updated_at();
drop trigger if exists contact_inquiries_set_updated_at on public.contact_inquiries;
create trigger contact_inquiries_set_updated_at before update on public.contact_inquiries
for each row execute function public.set_updated_at();
drop trigger if exists website_settings_set_updated_at on public.website_settings;
create trigger website_settings_set_updated_at before update on public.website_settings
for each row execute function public.set_updated_at();
drop trigger if exists invoices_set_updated_at on public.invoices;
create trigger invoices_set_updated_at before update on public.invoices
for each row execute function public.set_updated_at();
drop trigger if exists audit_logs_set_updated_at on public.audit_logs;
create trigger audit_logs_set_updated_at before update on public.audit_logs
for each row execute function public.set_updated_at();

create or replace function public.next_invoice_number(p_year integer default extract(year from current_date)::integer)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_next bigint;
begin
  if p_year < 2000 or p_year > 9999 then
    raise exception 'Invoice year must be between 2000 and 9999';
  end if;

  insert into public.invoice_counters (invoice_year, last_number)
  values (p_year, 1)
  on conflict (invoice_year)
  do update set last_number = public.invoice_counters.last_number + 1
  returning last_number into v_next;

  return format('TT-%s-%s', p_year, lpad(v_next::text, greatest(4, char_length(v_next::text)), '0'));
end;
$$;

alter table public.admins enable row level security;
alter table public.services enable row level security;
alter table public.founders enable row level security;
alter table public.projects enable row level security;
alter table public.reviews enable row level security;
alter table public.contact_inquiries enable row level security;
alter table public.website_settings enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Public can read services" on public.services;
create policy "Public can read services" on public.services
for select to anon, authenticated using (true);
drop policy if exists "Public can read founders" on public.founders;
create policy "Public can read founders" on public.founders
for select to anon, authenticated using (true);
drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects" on public.projects
for select to anon, authenticated using (true);
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews" on public.reviews
for select to anon, authenticated using (approved = true);
drop policy if exists "Public can submit unapproved reviews" on public.reviews;
create policy "Public can submit unapproved reviews" on public.reviews
for insert to anon, authenticated with check (approved = false);
drop policy if exists "Public can submit inquiries" on public.contact_inquiries;
create policy "Public can submit inquiries" on public.contact_inquiries
for insert to anon, authenticated with check (status = 'new');

grant select on public.services, public.founders, public.projects, public.reviews to anon, authenticated;
grant insert on public.reviews, public.contact_inquiries to anon, authenticated;
grant all on public.admins, public.services, public.founders, public.projects,
  public.reviews, public.contact_inquiries, public.website_settings,
  public.invoices, public.invoice_items, public.invoice_counters, public.audit_logs
  to service_role;
grant execute on function public.next_invoice_number(integer) to service_role;
revoke all on function public.next_invoice_number(integer) from public, anon, authenticated;
