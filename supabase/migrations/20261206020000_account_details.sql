begin;

alter table public.financial_accounts add column custom_type text
  check (custom_type is null or (account_type = 'other' and length(btrim(custom_type)) between 1 and 40));
grant update(custom_type) on public.financial_accounts to authenticated;

-- Existing foreign keys already prevent deleting accounts referenced by ledger history.
create policy keep_unassigned_account on public.financial_accounts as restrictive
  for delete to authenticated using (account_type <> 'unassigned');

commit;
