import { Injectable, inject, signal } from '@angular/core';
import { db } from './backend';
import { CestaService } from './cesta.service';
import { ContaService } from './conta.service';
import { Pedido } from './models';
import { calcularFrete, cepNaArea, novoId } from './util';

export type Metodo = 'pix' | 'cartao';

const RECUSA: Record<string, string> = {
  cc_rejected_insufficient_amount: 'Cartão sem limite suficiente.',
  cc_rejected_bad_filled_security_code: 'Código de segurança incorreto.',
  cc_rejected_bad_filled_date: 'Validade incorreta.',
  cc_rejected_call_for_authorize: 'O banco pediu autorização. Fale com ele e tente de novo.',
};

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private cesta = inject(CestaService);
  private conta = inject(ContaService);

  readonly metodo = signal<Metodo | null>(null);
  readonly cartaoId = signal<string | null>(null);
  readonly enderecoId = signal<string | null>(null);

  endereco() {
    return this.conta.enderecos().find((e) => e.id === this.enderecoId());
  }

  cartao() {
    return this.conta.cartoes().find((c) => c.id === this.cartaoId());
  }

  /** Returns why the order cannot be placed, or null when it can. */
  impedimento(): string | null {
    if (!this.cesta.quantidade()) return 'Seu carrinho está vazio.';
    if (!this.metodo()) return 'Escolha a forma de pagamento.';
    if (!db && this.metodo() === 'cartao' && !this.cartao()) return 'Escolha um cartão.';
    const e = this.endereco();
    if (!e) return 'Escolha o endereço de entrega.';
    if (this.cesta.temQueijo() && !cepNaArea(e.cep)) return 'Queijos não são entregues nesse CEP.';
    return null;
  }

  /** Places the order. With a database, prices and shipping are computed there. Throws on server refusal. */
  async confirmar(agora = new Date()): Promise<Pedido | null> {
    if (this.impedimento()) return null;
    const e = this.endereco()!;
    if (db) {
      // Card orders are placed by pagarCartao(), together with the charge.
      if (this.metodo() !== 'pix') return null;
      const id = await this.criarNoBanco('pix');
      return this.concluir(id);
    }
    const entrega = new Date(agora);
    entrega.setDate(entrega.getDate() + 1);
    entrega.setHours(12, 0, 0, 0);
    const pedido: Pedido = {
      id: novoId(),
      criadoEm: agora.toISOString(),
      entregaPrevista: entrega.toISOString(),
      itens: this.cesta.linhas().map((l) => ({ id: l.id, nome: l.produto.nome, qtd: l.qtd, unidade: l.produto.unidade, preco: l.produto.preco })),
      total: this.cesta.subtotal() + calcularFrete(this.cesta.subtotal()),
      pagamento: this.metodo() === 'pix' ? 'PIX' : `Cartão final ${this.cartao()!.final}`,
      endereco: `${e.rua}, ${e.numero} - ${e.cidade}/${e.estado}`,
    };
    this.conta.addPedido(pedido);
    this.limpar();
    return pedido;
  }

  /** Places a card order and charges it. Throws with a message for the customer when not accepted. */
  async pagarCartao(cartao: unknown): Promise<void> {
    const motivo = this.impedimento();
    if (motivo) throw new Error(motivo);
    const id = await this.criarNoBanco('cartao');
    const { data, error } = await db!.functions.invoke('pagamento', { body: { pedido: id, cartao } });
    if (error) {
      const corpo = await error.context?.json?.().catch(() => null);
      await this.conta.carregarRemoto(this.conta.email()!);
      throw new Error(corpo?.erro ?? 'Não conseguimos confirmar o pagamento. Veja em "Meus pedidos" antes de tentar de novo.');
    }
    if (data.status === 'rejected' || data.status === 'cancelled') {
      await this.conta.carregarRemoto(this.conta.email()!);
      throw new Error(`Pagamento recusado. ${RECUSA[data.detalhe] ?? 'Confira os dados ou use outro cartão.'}`);
    }
    await this.concluir(id);
  }

  private async criarNoBanco(pagamento: Metodo): Promise<string> {
    const { data, error } = await db!.rpc('criar_pedido', {
      p_itens: this.cesta.linhas().map((l) => ({ id: l.id, qtd: l.qtd })),
      p_endereco: this.enderecoId(),
      p_pagamento: pagamento,
    });
    // P0001 = the messages raised on purpose by criar_pedido.
    if (error) throw new Error(error.code === 'P0001' ? error.message : 'Não foi possível enviar o pedido. Tente novamente.');
    return data as string;
  }

  private async concluir(id: string): Promise<Pedido | null> {
    this.limpar();
    await this.conta.carregarRemoto(this.conta.email()!);
    return this.conta.pedidos().find((p) => p.id === id) ?? null;
  }

  private limpar(): void {
    this.cesta.limpar();
    this.metodo.set(null);
  }
}
