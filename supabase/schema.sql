-- Tempero & Sabor – esquema do banco no Supabase (Postgres).
-- Rode no SQL Editor do Supabase quando for colocar o site em produção.

create table if not exists config (
  id int primary key default 1,
  data jsonb not null,               -- loja, horários, preços, cardápio da semana, itens, bebidas, bairros
  updated_at timestamptz default now(),
  constraint single_row check (id = 1)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  num serial,
  created_at timestamptz default now(),
  order_date date default (now() at time zone 'America/Sao_Paulo')::date,
  status text not null default 'novo' check (status in ('novo','preparo','saiu','entregue','cancelado')),
  for_day text,
  customer_name text not null,
  customer_phone text not null,
  mode text not null check (mode in ('entrega','retirada')),
  address jsonb,
  items jsonb not null,
  subtotal numeric(10,2) not null,
  fee numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  payment jsonb not null
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  bairro text,
  note text,
  consent boolean not null default false,   -- aceita receber o cardápio (LGPD)
  consent_at timestamptz,
  optout boolean not null default false,    -- pediu para sair
  origin text default 'manual',
  created_at timestamptz default now()
);

create table if not exists broadcasts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  dish text, message text, mode text,
  total int, sent int, failed int
);

-- Segurança: o público só pode LER a config e CRIAR pedidos; o resto exige login do dono.
alter table config enable row level security;
alter table orders enable row level security;
alter table customers enable row level security;
alter table broadcasts enable row level security;

create policy "config leitura publica" on config for select using (true);
create policy "config dono" on config for all to authenticated using (true) with check (true);
create policy "pedido publico cria" on orders for insert to anon with check (status = 'novo');
create policy "pedidos dono" on orders for all to authenticated using (true) with check (true);
create policy "clientes dono" on customers for all to authenticated using (true) with check (true);
create policy "disparos dono" on broadcasts for all to authenticated using (true) with check (true);

-- Cadastro automático do cliente pelo checkout (só com consentimento), sem expor a tabela.
create or replace function upsert_customer_from_order(p_name text, p_phone text, p_bairro text, p_consent boolean)
returns void language sql security definer as $$
  insert into customers (name, phone, bairro, consent, consent_at, origin)
  values (p_name, p_phone, p_bairro, p_consent, case when p_consent then now() end, 'site')
  on conflict (phone) do update set
    bairro = coalesce(excluded.bairro, customers.bairro),
    consent = customers.consent or (excluded.consent and not customers.optout),
    consent_at = coalesce(customers.consent_at, excluded.consent_at);
$$;
grant execute on function upsert_customer_from_order to anon;

-- Tempo real para o painel de pedidos
alter publication supabase_realtime add table orders;
