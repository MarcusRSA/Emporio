import type { SupabaseClient } from '@supabase/supabase-js';
import { PRODUTOS } from './catalogo';
import { LOJA, Loja } from './loja';
import { Produto } from './models';

/** Supabase client, or null in demo mode (no credentials in config.json). */
export let db: SupabaseClient | null = null;

export async function conectar(): Promise<void> {
  const cfg: { supabaseUrl?: string; supabaseKey?: string } = await fetch('config.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return;
  const { createClient } = await import('@supabase/supabase-js');
  db = createClient(cfg.supabaseUrl, cfg.supabaseKey);
}

export interface LinhaProduto {
  id: string; nome: string; categoria: Produto['categoria']; grupo: string; preco: number; preco_antigo: number | null;
  unidade: Produto['unidade']; pais: string | null; premium: boolean; mais_pedido: boolean; zero_lactose: boolean; foto: string | null; ativo: boolean;
}

export const paraProduto = (l: LinhaProduto): Produto => ({
  id: l.id, nome: l.nome, categoria: l.categoria, grupo: l.grupo, preco: Number(l.preco),
  precoAntigo: l.preco_antigo == null ? undefined : Number(l.preco_antigo), unidade: l.unidade, pais: l.pais ?? undefined,
  premium: l.premium, maisPedido: l.mais_pedido, zeroLactose: l.zero_lactose, foto: l.foto ?? undefined,
});

export const paraLinha = (p: Produto, ativo: boolean): LinhaProduto => ({
  id: p.id, nome: p.nome, categoria: p.categoria, grupo: p.grupo, preco: p.preco, preco_antigo: p.precoAntigo ?? null,
  unidade: p.unidade, pais: p.pais || null, premium: !!p.premium, mais_pedido: !!p.maisPedido, zero_lactose: !!p.zeroLactose,
  foto: p.foto ?? null, ativo,
});

/** Replaces the bundled demo data with the store's own settings and active products. */
export async function carregarLoja(): Promise<boolean> {
  if (!db) return true;
  const [loja, produtos] = await Promise.all([
    db.from('loja').select('*').eq('id', 1).maybeSingle(),
    db.from('produtos').select('*').eq('ativo', true).order('criado_em').order('id'),
  ]);
  PRODUTOS.length = 0;
  if (loja.error || produtos.error) return false;
  const l = loja.data;
  if (l) {
    Object.assign(LOJA, {
      nome: l.nome, descricao: l.descricao, telefone: l.telefone, email: l.email, cidade: l.cidade, chavePix: l.chave_pix, mpPublicKey: l.mp_public_key ?? '',
      frete: Number(l.frete), freteGratisAcima: Number(l.frete_gratis_acima), cepInicial: l.cep_inicial, cepFinal: l.cep_final,
    } satisfies Loja);
  }
  PRODUTOS.push(...(produtos.data as LinhaProduto[]).map(paraProduto));
  return true;
}
