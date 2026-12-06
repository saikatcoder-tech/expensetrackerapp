-- Review before deployment. Run as one transaction (including the backfill).
begin;
-- Keep old clients from inserting between account discovery and FK validation.
lock table public.categories, public.transactions in share row exclusive mode;

create schema ledger_internal;
revoke all on schema ledger_internal from public, anon, authenticated;

create table public.financial_accounts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  account_type text not null check (account_type in ('cash','bank','wallet','credit','other','unassigned')),
  colour text not null default '#5279E8' check (colour ~ '^#[0-9A-Fa-f]{6}$'),
  icon text not null default 'wallet' check (icon ~ '^[a-z][a-z0-9-]{0,39}$'),
  opening_balance_paise bigint not null default 0 check (opening_balance_paise between -9007199254740991 and 9007199254740991),
  opened_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  archived boolean not null default false,
  primary key (user_id, id),
  check ((id = '00000000-0000-0000-0000-000000000000') = (account_type = 'unassigned')),
  check (account_type <> 'unassigned' or
    (opening_balance_paise = 0 and not archived and opened_on = date '-infinity' and name = 'Unassigned'))
);

-- A private eligibility table allows the FK engine to serialize reclassification
-- with concurrent postings, without introducing a second PostgREST category join.
alter table public.categories add column kind text not null default 'both'
  check (kind in ('income','expense','both'));
create table ledger_internal.category_kinds (
  user_id uuid not null, category_id uuid not null, kind text not null,
  primary key (user_id, category_id, kind),
  foreign key (user_id, category_id) references public.categories(user_id,id) on delete cascade
);
insert into ledger_internal.category_kinds
  select c.user_id,c.id,k.kind from public.categories c cross join (values ('income'),('expense')) k(kind);
create function ledger_internal.sync_category_kinds() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from ledger_internal.category_kinds where user_id=new.user_id and category_id=new.id
    and new.kind <> 'both' and kind <> new.kind;
  insert into ledger_internal.category_kinds
    select new.user_id,new.id,k.kind from (values ('income'),('expense')) k(kind)
    where new.kind in ('both',k.kind) on conflict do nothing;
  return new;
end $$;
create trigger sync_category_kinds after insert or update of kind on public.categories
  for each row execute function ledger_internal.sync_category_kinds();

insert into public.financial_accounts(user_id,id,name,account_type,opened_on)
  select distinct user_id,'00000000-0000-0000-0000-000000000000'::uuid,'Unassigned','unassigned',date '-infinity'
  from public.transactions;
alter table public.transactions
  add column account_id uuid not null default '00000000-0000-0000-0000-000000000000',
  add column title text,
  add column occurred_time time not null default time '00:00' check (occurred_time < time '24:00'),
  add column updated_at timestamptz,
  alter column occurred_on set default ((now() at time zone 'Asia/Kolkata')::date),
  add foreign key (user_id,account_id) references public.financial_accounts(user_id,id),
  add foreign key (user_id,category_id,kind) references ledger_internal.category_kinds(user_id,category_id,kind);
update public.transactions t set
  title=left(coalesce(nullif(btrim(t.note),''),c.name),120), updated_at=t.created_at
  from public.categories c where (t.user_id,t.category_id)=(c.user_id,c.id);
alter table public.transactions alter column title set not null,
  add check (length(btrim(title)) between 1 and 120), alter column updated_at set not null;
create index transactions_account_date on public.transactions(user_id,account_id,occurred_on,occurred_time);

create table public.account_transfers (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  source_account_id uuid not null, destination_account_id uuid not null,
  amount_paise bigint not null check (amount_paise between 1 and 9007199254740991),
  transferred_at timestamptz not null default now(), created_at timestamptz not null default now(),
  primary key (user_id,id), check (source_account_id <> destination_account_id),
  foreign key (user_id,source_account_id) references public.financial_accounts(user_id,id),
  foreign key (user_id,destination_account_id) references public.financial_accounts(user_id,id)
);
create index transfers_source_date on public.account_transfers(user_id,source_account_id,transferred_at);
create index transfers_destination_date on public.account_transfers(user_id,destination_account_id,transferred_at);

