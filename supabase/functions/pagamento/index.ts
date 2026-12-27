// Card payments with Mercado Pago. Two callers:
//  - the signed-in customer, to charge an order that is waiting for payment;
//  - Mercado Pago itself (webhook), when a payment changes later.
// Secret needed: MP_ACCESS_TOKEN. Deploy with "Verify JWT" turned off (the webhook has no login).
import { createClient } from 'npm:@supabase/supabase-js@2';

const banco = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const MP = Deno.env.get('MP_API_URL') ?? 'https://api.mercadopago.com';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function mercadoPago(caminho: string, init: RequestInit = {}): Promise<Response> {
  return fetch(MP + caminho, {
    ...init,
    signal: AbortSignal.timeout(20000),
    headers: { Authorization: `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}`, 'Content-Type': 'application/json', ...init.headers },
  });
}

async function registrar(pagamento: { id: number; status: string; transaction_amount: number; external_reference?: string }) {
  if (!UUID.test(pagamento.external_reference ?? '')) return;
  const { error } = await banco.rpc('registrar_pagamento', {
    p_pedido: pagamento.external_reference, p_mp_id: String(pagamento.id), p_status: pagamento.status, p_valor: pagamento.transaction_amount,
  });
  if (error) throw new Error(error.message);
  // Money that arrives for an order cancelled in the meantime goes back.
  if (pagamento.status === 'approved') {
    const { data } = await banco.from('pedidos').select('status').eq('id', pagamento.external_reference!).maybeSingle();
    if (data?.status === 'cancelado' && !(await estornar(String(pagamento.id)))) throw new Error('estorno falhou');
  }
}

async function estornar(id: string): Promise<boolean> {
  const r = await mercadoPago(`/v1/payments/${id}/refunds`, { method: 'POST', headers: { 'X-Idempotency-Key': `estorno-${id}` }, body: '{}' });
  return r.ok;
}

