import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { db } from '../core/backend';
import { ContaService } from '../core/conta.service';
import { Pedido } from '../core/models';
import { FotoPipe, IconeComponent, TopoComponent } from '../shared/ui';
import { FormCartaoComponent, FormEnderecoComponent } from './formularios';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [RouterLink, IconeComponent],
  template: `
    <section class="pagina estreita">
      @if (conta.logado()) {
        <div class="usuario"><app-icone nome="perfil" /><b>{{ conta.email() }}</b></div>
        <div class="abas largas">
          <button [class.ativo]="aba === 'conta'" (click)="aba = 'conta'">Minha conta</button>
          <button [class.ativo]="aba === 'clube'" (click)="aba = 'clube'">Assinatura</button>
        </div>
        @if (aba === 'conta') {
          <a class="opcao" routerLink="/perfil/pedidos"><app-icone nome="caminhao" /><span>Meus pedidos<small>Veja aqui mais detalhes de seus pedidos</small></span></a>
          @if (conta.ehAdmin()) { <a class="opcao" routerLink="/admin"><app-icone nome="loja" /><span>Painel da loja<small>Pedidos, produtos e configurações</small></span></a> }
          @if (!real) { <a class="opcao" routerLink="/perfil/cartoes"><app-icone nome="cartao" /><span>Meus cartões<small>Encontre aqui seus cartões</small></span></a> }
          <a class="opcao" routerLink="/perfil/enderecos"><app-icone nome="local" /><span>Meus endereços<small>Seus locais para receber pedidos</small></span></a>
          <label class="opcao"><app-icone nome="sino" /><span>Notificação<small>Acompanhe as melhores promoções</small></span>
            <input type="checkbox" role="switch" [checked]="conta.notificacoes()" (change)="conta.setNotificacoes(!conta.notificacoes())" />
          </label>
          <button class="botao link" (click)="sair()">Sair</button>
        } @else {
          <div class="clube">
            <h2>Club<br /><span>Paulistano</span></h2>
            <h3>{{ conta.assinante() ? 'Sua assinatura está ativa' : 'Você não possui assinaturas ativas' }}</h3>
            <p>Receba todo mês vinhos e queijos renomados no conforto de sua casa e conheça rótulos escolhidos a dedo por nossos sommeliers.</p>
            <button class="botao" (click)="conta.setAssinante(!conta.assinante())">{{ conta.assinante() ? 'Cancelar assinatura' : 'Assinar' }}</button>
          </div>
        }
      } @else {
        <div class="clube">
          <h2>Perfil</h2>
          <p>Entre para ver seus pedidos, cartões, endereços e o Club Paulistano.</p>
          <a class="botao" routerLink="/entrar">Fazer login</a>
          <a class="botao" routerLink="/cadastro">Cadastrar-se</a>
        </div>
      }
    </section>`,
})
export class PerfilComponent {
  conta = inject(ContaService);
  private router = inject(Router);
  real = !!db;
  aba: 'conta' | 'clube' = 'conta';
  async sair(): Promise<void> {
    await this.conta.sair();
    this.router.navigateByUrl('/');
  }
}

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [TopoComponent, IconeComponent, DatePipe, CurrencyPipe, FotoPipe],
  template: `
    <app-topo titulo="Seus pedidos" [carrinho]="false" />
    <section class="pagina estreita">
      @for (p of conta.pedidos(); track p.id) {
        <div class="item">
          <img [src]="p.itens[0].id | foto" alt="" />
          <div>
            @for (i of p.itens; track i.id) { <b>{{ i.qtd }}{{ i.unidade === 'kg' ? ' kg' : 'x' }} {{ i.nome }}</b> }
            <span>{{ p.total | currency: 'BRL' }} · {{ p.pagamento }}</span>
            @if (p.status === 'cancelado') { <span class="erro">{{ p.numero ? 'Pedido #' + p.numero + ': ' : '' }}cancelado</span> }
            @else if (p.status) { <span class="ok">Pedido #{{ p.numero }}: {{ p.status.replace('_', ' ') }}</span> }
            @else if (entregue(p)) { <span class="ok">Entregue</span> }
            @else { <span><app-icone nome="caminhao" /> Programado para chegar {{ p.entregaPrevista | date: "dd/MM 'às' HH:mm" }}</span> }
            @if (conta.podeCancelar(p)) {
              @if (confirmando() === p.id) {
                <span>Cancelar esta compra?</span>
                <span class="acoes-pedido">
                  <button class="botao curto" (click)="cancelar(p)" [disabled]="cancelando()">{{ cancelando() ? 'Cancelando…' : 'Sim, cancelar' }}</button>
                  <button class="botao contorno escuro curto" (click)="confirmando.set('')">Voltar</button>
                </span>
              } @else {
                <button class="link-cancelar" (click)="confirmando.set(p.id)">Cancelar compra</button>
              }
            }
          </div>
        </div>
      } @empty { <p class="vazio">Você ainda não fez pedidos.</p> }
    </section>`,
})
export class PedidosComponent {
  conta = inject(ContaService);
  private aviso = inject(AvisoService);
  confirmando = signal('');
  cancelando = signal(false);