create function ledger_internal.require_open_account(owner_id uuid, account uuid, day date) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.financial_accounts where user_id=owner_id and id=account
    and opened_on <= day and not archived for share;
  if not found then raise exception 'Account unavailable, archived, or not yet open' using errcode='23514'; end if;
end $$;
-- Invoker helpers stay private. These two triggers need schema access; constrain
-- every lookup to NEW.user_id, which the table RLS WITH CHECK also validates.
create function ledger_internal.prepare_transaction() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is distinct from auth.uid() and auth.uid() is not null then
    raise exception 'Owner mismatch' using errcode='42501';
  end if;
  if tg_op='INSERT' or (new.account_id,new.occurred_on) is distinct from (old.account_id,old.occurred_on) then
    if new.account_id='00000000-0000-0000-0000-000000000000' then
      insert into public.financial_accounts(user_id,id,name,account_type,opened_on)
        values(new.user_id,new.account_id,'Unassigned','unassigned',date '-infinity') on conflict do nothing;
    end if;
    perform ledger_internal.require_open_account(new.user_id,new.account_id,new.occurred_on);
  end if;
  if tg_op='INSERT' then
    new.created_at=statement_timestamp();
    if new.title is null then
      select left(coalesce(nullif(btrim(new.note),''),c.name),120) into new.title
        from public.categories c where (c.user_id,c.id)=(new.user_id,new.category_id);
    end if;
  else
    new.created_at=old.created_at;
  end if;
  new.updated_at=statement_timestamp();
  return new;
end $$;
create trigger prepare_transaction before insert or update on public.transactions
  for each row execute function ledger_internal.prepare_transaction();
create function ledger_internal.check_transfer() returns trigger
language plpgsql security definer set search_path = '' as $$
declare day date := (new.transferred_at at time zone 'Asia/Kolkata')::date;
begin
  if new.user_id is distinct from auth.uid() and auth.uid() is not null then
    raise exception 'Owner mismatch' using errcode='42501';
  end if;
  perform ledger_internal.require_open_account(new.user_id,least(new.source_account_id,new.destination_account_id),day);
  perform ledger_internal.require_open_account(new.user_id,greatest(new.source_account_id,new.destination_account_id),day);
  return new;
end $$;
create trigger check_transfer before insert or update on public.account_transfers
  for each row execute function ledger_internal.check_transfer();

create table public.goal_contributions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(), goal_id uuid not null,
  amount_paise bigint not null check (amount_paise between 1 and 9007199254740991),
  contributed_at timestamptz not null default now(),
  primary key (user_id,id),
  foreign key (user_id,goal_id) references public.savings_goals(user_id,id) on delete cascade
);
create index contributions_goal on public.goal_contributions(user_id,goal_id);
alter table public.savings_goals add column contributed_paise bigint not null default 0
  check (contributed_paise between 0 and saved_paise);
-- Keep the existing mobile saved-total API. Only this trigger writes the tracked
-- portion; a legacy manual total may adjust the remainder but not erase history.
create function ledger_internal.apply_contribution() returns trigger
language plpgsql security definer set search_path = '' as $$
declare delta bigint;
begin
  delta=case tg_op when 'INSERT' then new.amount_paise when 'DELETE' then -old.amount_paise
        else new.amount_paise-old.amount_paise end;
  update public.savings_goals set saved_paise=saved_paise+delta, contributed_paise=contributed_paise+delta
    where user_id=coalesce(new.user_id,old.user_id) and id=coalesce(new.goal_id,old.goal_id);
  return null;
end $$;
create trigger apply_contribution after insert or update or delete on public.goal_contributions
  for each row execute function ledger_internal.apply_contribution();

create table public.user_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  appearance text not null default 'system' check (appearance in ('system','light','dark')),
  save_ai_history boolean not null default false
);
create table public.ai_conversations (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  created_at timestamptz not null default now(), primary key (user_id,id)
);
create table public.ai_messages (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(), conversation_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null check (length(btrim(content)) between 1 and 8000),
  created_at timestamptz not null default now(), primary key (user_id,id),
  foreign key (user_id,conversation_id) references public.ai_conversations(user_id,id) on delete cascade
);
create index messages_conversation_date on public.ai_messages(user_id,conversation_id,created_at,id);

