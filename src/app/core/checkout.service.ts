import { Injectable, inject, signal } from '@angular/core';
import { CestaService } from './cesta.service';
import { ContaService } from './conta.service';
import { Pedido } from './models';
import { calcularFrete, cepGrandeSP, novoId } from './util';

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private cesta = inject(CestaService);
  private conta = inject(ContaService);

  readonly metodo = signal<'pix' | 'cartao' | null>(null);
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
    if (this.cesta.temQueijo() && !cepGrandeSP(e.cep)) return 'Queijos são entregues apenas na Grande São Paulo.';
    return null;
  }

  confirmar(agora = new Date()): Pedido | null {
    if (this.impedimento()) return null;
    const e = this.endereco()!;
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
    this.cesta.limpar();
    this.metodo.set(null);
    return pedido;
  }
}