/** Cancels a card order, giving the money back first. The customer until preparation starts; the store at any time. */
async function cancelar(req: Request, pedido: string): Promise<Response> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const { data: auth } = await banco.auth.getUser(token);
  if (!auth.user) return resposta({ erro: 'Entre na sua conta.' }, 401);
  if (!UUID.test(pedido)) return resposta({ erro: 'Pedido inválido.' }, 400);
  const { data: p } = await banco.from('pedidos').select('id, user_id, status, pagamento, mp_pagamento_id').eq('id', pedido).maybeSingle();
  const admin = !!(await banco.from('admins').select('user_id').eq('user_id', auth.user.id).maybeSingle()).data;
  if (!p || p.pagamento !== 'cartao' || (!admin && p.user_id !== auth.user.id) || p.status === 'cancelado'
      || (!admin && !['aguardando_pagamento', 'pago'].includes(p.status))) {
    return resposta({ erro: 'Este pedido não pode mais ser cancelado pelo site. Fale com a loja.' }, 409);
  }
  if (p.mp_pagamento_id) {
    const atual = await mercadoPago(`/v1/payments/${p.mp_pagamento_id}`);
    if (!atual.ok) return resposta({ erro: 'Não conseguimos falar com o Mercado Pago. Tente de novo.' }, 502);
    const situacao = (await atual.json()).status;
    let devolvido = situacao === 'refunded' || situacao === 'cancelled' || situacao === 'rejected';
    if (situacao === 'approved') devolvido = await estornar(p.mp_pagamento_id);
    if (situacao === 'pending' || situacao === 'in_process') {
      devolvido = (await mercadoPago(`/v1/payments/${p.mp_pagamento_id}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) })).ok;
    }
    if (!devolvido) return resposta({ erro: 'O estorno não foi aceito. Fale com a loja.' }, 502);
  }
  const { error } = await banco.from('pedidos').update({ status: 'cancelado' }).eq('id', p.id);
  if (error) throw new Error(error.message);
  return resposta({ status: 'cancelado' });
}

/** The notification body is not trusted: the payment is read back from Mercado Pago. */
async function webhook(id: string): Promise<Response> {
  if (!/^\d{1,20}$/.test(id)) return resposta({ ok: true });
  const r = await mercadoPago(`/v1/payments/${id}`);
  if (r.status === 404) return resposta({ ok: true });
  if (!r.ok) return resposta({ erro: 'tente de novo' }, 500);
  await registrar(await r.json());
  return resposta({ ok: true });
}

async function cobrar(req: Request, corpo: any): Promise<Response> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const { data: auth } = await banco.auth.getUser(token);
  if (!auth.user) return resposta({ erro: 'Entre na sua conta para pagar.' }, 401);
  if (!Deno.env.get('MP_ACCESS_TOKEN')) return resposta({ erro: 'A loja ainda não ativou o pagamento com cartão.' }, 503);

  const { pedido, cartao } = corpo ?? {};
  const parcelas = Number(cartao?.installments);
  if (!UUID.test(pedido ?? '') || typeof cartao?.token !== 'string' || typeof cartao?.payment_method_id !== 'string' || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12) {
    return resposta({ erro: 'Dados de pagamento inválidos.' }, 400);
  }
  const { data: p } = await banco.from('pedidos').select('id, numero, total, user_id, status, pagamento, mp_pagamento_id').eq('id', pedido).maybeSingle();
  if (!p || p.user_id !== auth.user.id || p.pagamento !== 'cartao' || p.status !== 'aguardando_pagamento' || p.mp_pagamento_id) {
    return resposta({ erro: 'Este pedido não está aguardando pagamento.' }, 409);
  }

  const publico = Deno.env.get('SUPABASE_URL')!;
  let r: Response;
  try {
    r = await mercadoPago('/v1/payments', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': p.id }, // one order is charged at most once
      body: JSON.stringify({
        transaction_amount: Number(p.total), // from the database, never from the browser
        token: cartao.token,
        installments: parcelas,
        payment_method_id: cartao.payment_method_id,
        issuer_id: cartao.issuer_id ?? undefined,
        payer: { email: auth.user.email, identification: cartao.payer?.identification },
        description: `Pedido #${p.numero}`,
        external_reference: p.id,
        notification_url: publico.startsWith('https://') ? `${publico}/functions/v1/pagamento` : undefined,
      }),
    });
  } catch {
    r = new Response(null, { status: 504 });
  }
  if (r.status >= 500) return resposta({ erro: 'Não conseguimos confirmar o pagamento. Veja em "Meus pedidos" antes de tentar de novo.' }, 502);
  // A wrong or expired Access Token is the store's problem, not the customer's card.
  if (r.status === 401 || r.status === 403) return resposta({ erro: 'O pagamento com cartão está indisponível. Pague com Pix ou fale com a loja.' }, 503);
  if (!r.ok) {
    await banco.from('pedidos').update({ status: 'cancelado' }).eq('id', p.id).eq('status', 'aguardando_pagamento');
    return resposta({ status: 'rejected', detalhe: 'dados_invalidos' });
  }
  const pagamento = await r.json();
  await registrar(pagamento);
  return resposta({ status: pagamento.status, detalhe: pagamento.status_detail });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return resposta({ erro: 'método não permitido' }, 405);
  try {
    const url = new URL(req.url);
    const corpo = await req.json().catch(() => ({}));
    const tipo = url.searchParams.get('type') ?? corpo.type;
    if (tipo === 'payment') return await webhook(String(url.searchParams.get('data.id') ?? corpo.data?.id ?? ''));
    if (typeof corpo.cancelar === 'string') return await cancelar(req, corpo.cancelar);
    return await cobrar(req, corpo);
  } catch (e) {
    console.error(e);
    return resposta({ erro: 'Erro interno.' }, 500);
  }
});