do $$
declare tbl text;
begin
  foreach tbl in array array['financial_accounts','account_transfers','goal_contributions','user_preferences','ai_conversations','ai_messages'] loop
    execute format('alter table public.%I enable row level security',tbl);
    execute format('revoke all on public.%I from public, anon, authenticated',tbl);
    execute format('grant select, insert, update, delete on public.%I to authenticated',tbl);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',tbl);
  end loop;
end $$;
-- Restrict changes to fields that may legitimately change after posting.
revoke update on public.financial_accounts,public.goal_contributions from authenticated;
grant update(name,account_type,colour,icon,opening_balance_paise,archived) on public.financial_accounts to authenticated;
grant update(amount_paise,contributed_at) on public.goal_contributions to authenticated;
revoke insert,update on public.savings_goals from authenticated;
grant insert(user_id,id,name,target_paise,saved_paise,target_date),
      update(name,target_paise,saved_paise,target_date) on public.savings_goals to authenticated;
create policy history_opt_in on public.ai_conversations as restrictive for insert to authenticated
  with check (exists(select 1 from public.user_preferences where user_id=(select auth.uid()) and save_ai_history));
create policy history_opt_in on public.ai_messages as restrictive for insert to authenticated
  with check (exists(select 1 from public.user_preferences where user_id=(select auth.uid()) and save_ai_history));
revoke all on all tables in schema ledger_internal from public, anon, authenticated;
revoke all on all functions in schema ledger_internal from public, anon, authenticated;

-- Balances are derived, never incremented by client calls. Each transfer is one
-- row and both signed legs share the same MVCC snapshot. Return decimal strings
-- so JSON/JavaScript cannot round a sum larger than Number.MAX_SAFE_INTEGER.
create function public.account_balances_at(as_of timestamptz default now())
returns table(account_id uuid,balance_paise text) language sql stable security invoker set search_path = '' as $$
  with movements(account_id,delta) as (
    select t.account_id,case t.kind when 'income' then t.amount_paise else -t.amount_paise end
    from public.transactions t where t.user_id=(select auth.uid())
      and (t.occurred_on,t.occurred_time) <= ((as_of at time zone 'Asia/Kolkata')::date,(as_of at time zone 'Asia/Kolkata')::time)
    union all select source_account_id,-amount_paise from public.account_transfers
      where user_id=(select auth.uid()) and transferred_at <= as_of
    union all select destination_account_id,amount_paise from public.account_transfers
      where user_id=(select auth.uid()) and transferred_at <= as_of
  )
  select a.id,(a.opening_balance_paise+coalesce(sum(m.delta),0))::text
    from public.financial_accounts a left join movements m on m.account_id=a.id
    where a.user_id=(select auth.uid()) and a.opened_on <= (as_of at time zone 'Asia/Kolkata')::date
    group by a.user_id,a.id;
$$;
create function public.financial_summary(as_of timestamptz default now())
returns table(total_balance_paise text,month_income_paise text,month_expense_paise text)
language sql stable security invoker set search_path = '' as $$
  select (select coalesce(sum(balance_paise::numeric),0)::text from public.account_balances_at(as_of)),
    coalesce(sum(amount_paise) filter (where kind='income'),0)::text,
    coalesce(sum(amount_paise) filter (where kind='expense'),0)::text
  from public.transactions where user_id=(select auth.uid())
    and occurred_on >= date_trunc('month',as_of at time zone 'Asia/Kolkata')::date
    and (occurred_on,occurred_time) <= ((as_of at time zone 'Asia/Kolkata')::date,(as_of at time zone 'Asia/Kolkata')::time);
$$;
revoke all on function public.account_balances_at(timestamptz),public.financial_summary(timestamptz) from public,anon,authenticated;
grant execute on function public.account_balances_at(timestamptz),public.financial_summary(timestamptz) to authenticated;
commit;
