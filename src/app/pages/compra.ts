import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { CestaService } from '../core/cesta.service';
import { CheckoutService, Metodo } from '../core/checkout.service';
import { ContaService } from '../core/conta.service';
import { db } from '../core/backend';
import { LOJA } from '../core/loja';
import { calcularFrete } from '../core/util';
import { sugestoes } from '../core/editorial';
import { CardComponent, ContadorComponent, FotoPipe, IconeComponent, TopoComponent } from '../shared/ui';
import { CartaoMpComponent } from './cartao-mp';
import { FormCartaoComponent, FormEnderecoComponent } from './formularios';

@Component({
  selector: 'app-carrinho',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TopoComponent, ContadorComponent, IconeComponent, CardComponent, FotoPipe],
  template: `
    <app-topo titulo="Carrinho" [carrinho]="false" />
    <section class="pagina estreita">
      @if (cesta.quantidade()) {
        <div class="frete-barra">
          @if (falta() > 0) { <p>Faltam <b>{{ falta() | currency: 'BRL' }}</b> para o frete grátis</p> }
          @else { <p><b>Frete grátis garantido</b></p> }
          <progress [value]="cesta.subtotal()" [max]="minimo" aria-label="Progresso para frete grátis"></progress>
        </div>
      }
      @for (l of cesta.linhas(); track l.id) {
        <div class="item">
          <img [src]="l.id | foto" alt="" />
          <div><a [routerLink]="['/produto', l.id]">{{ l.produto.nome }}</a><strong>{{ l.produto.preco * l.qtd | currency: 'BRL' }}</strong><app-contador [produto]="l.produto" /></div>
          <button class="icone-btn" (click)="cesta.remover(l.id)" [attr.aria-label]="'Remover ' + l.produto.nome"><app-icone nome="fechar" /></button>
        </div>
      } @empty {
        <p class="vazio">Seu carrinho está vazio.</p>
        <a class="botao" routerLink="/catalogo">Ver catálogo</a>
      }
      @if (cesta.quantidade()) {
        <div class="resumo">
          <div>Subtotal<strong>{{ cesta.subtotal() | currency: 'BRL' }}</strong></div>
          <button class="botao" (click)="prosseguir()">Finalizar compra</button>
        </div>
        <h2>Complete a sua mesa</h2>
        <div class="trilho">@for (p of extras(); track p.id) { <app-card [produto]="p" /> }</div>
      }
    </section>`,
})
export class CarrinhoComponent {
  cesta = inject(CestaService);
  private conta = inject(ContaService);
  private router = inject(Router);
  private aviso = inject(AvisoService);
  minimo = LOJA.freteGratisAcima;

  falta(): number {
    return this.minimo - this.cesta.subtotal();
  }

  extras() {
    const primeiro = this.cesta.linhas()[0]?.produto;
    return primeiro ? sugestoes(primeiro, 8).filter((p) => !this.cesta.qtd(p.id)).slice(0, 4) : [];
  }

  prosseguir(): void {
    if (this.conta.logado()) {
      this.router.navigateByUrl('/pagamento');
    } else {
      this.aviso.mostrar('Entre ou cadastre-se para finalizar a compra.');
      this.router.navigateByUrl('/');
    }
  }
}

@Component({
  selector: 'app-pagamento',
  standalone: true,
  imports: [TopoComponent, IconeComponent],
  template: `
    <app-topo titulo="Forma de pagamento" [carrinho]="false" />
    <section class="pagina estreita">
      <button class="opcao" (click)="escolher('pix')"><img src="assets/img/pix.svg" alt="" />PIX</button>
      @if (real) { @if (cartaoAtivo) { <button class="opcao" (click)="escolher('cartao')"><app-icone nome="cartao" /><span>Cartão<small>Crédito ou débito, pelo Mercado Pago</small></span></button> } }
      @else { <button class="opcao" (click)="escolher('cartao')"><app-icone nome="cartao" />Cartão</button> }
    </section>`,
})
export class PagamentoComponent {
  private checkout = inject(CheckoutService);
  private router = inject(Router);
  real = !!db;
  cartaoAtivo = !!LOJA.mpPublicKey;
  escolher(m: Metodo): void {
    this.checkout.metodo.set(m);
    this.router.navigateByUrl(m === 'cartao' && !this.real ? '/pagamento/cartao' : '/entrega');
  }
}

@Component({
  selector: 'app-pagamento-cartao',
  standalone: true,
  imports: [TopoComponent, FormCartaoComponent],
  template: `
    <app-topo titulo="Cartão" [carrinho]="false" />
    <section class="pagina estreita">
      @if (conta.cartoes().length) {
        <h2>Cartão cadastrado</h2>
        @for (c of conta.cartoes(); track c.id) {
          <button class="opcao" (click)="usar(c.id)">{{ c.apelido }} · final {{ c.final }}</button>
        }
        <h2>Outro cartão</h2>
      }
      <app-form-cartao (salvo)="usar($event)" />
    </section>`,
})
export class PagamentoCartaoComponent {
  conta = inject(ContaService);
  private checkout = inject(CheckoutService);
  private router = inject(Router);
  usar(id: string): void {
    this.checkout.metodo.set('cartao');
    this.checkout.cartaoId.set(id);
    this.router.navigateByUrl('/entrega');
  }
}

