-- Each owner is a Supabase Auth user. A profile is optional, not an account.
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.categories (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  primary key (user_id, id)
);
create unique index categories_owner_name on public.categories (user_id, lower(btrim(name)));

-- Monetary columns contain integer paise, bounded to JavaScript safe integers.
create table public.transactions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  category_id uuid not null,
  kind text not null check (kind in ('income', 'expense')),
  amount_paise bigint not null check (amount_paise between 1 and 9007199254740991),
  occurred_on date not null default current_date,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, category_id) references public.categories(user_id, id)
);
create index transactions_owner_date on public.transactions (user_id, occurred_on desc);
create index transactions_owner_category on public.transactions (user_id, category_id);

create table public.monthly_budgets (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month_start date not null check (extract(day from month_start) = 1),
  limit_paise bigint not null check (limit_paise between 1 and 9007199254740991),
  primary key (user_id, month_start)
);

create table public.savings_goals (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 100),
  target_paise bigint not null check (target_paise between 1 and 9007199254740991),
  saved_paise bigint not null default 0 check (saved_paise between 0 and 9007199254740991),
  target_date date,
  primary key (user_id, id)
);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.monthly_budgets enable row level security;
alter table public.savings_goals enable row level security;

-- Remove Supabase default grants (including TRUNCATE, which bypasses RLS).
revoke all on public.profiles, public.categories, public.transactions,
  public.monthly_budgets, public.savings_goals from public, anon, authenticated;
grant select, insert, update, delete on public.profiles, public.categories,
  public.transactions, public.monthly_budgets, public.savings_goals to authenticated;

-- USING limits existing rows; WITH CHECK also prevents ownership transfers.
create policy own_profiles on public.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_categories on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_transactions on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_monthly_budgets on public.monthly_budgets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_savings_goals on public.savings_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
