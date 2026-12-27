-- Store database: catalog, customers, orders and settings. Every table has row level security.

create table public.loja (
  id int primary key default 1 check (id = 1),
  nome text not null,
  descricao text not null default '',
  telefone text not null default '',
  email text not null default '',
  cidade text not null default '',
  chave_pix text not null default '',
  frete numeric(10,2) not null default 20 check (frete >= 0),
  frete_gratis_acima numeric(10,2) not null default 500 check (frete_gratis_acima >= 0),
  -- Cheese can only be delivered inside this postal code range (digits only).
  cep_inicial text not null default '01000000' check (cep_inicial ~ '^[0-9]{8}$'),
  cep_final text not null default '09999999' check (cep_final ~ '^[0-9]{8}$')
);

create table public.produtos (
  id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
  nome text not null check (length(nome) between 1 and 120),
  categoria text not null check (categoria in ('queijos','vinhos','doces','destilados','acessorios','kits')),
  grupo text not null default '',
  preco numeric(10,2) not null check (preco >= 0),
  preco_antigo numeric(10,2) check (preco_antigo > preco),
  unidade text not null default 'un' check (unidade in ('un','kg')),
  pais text,
  premium boolean not null default false,
  mais_pedido boolean not null default false,
  zero_lactose boolean not null default false,
  foto text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Who can use the back office. Rows are added from the SQL editor only.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.perfis (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  assinante boolean not null default false,
  notificacoes boolean not null default false
);

create table public.enderecos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  apelido text not null check (length(apelido) <= 40),
  nome text not null check (length(nome) between 2 and 80),
  telefone text not null check (length(telefone) between 8 and 20),
  cep text not null check (cep ~ '^[0-9]{5}-?[0-9]{3}$'),
  rua text not null check (length(rua) between 1 and 120),
  numero text not null check (length(numero) between 1 and 20),
  bairro text not null check (length(bairro) between 1 and 80),
  cidade text not null check (length(cidade) between 1 and 80),
  estado text not null check (estado ~ '^[A-Z]{2}$'),
  referencia text check (length(referencia) <= 160),
  criado_em timestamptz not null default now()
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  user_id uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  entrega_prevista timestamptz not null,
  status text not null default 'novo' check (status in ('novo','pago','preparando','enviado','entregue','cancelado')),
  pagamento text not null check (pagamento in ('pix','na_entrega')),
  subtotal numeric(12,2) not null,
  frete numeric(10,2) not null,
  total numeric(12,2) not null,
  -- Copies, so later edits do not rewrite history.
  cliente_nome text not null,
  cliente_telefone text not null,
  cliente_email text not null,
  endereco text not null
);
create index on public.pedidos (user_id, criado_em desc);

create table public.pedido_itens (
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  produto_id text not null,
  nome text not null,
  unidade text not null,
  qtd int not null check (qtd > 0),
  preco numeric(10,2) not null,
  primary key (pedido_id, produto_id)
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins a where a.user_id = auth.uid()) $$;

alter table public.loja enable row level security;
alter table public.produtos enable row level security;
alter table public.admins enable row level security;
alter table public.perfis enable row level security;
alter table public.enderecos enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;

create policy "loja: leitura" on public.loja for select using (true);
create policy "loja: admin edita" on public.loja for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "produtos: leitura" on public.produtos for select using (ativo or public.is_admin());
create policy "produtos: admin cria" on public.produtos for insert to authenticated with check (public.is_admin());
create policy "produtos: admin edita" on public.produtos for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "produtos: admin apaga" on public.produtos for delete to authenticated using (public.is_admin());

create policy "admins: ver a si mesmo" on public.admins for select to authenticated using (user_id = auth.uid());

create policy "perfis: dono" on public.perfis for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "enderecos: dono" on public.enderecos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "pedidos: dono ou admin" on public.pedidos for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "pedidos: admin muda status" on public.pedidos for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "itens: junto do pedido" on public.pedido_itens for select to authenticated
  using (exists (select 1 from public.pedidos p where p.id = pedido_id));