@Component({
  selector: 'app-entrega',
  standalone: true,
  imports: [TopoComponent, FormEnderecoComponent],
  template: `
    <app-topo titulo="Endereço" [carrinho]="false" />
    <section class="pagina estreita">
      @if (conta.enderecos().length) {
        <h2>Endereço cadastrado</h2>
        @for (e of conta.enderecos(); track e.id) {
          <button class="opcao" (click)="usar(e.id)">{{ e.apelido }} · {{ e.rua }}, {{ e.numero }} ({{ e.cep }})</button>
        }
        <h2>Outro endereço</h2>
      }
      <app-form-endereco (salvo)="usar($event)" />
    </section>`,
})
export class EnderecoEntregaComponent {
  conta = inject(ContaService);
  private checkout = inject(CheckoutService);
  private router = inject(Router);
  usar(id: string): void {
    this.checkout.enderecoId.set(id);
    this.router.navigateByUrl('/confirmacao');
  }
}

@Component({
  selector: 'app-confirmacao',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TopoComponent, FotoPipe, CartaoMpComponent],
  template: `
    <app-topo titulo="Confirmar compra" [carrinho]="false" />
    <section class="pagina estreita">
      <div class="miniaturas">
        @for (l of cesta.linhas(); track l.id; let ultimo = $last) {
          <figure><img [src]="l.id | foto" alt="" /><figcaption>{{ l.qtd }}{{ l.produto.unidade === 'kg' ? ' kg' : 'x' }} {{ l.produto.nome }}</figcaption></figure>
          @if (!ultimo) { <b>+</b> }
        }
      </div>
      @if (checkout.endereco(); as e) { <p>Entrega: {{ e.rua }}, {{ e.numero }} - {{ e.bairro }}, {{ e.cidade }}/{{ e.estado }}</p> }
      @if (checkout.metodo() === 'pix') { <p>Pagamento: PIX{{ real ? ' (a chave aparece depois de confirmar)' : ' (demonstração, nenhuma cobrança é feita)' }}</p> }
      @if (real && checkout.metodo() === 'cartao') { <p>Pagamento: cartão, processado pelo Mercado Pago</p> }
      @if (erro()) { <p class="erro" role="alert">{{ erro() }}</p> }
      @if (checkout.cartao(); as c) { @if (!real && checkout.metodo() === 'cartao') { <p>Pagamento: cartão final {{ c.final }} (demonstração)</p> } }
      @if (checkout.impedimento(); as motivo) {
        <p class="erro" role="alert">{{ motivo }}</p>
        <a class="botao" routerLink="/carrinho">Voltar ao carrinho</a>
      } @else {
        <div class="resumo">
          <div>Total ({{ frete() ? 'com frete de ' + (frete() | currency: 'BRL') : 'frete grátis' }})<strong>{{ cesta.subtotal() + frete() | currency: 'BRL' }}</strong></div>
          @if (!(real && checkout.metodo() === 'cartao')) {
            <button class="botao" (click)="confirmar()" [disabled]="enviando()">{{ enviando() ? 'Enviando…' : 'Confirmar compra' }}</button>
          }
        </div>
        @if (real && checkout.metodo() === 'cartao') { <app-cartao-mp [valor]="cesta.subtotal() + frete()" [pagar]="pagarCartao" /> }
      }
    </section>`,
})
export class ConfirmacaoComponent {
  cesta = inject(CestaService);
  checkout = inject(CheckoutService);
  private router = inject(Router);
  frete(): number {
    return calcularFrete(this.cesta.subtotal());
  }
  real = !!db;
  enviando = signal(false);
  erro = signal('');

  /** Passed to Mercado Pago's form; rejecting lets the customer try again. */
  pagarCartao = async (dados: unknown): Promise<void> => {
    this.erro.set('');
    try {
      await this.checkout.pagarCartao(dados);
    } catch (e) {
      this.erro.set((e as Error).message);
      throw e;
    }
    await this.router.navigateByUrl('/pedido-feito', { replaceUrl: true });
  };

  async confirmar(): Promise<void> {
    this.erro.set('');
    this.enviando.set(true);
    try {
      if (await this.checkout.confirmar()) await this.router.navigateByUrl('/pedido-feito', { replaceUrl: true });
    } catch (e) {
      this.erro.set((e as Error).message);
    } finally {
      this.enviando.set(false);
    }
  }
}

@Component({
  selector: 'app-pedido-feito',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <section class="pagina estreita boas-vindas">
      <img class="logo" src="assets/img/logo-completo.png" alt="" />
      @if (conta.pedidos()[0]; as p) {
        <h1>{{ p.status === 'aguardando_pagamento' ? 'Pagamento em análise' : p.status === 'pago' ? 'Pagamento aprovado!' : 'Pedido confirmado!' }}</h1>
        <p>{{ p.total | currency: 'BRL' }} · chega {{ p.entregaPrevista | date: "dd/MM 'às' HH:mm" }}</p>
        @if (p.pagamento === 'PIX' && chavePix) {
          <p>Pague com a chave Pix abaixo e envie o comprovante para a loja.</p>
          <p class="pix"><b>{{ chavePix }}</b></p>
          <button class="botao contorno escuro" (click)="copiar()">Copiar chave Pix</button>
        }
        <a class="botao" routerLink="/perfil/pedidos">Acompanhar pedido</a>
      }
      <a class="botao link" routerLink="/inicio">Voltar ao início</a>
    </section>`,
})
export class PedidoFeitoComponent {
  conta = inject(ContaService);
  private aviso = inject(AvisoService);
  chavePix = LOJA.chavePix;

  copiar(): void {
    navigator.clipboard?.writeText(this.chavePix).then(() => this.aviso.mostrar('Chave Pix copiada.'));
  }
}
