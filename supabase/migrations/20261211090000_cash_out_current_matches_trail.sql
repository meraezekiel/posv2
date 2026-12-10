-- Cash out integrity, part 3: the current columns must agree with the trail.
-- Before this, only `events` was guarded, so `amount`, `at`, `reason` or `status`
-- could be changed directly and the dashboard would show (and total) the new
-- numbers while the trail still looked untouched. Run it after part 2.
--
-- The phone always sets the current values from the last step of the trail
-- (src/cloud/rows.ts cashOutRow), so every honest write passes these checks.
-- Every refusal mentions "audit trail", which the phone reports as a refused
-- entry instead of retrying forever.

create or replace function public.cash_outs_keep_trail() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_len int;
  first_step jsonb;
  last_step jsonb;
  expected_status text;
begin
  new.updated_at := now();

  if jsonb_typeof(new.events) is distinct from 'array' or jsonb_array_length(new.events) = 0 then
    raise exception 'cash_outs.events is an audit trail and needs at least the first step';
  end if;

  if tg_op = 'INSERT' then
    new.received_at := now();
    new.events := (
      select jsonb_agg(t.e || jsonb_build_object('received_at', now()) order by t.n)
        from jsonb_array_elements(new.events) with ordinality as t (e, n)
    );
  else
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

    -- When it was taken out, and by whom, never change after the fact.
    if new.at is distinct from old.at or new.by_name is distinct from old.by_name then
      raise exception 'cash_outs: at and by_name are fixed by the audit trail';
    end if;
    if old.voided_at is not null
       and (new.voided_at is distinct from old.voided_at or new.voided_by is distinct from old.voided_by) then
      raise exception 'cash_outs: a void is final in the audit trail';
    end if;

    -- Keep the server's own record of the old steps and stamp the new ones.
    new.events := old.events || coalesce(
      (select jsonb_agg(t.e || jsonb_build_object('received_at', now()) order by t.n)
         from jsonb_array_elements(new.events) with ordinality as t (e, n)
        where t.n > old_len),
      '[]'::jsonb
    );
    new.received_at := old.received_at;
  end if;

  -- The current values are the last step's values; the time is the first step's.
  first_step := new.events -> 0;
  last_step := new.events -> -1;
  expected_status := case
    when last_step ->> 'type' = 'voided' then 'Voided'
    when exists (select 1 from jsonb_array_elements(new.events) as t (e) where t.e ->> 'type' = 'edited') then 'Edited'
    else 'Recorded'
  end;

  if new.at is distinct from (first_step ->> 'at')::timestamptz
     or new.amount is distinct from (last_step ->> 'amount')::numeric
     or new.reason is distinct from last_step ->> 'reason'
     or coalesce(new.note, '') is distinct from coalesce(last_step ->> 'note', '')
     or new.status is distinct from expected_status
     or (new.voided_at is not null) is distinct from (last_step ->> 'type' = 'voided') then
    raise exception 'cash_outs: the current values must match the last step of the audit trail';
  end if;

  return new;
end;
$$;

-- The trigger from part 2 already calls this function on insert and update.

-- Which cash outs the phone held at its last sync, so the dashboard can check
-- each one arrived. A count alone hid gaps whenever the account also held cash
-- outs from an earlier phone or before a reset.
alter table public.stores add column if not exists cash_out_ids_on_phone text[];