-- Orders are only created by criar_pedido(); admins may change the status and nothing else.
revoke insert, update, delete on public.pedidos, public.pedido_itens from anon, authenticated;
grant update (status) on public.pedidos to authenticated;
revoke insert, update, delete on public.admins from anon, authenticated;

-- Creates an order. Prices and shipping come from the database, never from the browser.
create function public.criar_pedido(p_itens jsonb, p_endereco uuid, p_pagamento text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_end public.enderecos;
  v_loja public.loja;
  v_qtd_itens int;
  v_validos int;
  v_subtotal numeric(12,2);
  v_frete numeric(10,2);
  v_tem_queijo boolean;
  v_cep text;
  v_id uuid;
begin
  if v_user is null then raise exception 'Entre na sua conta para comprar.'; end if;
  if p_pagamento is null or p_pagamento not in ('pix','na_entrega') then raise exception 'Forma de pagamento inválida.'; end if;
  if (select count(*) from public.pedidos where user_id = v_user and status = 'novo' and criado_em > now() - interval '1 hour') >= 5 then
    raise exception 'Você tem muitos pedidos em aberto. Fale com a loja.';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) not between 1 and 60 then
    raise exception 'Seu carrinho está vazio.';
  end if;

  select count(*), count(distinct i.id) filter (where p.id is not null and i.qtd between 1 and 99)
    into v_qtd_itens, v_validos
    from jsonb_to_recordset(p_itens) as i(id text, qtd int)
    left join public.produtos p on p.id = i.id and p.ativo;
  if v_qtd_itens <> v_validos then raise exception 'Um dos itens não está mais disponível. Revise o carrinho.'; end if;

  select * into v_end from public.enderecos where id = p_endereco and user_id = v_user;
  if not found then raise exception 'Escolha o endereço de entrega.'; end if;
  select * into v_loja from public.loja where id = 1;

  select sum(p.preco * i.qtd), bool_or(p.categoria = 'queijos')
    into v_subtotal, v_tem_queijo
    from jsonb_to_recordset(p_itens) as i(id text, qtd int)
    join public.produtos p on p.id = i.id;

  v_cep := replace(v_end.cep, '-', '');
  if v_tem_queijo and v_cep not between v_loja.cep_inicial and v_loja.cep_final then
    raise exception 'Queijos não são entregues nesse CEP.';
  end if;
  v_frete := case when v_subtotal >= v_loja.frete_gratis_acima then 0 else v_loja.frete end;

  insert into public.pedidos (user_id, entrega_prevista, pagamento, subtotal, frete, total, cliente_nome, cliente_telefone, cliente_email, endereco)
  values (
    v_user,
    (date_trunc('day', now() at time zone 'America/Sao_Paulo') + interval '1 day 12 hours') at time zone 'America/Sao_Paulo',
    p_pagamento, v_subtotal, v_frete, v_subtotal + v_frete,
    v_end.nome, v_end.telefone,
    coalesce((select email from auth.users where id = v_user), ''),
    concat_ws(' - ', v_end.rua || ', ' || v_end.numero, v_end.bairro, v_end.cidade || '/' || v_end.estado, 'CEP ' || v_end.cep, nullif(v_end.referencia, ''))
  )
  returning id into v_id;

  insert into public.pedido_itens (pedido_id, produto_id, nome, unidade, qtd, preco)
  select v_id, p.id, p.nome, p.unidade, i.qtd, p.preco
    from jsonb_to_recordset(p_itens) as i(id text, qtd int)
    join public.produtos p on p.id = i.id;

  return v_id;
end $$;

revoke execute on function public.criar_pedido(jsonb, uuid, text) from public, anon;
grant execute on function public.criar_pedido(jsonb, uuid, text) to authenticated;

-- Product photos: anyone can see them, only admins can upload or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', true, 3145728, array['image/jpeg','image/png','image/webp']);
create policy "fotos: admin envia" on storage.objects for insert to authenticated with check (bucket_id = 'produtos' and public.is_admin());
create policy "fotos: admin lista" on storage.objects for select to authenticated using (bucket_id = 'produtos' and public.is_admin());
create policy "fotos: admin apaga" on storage.objects for delete to authenticated using (bucket_id = 'produtos' and public.is_admin());
