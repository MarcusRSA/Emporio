import { Injectable, inject, signal } from '@angular/core';
import { db } from './backend';
import { CestaService } from './cesta.service';
import { ContaService } from './conta.service';
import { Pedido } from './models';
import { calcularFrete, cepNaArea, novoId } from './util';

export type Metodo = 'pix' | 'cartao' | 'entrega';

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
    if (this.metodo() === 'cartao' && !this.cartao()) return 'Escolha um cartão.';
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
      const { data: id, error } = await db.rpc('criar_pedido', {
        p_itens: this.cesta.linhas().map((l) => ({ id: l.id, qtd: l.qtd })),
        p_endereco: e.id,
        p_pagamento: this.metodo() === 'pix' ? 'pix' : 'na_entrega',
      });
      // P0001 = the messages raised on purpose by criar_pedido.
      if (error) throw new Error(error.code === 'P0001' ? error.message : 'Não foi possível enviar o pedido. Tente novamente.');
      this.limpar();
      await this.conta.carregarRemoto(this.conta.email()!);
      return this.conta.pedidos().find((p) => p.id === id) ?? null;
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
      pagamento: this.metodo() === 'pix' ? 'PIX' : this.metodo() === 'entrega' ? 'Na entrega' : `Cartão final ${this.cartao()!.final}`,
      endereco: `${e.rua}, ${e.numero} - ${e.cidade}/${e.estado}`,
    };
    this.conta.addPedido(pedido);
    this.limpar();
    return pedido;
  }

  private limpar(): void {
    this.cesta.limpar();
    this.metodo.set(null);
  }
}
