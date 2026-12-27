import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { CestaService } from '../core/cesta.service';
import { CheckoutService } from '../core/checkout.service';
import { ContaService } from '../core/conta.service';
import { FRETE } from '../core/util';
import { ContadorComponent, IconeComponent, TopoComponent } from '../shared/ui';
import { FormCartaoComponent, FormEnderecoComponent } from './formularios';

@Component({
  selector: 'app-carrinho',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TopoComponent, ContadorComponent, IconeComponent],
  template: `
    <app-topo titulo="Carrinho" [carrinho]="false" />
    <section class="pagina estreita">
      @for (l of cesta.linhas(); track l.id) {
        <div class="item">
          <img [src]="'assets/img/p/' + l.id + '.svg'" alt="" />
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
          <button class="botao" (click)="prosseguir()">Prosseguir</button>
        </div>
      }
    </section>`,
})
export class CarrinhoComponent {
  cesta = inject(CestaService);
  private conta = inject(ContaService);
  private router = inject(Router);
  private aviso = inject(AvisoService);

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
      <button class="opcao" (click)="escolher('cartao')"><app-icone nome="cartao" />Cartão</button>
    </section>`,
})
export class PagamentoComponent {
  private checkout = inject(CheckoutService);
  private router = inject(Router);
  escolher(m: 'pix' | 'cartao'): void {
    this.checkout.metodo.set(m);
    this.router.navigateByUrl(m === 'pix' ? '/entrega' : '/pagamento/cartao');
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
  imports: [CurrencyPipe, RouterLink, TopoComponent],
  template: `
    <app-topo titulo="Confirmar compra" [carrinho]="false" />
    <section class="pagina estreita">
      <div class="miniaturas">
        @for (l of cesta.linhas(); track l.id; let ultimo = $last) {
          <figure><img [src]="'assets/img/p/' + l.id + '.svg'" alt="" /><figcaption>{{ l.qtd }}{{ l.produto.unidade === 'kg' ? ' kg' : 'x' }} {{ l.produto.nome }}</figcaption></figure>
          @if (!ultimo) { <b>+</b> }
        }
      </div>
      @if (checkout.endereco(); as e) { <p>Entrega: {{ e.rua }}, {{ e.numero }} - {{ e.bairro }}, {{ e.cidade }}/{{ e.estado }}</p> }
      @if (checkout.metodo() === 'pix') { <p>Pagamento: PIX (demonstração, nenhuma cobrança é feita)</p> }
      @if (checkout.cartao(); as c) { @if (checkout.metodo() === 'cartao') { <p>Pagamento: cartão final {{ c.final }} (demonstração)</p> } }
      @if (checkout.impedimento(); as motivo) {
        <p class="erro" role="alert">{{ motivo }}</p>
        <a class="botao" routerLink="/carrinho">Voltar ao carrinho</a>
      } @else {
        <div class="resumo">
          <div>Total (frete {{ frete | currency: 'BRL' }} incluído)<strong>{{ cesta.subtotal() + frete | currency: 'BRL' }}</strong></div>
          <button class="botao" (click)="confirmar()">Confirmar compra</button>
        </div>
      }
    </section>`,
})
export class ConfirmacaoComponent {
  cesta = inject(CestaService);
  checkout = inject(CheckoutService);
  private router = inject(Router);
  frete = FRETE;
  confirmar(): void {
    if (this.checkout.confirmar()) this.router.navigateByUrl('/pedido-feito', { replaceUrl: true });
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
        <h1>Pedido confirmado!</h1>
        <p>{{ p.total | currency: 'BRL' }} · chega {{ p.entregaPrevista | date: "dd/MM 'às' HH:mm" }}</p>
        <a class="botao" routerLink="/perfil/pedidos">Acompanhar pedido</a>
      }
      <a class="botao link" routerLink="/inicio">Voltar ao início</a>
    </section>`,
})
export class PedidoFeitoComponent {
  conta = inject(ContaService);
}
