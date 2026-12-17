-- Cole tudo isto no Supabase: SQL Editor → New query → Run.
-- Cria as tabelas do app e garante que cada pessoa só enxerga os próprios dados.

create table if not exists public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null default '',
  categorias text[] not null default '{}',
  criado_em timestamptz not null default now()
);

create table if not exists public.gastos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  valor numeric(12,2) not null check (valor > 0),
  descricao text not null,
  categoria text not null,
  data date not null,
  parcelas int not null default 1 check (parcelas between 1 and 48),
  forma text,
  criado_em timestamptz not null default now()
);

create table if not exists public.fixos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  valor numeric(12,2) not null check (valor > 0),
  descricao text not null,
  categoria text not null,
  dia int not null check (dia between 1 and 31),
  freq text not null default 'mensal' check (freq in ('mensal','trimestral','anual')),
  inicio date not null,
  fim date,
  lembrete boolean not null default true,
  forma text,
  criado_em timestamptz not null default now()
);

create table if not exists public.recebimentos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  valor numeric(12,2) not null check (valor > 0),
  cliente text not null,
  servico text not null default '',
  descricao text not null default '',
  vencimento date not null,
  forma text not null default 'Pix',
  recebido_em date,
  criado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;
alter table public.gastos enable row level security;
alter table public.fixos enable row level security;
alter table public.recebimentos enable row level security;

drop policy if exists "dono" on public.perfis;
drop policy if exists "dono" on public.gastos;
drop policy if exists "dono" on public.fixos;
drop policy if exists "dono" on public.recebimentos;

create policy "dono" on public.perfis for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "dono" on public.gastos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dono" on public.fixos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dono" on public.recebimentos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Novos projetos do Supabase não liberam tabelas novas automaticamente: libera só para quem está logado.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.perfis, public.gastos, public.fixos, public.recebimentos to authenticated;

create index if not exists gastos_user_data on public.gastos (user_id, data);
create index if not exists recebimentos_user on public.recebimentos (user_id, vencimento);