  async cancelar(p: Pedido): Promise<void> {
    this.cancelando.set(true);
    const falha = await this.conta.cancelarPedido(p);
    this.cancelando.set(false);
    this.confirmando.set('');
    const devolucao = p.status === 'pago' ? (p.pagamento === 'Cartão' ? ' O valor será estornado no cartão.' : ' A loja vai devolver o valor.') : '';
    this.aviso.mostrar(falha ?? 'Compra cancelada.' + devolucao);
  }

  entregue(p: Pedido): boolean {
    return new Date(p.entregaPrevista) < new Date();
  }
}

@Component({
  selector: 'app-cartoes',
  standalone: true,
  imports: [TopoComponent, IconeComponent, RouterLink],
  template: `
    <app-topo titulo="Seus cartões" [carrinho]="false" />
    <section class="pagina estreita">
      @for (c of conta.cartoes(); track c.id) {
        <div class="opcao"><app-icone nome="cartao" /><span>{{ c.apelido }}<small>final {{ c.final }} · {{ c.validade }}</small></span>
          <button class="remover" (click)="conta.removerCartao(c.id)"><app-icone nome="lixo" />Remover cartão</button></div>
      } @empty { <p class="vazio">Nenhum cartão cadastrado.</p> }
      <a class="botao verde" routerLink="novo">Cadastrar cartão</a>
    </section>`,
})
export class CartoesComponent {
  conta = inject(ContaService);
}

@Component({
  selector: 'app-enderecos',
  standalone: true,
  imports: [TopoComponent, IconeComponent, RouterLink],
  template: `
    <app-topo titulo="Seus endereços" [carrinho]="false" />
    <section class="pagina estreita">
      @for (e of conta.enderecos(); track e.id) {
        <div class="opcao"><app-icone nome="casa" /><span>{{ e.apelido }}<small>{{ e.rua }}, {{ e.numero }} - {{ e.bairro }}</small></span>
          <button class="remover" (click)="conta.removerEndereco(e.id)"><app-icone nome="lixo" />Remover endereço</button></div>
      } @empty { <p class="vazio">Nenhum endereço cadastrado.</p> }
      <a class="botao verde" routerLink="novo">Cadastrar endereço</a>
    </section>`,
})
export class EnderecosComponent {
  conta = inject(ContaService);
}

@Component({
  selector: 'app-novo-cartao',
  standalone: true,
  imports: [TopoComponent, FormCartaoComponent],
  template: `<app-topo titulo="Adicionar cartão" [carrinho]="false" /><section class="pagina estreita"><app-form-cartao (salvo)="voltar()" /></section>`,
})
export class NovoCartaoComponent {
  private router = inject(Router);
  private aviso = inject(AvisoService);
  voltar(): void {
    this.aviso.mostrar('Cartão salvo.');
    this.router.navigateByUrl('/perfil/cartoes');
  }
}

@Component({
  selector: 'app-novo-endereco',
  standalone: true,
  imports: [TopoComponent, FormEnderecoComponent],
  template: `<app-topo titulo="Adicionar endereço" [carrinho]="false" /><section class="pagina estreita"><app-form-endereco (salvo)="voltar()" /></section>`,
})
export class NovoEnderecoComponent {
  private router = inject(Router);
  private aviso = inject(AvisoService);
  voltar(): void {
    this.aviso.mostrar('Endereço salvo.');
    this.router.navigateByUrl('/perfil/enderecos');
  }
}
