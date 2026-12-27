import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { db } from './core/backend';
import { LOJA } from './core/loja';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AvisoService } from './core/aviso.service';
import { CestaService } from './core/cesta.service';
import { gravar, ler } from './core/util';
import { IconeComponent } from './shared/ui';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, IconeComponent, CurrencyPipe],
  template: `
    @if (!semMenu()) { <p class="anuncio">Frete grátis acima de {{ loja.freteGratisAcima | currency: 'BRL' : 'symbol' : '1.0-0' }} · Entrega no dia seguinte</p> }
    <nav class="menu" [class.oculto]="semMenu()" aria-label="Principal">
      <a class="marca" routerLink="/inicio"><img src="assets/img/logo.png" alt="" /> {{ loja.nome }}</a>
      <a routerLink="/inicio" routerLinkActive="ativo"><app-icone nome="casa" /><span>Destaque</span></a>
      <a routerLink="/catalogo" routerLinkActive="ativo"><app-icone nome="catalogo" /><span>Catálogo</span></a>
      <a routerLink="/perfil" routerLinkActive="ativo"><app-icone nome="perfil" /><span>Perfil</span></a>
      <a routerLink="/paulistano" routerLinkActive="ativo"><app-icone nome="loja" /><span>Paulistano</span></a>
      <form class="busca-topo" (ngSubmit)="pesquisar()" role="search">
        <input name="q" [(ngModel)]="termo" placeholder="O que você procura?" aria-label="Buscar produtos" />
      </form>
      <a class="cesta-topo" routerLink="/carrinho"><app-icone nome="carrinho" /> {{ cesta.quantidade() }}</a>
    </nav>

    <main><router-outlet /></main>

    @if (!semMenu()) {
      <footer class="rodape">
        <div>
          <p class="marca-rodape">{{ loja.nome }}</p>
          <p>{{ loja.descricao }}, em {{ loja.cidade }}.</p>
        </div>
        <div><h3>Loja</h3><a routerLink="/catalogo">Catálogo</a><a routerLink="/colecao/kits">Kits</a><a routerLink="/colecao/premium">Premium</a><a routerLink="/colecao/promocoes">Ofertas</a></div>
        <div><h3>Atendimento</h3><a routerLink="/paulistano">Sobre e termos</a><a [href]="'tel:' + loja.telefone">{{ loja.telefone }}</a><a routerLink="/perfil">Minha conta</a></div>
        <p class="legal">Venda proibida para menores de 18 anos. Beba com moderação.{{ demo ? ' Projeto de demonstração: nenhuma cobrança é realizada.' : '' }}</p>
      </footer>
    }

    @if (aviso.texto()) { <div class="aviso" role="status">{{ aviso.texto() }}</div> }

    @if (!maior()) {
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="idade">
        <div>
          <img src="assets/img/logo-completo.png" alt="Empório Paulistano" />
          @if (menor()) {
            <h2 id="idade">Acesso não permitido</h2>
            <p>A venda de bebidas alcoólicas é proibida para menores de 18 anos.</p>
          } @else {
            <h2 id="idade">Você tem 18 anos ou mais?</h2>
            <p>Vendemos bebidas alcoólicas. Beba com moderação.</p>
            <button class="botao" (click)="confirmarIdade()">Sim, tenho</button>
            <button class="botao link" (click)="menor.set(true)">Não</button>
          }
        </div>
      </div>
    }`,
})
export class AppComponent {
  loja = LOJA;
  demo = !db;
  aviso = inject(AvisoService);
  cesta = inject(CestaService);
  private router = inject(Router);
  maior = signal(ler('maior', false));
  menor = signal(false);
  termo = '';
  semMenu = signal(true);

  constructor() {
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) this.semMenu.set(/^\/($|entrar|cadastro)/.test(e.urlAfterRedirects));
    });
  }

  confirmarIdade(): void {
    gravar('maior', true);
    this.maior.set(true);
  }

  pesquisar(): void {
    this.router.navigate(['/busca'], { queryParams: { q: this.termo } });
    this.termo = '';
  }
}
