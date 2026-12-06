-- One row per user, reused each hour. Clients may consume, but never reset, their allowance.
create table public.assistant_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null check (requests between 1 and 30)
);
alter table public.assistant_usage enable row level security;
revoke all on public.assistant_usage from public, anon, authenticated;

-- Returns zero when admitted, otherwise seconds until the next window.
create function public.consume_assistant_request() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  bucket timestamptz := date_trunc('hour', statement_timestamp(), 'UTC');
begin
  if owner_id is null then raise exception 'Authentication required'; end if;
  insert into public.assistant_usage as usage (user_id, window_start, requests)
    values (owner_id, bucket, 1)
  on conflict (user_id) do update
    set window_start = greatest(usage.window_start, excluded.window_start),
        requests = case when usage.window_start < excluded.window_start then 1 else usage.requests + 1 end
    where usage.window_start < excluded.window_start or usage.requests < 30;
  if found then return 0; end if;
  return greatest(1, ceil(extract(epoch from bucket + interval '1 hour' - statement_timestamp()))::integer);
end;
$$;
revoke all on function public.consume_assistant_request() from public, anon, authenticated;
grant execute on function public.consume_assistant_request() to authenticated;
