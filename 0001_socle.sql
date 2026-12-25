-- MALONGA AI BOSS : socle (comptes, organisations, rôles, forfaits, contacts)

create type public.platform_role as enum ('user', 'admin');
create type public.member_role as enum ('owner', 'manager', 'member');
create type public.contact_status as enum ('prospect', 'contacte', 'interesse', 'client', 'perdu');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  role public.platform_role not null default 'user',
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role public.member_role not null default 'member',
  primary key (organization_id, user_id)
);

create table public.plans (
  code text primary key,
  name text not null,
  monthly_price_usd numeric(8,2) not null check (monthly_price_usd >= 0),
  annual_price_usd numeric(8,2) check (annual_price_usd >= 0),
  monthly_contact_limit int check (monthly_contact_limit >= 0) -- null = illimité
);

insert into public.plans values
  ('free', 'FREE', 0, 0, 10),
  ('pro', 'PRO', 9, null, 500),
  ('business', 'BUSINESS', 29, null, null);

create table public.subscriptions (
  organization_id uuid primary key references public.organizations on delete cascade,
  plan_code text not null default 'free' references public.plans,
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  company text,
  phone text,
  email text,
  city text,
  country text,
  sector text,
  source text not null check (char_length(btrim(source)) > 0), -- origine obligatoire
  status public.contact_status not null default 'prospect',
  notes text,
  created_at timestamptz not null default now()
);
create index contacts_org_idx on public.contacts (organization_id, created_at desc);

-- Compteur séparé : supprimer un contact ne rend pas de quota
create table public.usage_counters (
  organization_id uuid not null references public.organizations on delete cascade,
  month date not null,
  contacts_created int not null default 0,
  primary key (organization_id, month)
);

-- Fonctions d'autorisation (security definer : évite la récursion RLS)
create function public.is_member(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members
    where organization_id = org and user_id = auth.uid());
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- À l'inscription : profil, organisation, propriétaire, forfait FREE
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  org uuid;
  nom text := left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 'Mon activité'), 120);
begin
  insert into public.profiles (id, full_name) values (new.id, nom);
  insert into public.organizations (name) values (nom) returning id into org;
  insert into public.organization_members values (org, new.id, 'owner');
  insert into public.subscriptions (organization_id) values (org);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Quota mensuel appliqué dans la base, pas seulement dans l'interface
create function public.enforce_contact_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  lim int;
  used int;
begin
  select p.monthly_contact_limit into lim
    from public.subscriptions s
    join public.plans p on p.code = case
      when s.status = 'active' and (s.current_period_end is null or s.current_period_end > now())
      then s.plan_code else 'free' end
    where s.organization_id = new.organization_id;

  insert into public.usage_counters as u
    values (new.organization_id, date_trunc('month', now() at time zone 'utc')::date, 1)
    on conflict (organization_id, month) do update set contacts_created = u.contacts_created + 1
    returning contacts_created into used;

  if lim is not null and used > lim then
    raise exception 'LIMITE_FORFAIT';
  end if;
  return new;
end $$;

create trigger contacts_limit after insert on public.contacts
  for each row execute function public.enforce_contact_limit();

-- Sécurité : RLS partout, et seuls les droits strictement nécessaires
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.contacts enable row level security;
alter table public.usage_counters enable row level security;

revoke all on public.profiles, public.organizations, public.organization_members,
  public.plans, public.subscriptions, public.contacts, public.usage_counters
  from anon, authenticated;

grant select on public.profiles, public.organizations, public.organization_members,
  public.plans, public.subscriptions, public.contacts, public.usage_counters to authenticated;
grant select on public.plans to anon;
grant update (full_name) on public.profiles to authenticated; -- jamais "role"
grant insert (organization_id, name, company, phone, email, city, country, sector, source, status, notes)
  on public.contacts to authenticated;
grant update (name, company, phone, email, city, country, sector, source, status, notes)
  on public.contacts to authenticated;
grant delete on public.contacts to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy orgs_read on public.organizations for select to authenticated
  using (public.is_member(id) or public.is_admin());
create policy members_read on public.organization_members for select to authenticated
  using (public.is_member(organization_id) or public.is_admin());
create policy plans_read on public.plans for select to anon, authenticated using (true);
-- Abonnements : lecture seule. Seul le serveur (confirmation du prestataire) pourra écrire.
create policy subs_read on public.subscriptions for select to authenticated
  using (public.is_member(organization_id) or public.is_admin());
create policy usage_read on public.usage_counters for select to authenticated
  using (public.is_member(organization_id));
-- Contacts : privés à l'organisation, même pour l'administrateur
create policy contacts_all on public.contacts for all to authenticated
  using (public.is_member(organization_id)) with check (public.is_member(organization_id));
