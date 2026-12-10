-- Owner dashboard: the phone copies its products and sales here, and the
-- owner's web dashboard reads them. One owner account = one store.
-- Every row belongs to the signed-in owner; row-level security keeps each
-- owner to their own rows, whichever app (phone or web) is asking.

create table public.stores (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '',
  vat_enabled boolean not null default true,
  -- When the phone last finished a sync, so the dashboard can say how fresh it is.
  synced_at timestamptz not null default now()
);

create table public.products (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  category text,
  unit text not null default 'pc',
  price numeric(12, 2) not null,
  cost numeric(12, 2),
  -- Can go negative when the shelf was oversold; the phone shows it as "short".
  stock integer not null,
  low integer not null default 0,
  quick boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create table public.sales (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  no text not null,
  at timestamptz not null,
  method text not null,
  cashier text not null,
  status text not null check (status in ('Completed', 'Voided', 'Refunded')),
  -- What the sale still counts for: refunded units are taken off, worked out on the phone.
  amount numeric(12, 2) not null,
  -- Cash half of a Split payment.
  cash_part numeric(12, 2) not null default 0,
  ref_no text,
  customer_name text,
  -- [{ pid, name, qty, refunded, price }]
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, no)
);

create index sales_owner_at_idx on public.sales (owner_id, at desc);

alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;

create policy "Owners manage their own store" on public.stores
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage their own products" on public.products
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners manage their own sales" on public.sales
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
