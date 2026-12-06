create table public.category_limits (
  user_id uuid not null default auth.uid(),
  month_start date not null check (extract(day from month_start) = 1),
  category_id uuid not null,
  limit_paise bigint not null check (limit_paise between 1 and 9007199254740991),
  primary key (user_id, month_start, category_id),
  foreign key (user_id, category_id) references public.categories(user_id, id) on delete cascade
);
alter table public.category_limits enable row level security;
revoke all on public.category_limits from public, anon, authenticated;
grant select, insert, update, delete on public.category_limits to authenticated;
create policy own_category_limits on public.category_limits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
