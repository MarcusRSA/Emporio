-- Online card payment (Mercado Pago). Replaces "pay on delivery".

alter table public.loja add column mp_public_key text not null default '';
alter table public.pedidos add column mp_pagamento_id text;
alter table public.pedidos drop constraint pedidos_status_check;
alter table public.pedidos add constraint pedidos_status_check
  check (status in ('aguardando_pagamento','novo','pago','preparando','enviado','entregue','cancelado'));
alter table public.pedidos drop constraint pedidos_pagamento_check;
-- 'na_entrega' stays valid only for orders placed before this change.
alter table public.pedidos add constraint pedidos_pagamento_check check (pagamento in ('pix','cartao','na_entrega'));

create or replace function public.criar_pedido(p_itens jsonb, p_endereco uuid, p_pagamento text)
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
  if p_pagamento is null or p_pagamento not in ('pix','cartao') then raise exception 'Forma de pagamento inválida.'; end if;
  -- Card attempts count even when refused, so the store cannot be used to test stolen cards.
  if (select count(*) from public.pedidos
       where user_id = v_user and criado_em > now() - interval '1 hour'
         and ((p_pagamento = 'cartao' and pagamento = 'cartao') or (p_pagamento = 'pix' and pagamento = 'pix' and status = 'novo'))) >= 5 then
    raise exception 'Muitas tentativas em pouco tempo. Aguarde ou fale com a loja.';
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

  insert into public.pedidos (user_id, status, entrega_prevista, pagamento, subtotal, frete, total, cliente_nome, cliente_telefone, cliente_email, endereco)
  values (
    v_user,
    case when p_pagamento = 'cartao' then 'aguardando_pagamento' else 'novo' end,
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

-- Applies what Mercado Pago says about a payment. Only the server function (service role) may call it.
create function public.registrar_pagamento(p_pedido uuid, p_mp_id text, p_status text, p_valor numeric)
returns void
language sql security definer set search_path = ''
as $$
  update public.pedidos set
    mp_pagamento_id = p_mp_id,
    status = case
      when p_status = 'approved' and status = 'aguardando_pagamento' and p_valor = total then 'pago'
      when p_status in ('rejected','cancelled') and status = 'aguardando_pagamento' then 'cancelado'
      when p_status in ('refunded','charged_back') then 'cancelado'
      else status
    end
  where id = p_pedido and pagamento = 'cartao' and (mp_pagamento_id is null or mp_pagamento_id = p_mp_id);
$$;
revoke execute on function public.registrar_pagamento(uuid, text, text, numeric) from public, anon, authenticated;
grant execute on function public.registrar_pagamento(uuid, text, text, numeric) to service_role;

-- The customer may cancel until the store starts preparing. Paid card orders are not handled here:
-- they need a refund first, which the server function does.
create function public.cancelar_pedido(p_pedido uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.pedidos set status = 'cancelado'
   where id = p_pedido and user_id = auth.uid()
     and status in ('aguardando_pagamento','novo','pago')
     and not (pagamento = 'cartao' and mp_pagamento_id is not null);
  if not found then raise exception 'Este pedido não pode mais ser cancelado pelo site. Fale com a loja.'; end if;
end $$;
revoke execute on function public.cancelar_pedido(uuid) from public, anon;
grant execute on function public.cancelar_pedido(uuid) to authenticated;
