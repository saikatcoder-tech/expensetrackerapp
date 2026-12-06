-- Existing transfers remain valid; title and description are optional.
alter table public.account_transfers
  add column title text check (length(btrim(title)) between 1 and 120),
  add column note text check (length(note) <= 500);
