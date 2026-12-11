-- Cash the owner takes out of the drawer, with its full audit trail.
-- The phone copies each entry here; the owner's dashboard reads them.
--
-- Built for audit: rows can be added and updated but never deleted (there is no
-- delete policy, so "Start fresh" on a phone can't erase them), and a trigger
-- refuses any update that drops or rewrites an earlier step in `events`.

create table public.cash_outs (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  at timestamptz not null,
  -- Who took it out (the signed-in user on the phone).
  by_name text not null,
  -- The current values; the first entry in `events` holds the original input.
  amount numeric(12, 2) not null check (amount > 0),
  reason text not null,
  note text,
  status text not null check (status in ('Recorded', 'Edited', 'Voided')),
  voided_at timestamptz,
  voided_by text,
  -- [{ type: 'recorded'|'edited'|'voided', at, by, amount, reason, note?, why? }], oldest first.
  events jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index cash_outs_owner_at_idx on public.cash_outs (owner_id, at desc);

alter table public.cash_outs enable row level security;

create policy "Owners read their own cash outs" on public.cash_outs
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners add their own cash outs" on public.cash_outs
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners update their own cash outs" on public.cash_outs
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- No delete policy on purpose.

create function public.cash_outs_keep_trail() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_len int := jsonb_array_length(old.events);
begin
  -- The trail may only grow: every earlier step must still be there, unchanged and in order.
  if jsonb_array_length(new.events) < old_len
     or coalesce(
          (select jsonb_agg(t.e order by t.n)
             from jsonb_array_elements(new.events) with ordinality as t (e, n)
            where t.n <= old_len),
          '[]'::jsonb
        ) is distinct from old.events then
    raise exception 'cash_outs.events is an audit trail and can only be added to';
  end if;
  return new;
end;
$$;

create trigger cash_outs_keep_trail
  before update on public.cash_outs
  for each row execute function public.cash_outs_keep_trail();
