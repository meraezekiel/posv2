-- Cash out integrity, part 2: the server keeps its own clock, so a phone whose
-- date was changed can't quietly backdate a cash out, and the dashboard can
-- compare how many cash outs the phone has with how many arrived.
-- Run it after the first cash_outs migration.

-- When the server first saw the entry. Set by the database, never by the phone.
alter table public.cash_outs add column if not exists received_at timestamptz not null default now();

-- How many cash outs the phone held at its last sync, to compare with what arrived.
alter table public.stores add column if not exists cash_outs_on_phone integer not null default 0;

-- One guard for inserts and updates:
--   * stamps every step of the trail with the time the server received it,
--   * refuses any update that drops or rewrites an earlier step (the stamps are ignored in that check),
--   * keeps received_at as first set.
create or replace function public.cash_outs_keep_trail() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_len int;
begin
  new.updated_at := now();

  if tg_op = 'INSERT' then
    new.received_at := now();
    new.events := coalesce(
      (select jsonb_agg(t.e || jsonb_build_object('received_at', now()) order by t.n)
         from jsonb_array_elements(new.events) with ordinality as t (e, n)),
      '[]'::jsonb
    );
    return new;
  end if;

  old_len := jsonb_array_length(old.events);

  -- The trail may only grow: every earlier step must still be there, unchanged and in order.
  if jsonb_array_length(new.events) < old_len
     or coalesce(
          (select jsonb_agg(t.e - 'received_at' order by t.n)
             from jsonb_array_elements(new.events) with ordinality as t (e, n)
            where t.n <= old_len),
          '[]'::jsonb
        ) is distinct from coalesce(
          (select jsonb_agg(t.e - 'received_at' order by t.n)
             from jsonb_array_elements(old.events) with ordinality as t (e, n)),
          '[]'::jsonb
        ) then
    raise exception 'cash_outs.events is an audit trail and can only be added to';
  end if;

  -- Keep the server's own record of the old steps and stamp the new ones.
  new.events := old.events || coalesce(
    (select jsonb_agg(t.e || jsonb_build_object('received_at', now()) order by t.n)
       from jsonb_array_elements(new.events) with ordinality as t (e, n)
      where t.n > old_len),
    '[]'::jsonb
  );
  new.received_at := old.received_at;
  return new;
end;
$$;

drop trigger if exists cash_outs_keep_trail on public.cash_outs;
create trigger cash_outs_keep_trail
  before insert or update on public.cash_outs
  for each row execute function public.cash_outs_keep_trail();
