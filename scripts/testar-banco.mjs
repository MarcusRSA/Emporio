// Security checks against a LOCAL Supabase (`npx supabase start`). Creates test users and orders.
// Run: SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_KEY=... node scripts/testar-banco.mjs
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_KEY: service } = process.env;
if (!/127\.0\.0\.1|localhost/.test(url ?? '')) throw new Error('Este teste só roda contra um Supabase local.');
const opcoes = { auth: { persistSession: false } };
const raiz = createClient(url, service, opcoes);

async function usuario(nome) {
  const c = createClient(url, anon, opcoes);
  const email = `${nome}-${Date.now()}@teste.local`;
  const { data, error } = await c.auth.signUp({ email, password: 'senha-de-teste-123' });
  assert.ifError(error);
  return { c, id: data.user.id, email };
}
const endereco = async (c, cep) => {
  const r = await c.from('enderecos').insert({ apelido: 'Casa', nome: 'Pessoa Teste', telefone: '11999999999', cep, rua: 'Rua A', numero: '1', bairro: 'Moema', cidade: 'São Paulo', estado: 'SP' }).select().single();
  assert.ifError(r.error);
  return r.data.id;
};
const pedir = (c, itens, end, pag = 'pix') => c.rpc('criar_pedido', { p_itens: itens, p_endereco: end, p_pagamento: pag });
let n = 0;
const teste = async (nome, fn) => { await fn(); n++; console.log('ok', nome); };

const visitante = createClient(url, anon, opcoes);
const ana = await usuario('ana');
const bruno = await usuario('bruno');
const dono = await usuario('dono');
assert.ifError((await raiz.from('admins').insert({ user_id: dono.id })).error);
const sp = await endereco(ana.c, '04077-000');
const fora = await endereco(ana.c, '13010-000');
let pedido;

await teste('visitante lê o catálogo e não grava nada', async () => {
  assert.equal((await visitante.from('produtos').select('id')).data.length, 57);
  assert.ok((await visitante.from('produtos').insert({ id: 'x', nome: 'x', categoria: 'vinhos', preco: 1 })).error);
  assert.ok((await pedir(visitante, [{ id: 'gouda', qtd: 1 }], sp)).error);
  assert.equal((await visitante.from('pedidos').select('*')).data?.length ?? 0, 0);
});
await teste('total vem do banco, com frete', async () => {
  const r = await pedir(ana.c, [{ id: 'brie-alemao', qtd: 2, preco: 0.01 }], sp);
  assert.ifError(r.error);
  pedido = r.data;
  const p = (await ana.c.from('pedidos').select('*, pedido_itens(*)').eq('id', pedido).single()).data;
  assert.equal(Number(p.total), 240);
  assert.equal(Number(p.pedido_itens[0].preco), 110);
});
await teste('recusa queijo fora da área, quantidade inválida, item repetido ou inexistente', async () => {
  assert.match((await pedir(ana.c, [{ id: 'gouda', qtd: 1 }], fora)).error.message, /CEP/);
  for (const itens of [[{ id: 'gouda', qtd: -5 }], [{ id: 'gouda', qtd: 1 }, { id: 'gouda', qtd: 1 }], [{ id: 'nada', qtd: 1 }], []]) {
    assert.ok((await pedir(ana.c, itens, sp)).error, JSON.stringify(itens));
  }
});
await teste('cliente não vê nem usa dados de outro cliente', async () => {
  assert.equal((await bruno.c.from('pedidos').select('*')).data.length, 0);
  assert.equal((await bruno.c.from('pedido_itens').select('*')).data.length, 0);
  assert.equal((await bruno.c.from('enderecos').select('*')).data.length, 0);
  assert.ok((await pedir(bruno.c, [{ id: 'gouda', qtd: 1 }], sp)).error);
});
await teste('cliente não vira admin, não muda preço, pedido nem fotos', async () => {
  assert.ok((await ana.c.from('admins').insert({ user_id: ana.id })).error);
  assert.equal((await ana.c.rpc('is_admin')).data, false);
  await ana.c.from('produtos').update({ preco: 1 }).eq('id', 'gouda');
  assert.equal(Number((await visitante.from('produtos').select('preco').eq('id', 'gouda').single()).data.preco), 80);
  await ana.c.from('loja').update({ frete: 0 }).eq('id', 1);
  assert.equal(Number((await visitante.from('loja').select('frete').single()).data.frete), 20);
  await ana.c.from('pedidos').update({ status: 'pago' }).eq('id', pedido);
  assert.equal((await ana.c.from('pedidos').select('status').eq('id', pedido).single()).data.status, 'novo');
  assert.ok((await ana.c.from('pedidos').insert({ user_id: ana.id })).error);
  assert.ok((await ana.c.storage.from('produtos').upload(`invasao-${Date.now()}.png`, new Blob(['x'], { type: 'image/png' }))).error);
});
await teste('dono vê pedidos, muda só a situação, esconde produto e envia foto', async () => {
  assert.ok((await dono.c.from('pedidos').select('id')).data.some((p) => p.id === pedido));
  assert.ifError((await dono.c.from('pedidos').update({ status: 'pago' }).eq('id', pedido)).error);
  assert.ok((await dono.c.from('pedidos').update({ total: 1 }).eq('id', pedido)).error);
  assert.ifError((await dono.c.from('produtos').update({ ativo: false }).eq('id', 'sagu')).error);
  assert.equal((await visitante.from('produtos').select('id').eq('id', 'sagu')).data.length, 0);
  assert.match((await pedir(ana.c, [{ id: 'sagu', qtd: 1 }], sp)).error.message, /disponível/);
  await dono.c.from('produtos').update({ ativo: true }).eq('id', 'sagu');
  assert.ifError((await dono.c.storage.from('produtos').upload(`teste-${Date.now()}.png`, new Blob(['x'], { type: 'image/png' }))).error);
});
await teste('limita pedidos em aberto', async () => {
  let ultimo;
  for (let i = 0; i < 6; i++) ultimo = await pedir(ana.c, [{ id: 'gouda', qtd: 1 }], sp);
  assert.match(ultimo.error.message, /Muitas tentativas/);
});
await teste('cliente cancela só o próprio pedido e antes do preparo', async () => {
  assert.ok((await bruno.c.rpc('cancelar_pedido', { p_pedido: pedido })).error);
  assert.ifError((await ana.c.rpc('cancelar_pedido', { p_pedido: pedido })).error);
  assert.equal((await ana.c.from('pedidos').select('status').eq('id', pedido).single()).data.status, 'cancelado');
  const outro = (await pedir(dono.c, [{ id: 'miolo', qtd: 1 }], await endereco(dono.c, '04077-000'))).data;
  await dono.c.from('pedidos').update({ status: 'preparando' }).eq('id', outro);
  assert.ok((await dono.c.rpc('cancelar_pedido', { p_pedido: outro })).error);
});
await teste('pagar na entrega não existe mais e só o servidor registra pagamento', async () => {
  assert.match((await pedir(bruno.c, [{ id: 'miolo', qtd: 1 }], sp, 'na_entrega')).error.message, /inválida/);
  assert.ok((await ana.c.rpc('registrar_pagamento', { p_pedido: pedido, p_mp_id: '1', p_status: 'approved', p_valor: 1 })).error);
});
console.log(n, 'verificações passaram');
