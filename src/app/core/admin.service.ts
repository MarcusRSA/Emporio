import { Injectable } from '@angular/core';
import { LinhaProduto, carregarLoja, db, paraLinha, paraProduto } from './backend';
import { Produto } from './models';

export const STATUS = ['aguardando_pagamento', 'novo', 'pago', 'preparando', 'enviado', 'entregue', 'cancelado'] as const;

export interface PedidoAdmin {
  id: string; numero: number; criado_em: string; status: string; pagamento: string; total: number; frete: number;
  cliente_nome: string; cliente_telefone: string; cliente_email: string; endereco: string;
  pedido_itens: { produto_id: string; nome: string; qtd: number; unidade: string; preco: number }[];
}

export interface ProdutoAdmin { produto: Produto; ativo: boolean; }

export interface LojaLinha {
  nome: string; descricao: string; telefone: string; email: string; cidade: string; chave_pix: string; mp_public_key: string;
  frete: number; frete_gratis_acima: number; cep_inicial: string; cep_final: string;
}

function ok<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

/** Back office. Every call is also checked by row level security in the database. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  async pedidos(): Promise<PedidoAdmin[]> {
    return ok(await db!.from('pedidos').select('*, pedido_itens(*)').order('criado_em', { ascending: false }).limit(200)) as PedidoAdmin[];
  }

  async mudarStatus(p: PedidoAdmin, status: string): Promise<void> {
    // Cancelling a card order also refunds it, which only the server function can do.
    if (status === 'cancelado' && p.pagamento === 'cartao') {
      const { error } = await db!.functions.invoke('pagamento', { body: { cancelar: p.id } });
      if (error) throw new Error((await error.context?.json?.().catch(() => null))?.erro ?? 'Não foi possível cancelar e estornar.');
      return;
    }
    ok(await db!.from('pedidos').update({ status }).eq('id', p.id).select('id').single());
  }

  async produtos(): Promise<ProdutoAdmin[]> {
    const linhas = ok(await db!.from('produtos').select('*').order('nome')) as LinhaProduto[];
    return linhas.map((l) => ({ produto: paraProduto(l), ativo: l.ativo }));
  }

  async salvarProduto(p: Produto, ativo: boolean, novo: boolean): Promise<void> {
    const linha = paraLinha(p, ativo);
    const r = novo
      ? await db!.from('produtos').insert(linha).select('id').single()
      : await db!.from('produtos').update(linha).eq('id', p.id).select('id').single();
    if (r.error?.code === '23505') throw new Error('Já existe um produto com esse nome.');
    if (r.error?.code === '23514') throw new Error('Confira os valores: o preço "de" precisa ser maior que o preço atual.');
    ok(r);
    await carregarLoja();
  }

  async enviarFoto(arquivo: File, id: string): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type) || arquivo.size > 3 * 1024 * 1024) {
      throw new Error('Envie uma imagem JPG, PNG ou WEBP de até 3 MB.');
    }
    const caminho = `${id}-${Date.now()}.${arquivo.type.split('/')[1]}`;
    ok(await db!.storage.from('produtos').upload(caminho, arquivo));
    return db!.storage.from('produtos').getPublicUrl(caminho).data.publicUrl;
  }

  async loja(): Promise<LojaLinha> {
    const { id, ...linha } = ok(await db!.from('loja').select('*').eq('id', 1).single()) as LojaLinha & { id: number };
    return linha;
  }

  async salvarLoja(linha: LojaLinha): Promise<void> {
    const r = await db!.from('loja').update(linha).eq('id', 1).select('id').single();
    if (r.error) throw new Error('Confira os campos: CEPs têm 8 dígitos e valores não podem ser negativos.');
    await carregarLoja();
  }
}
