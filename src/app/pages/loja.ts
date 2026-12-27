import { Component, Input, OnChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { CATEGORIAS, PAISES, PRODUTOS, buscar, porId } from '../core/catalogo';
import { CestaService } from '../core/cesta.service';
import { Produto } from '../core/models';
import { CardComponent, IconeComponent, PrecoComponent, TopoComponent } from '../shared/ui';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, CardComponent, IconeComponent],
  template: `
    <section class="banner">
      <img src="assets/img/banner.svg" alt="" />
      <div><h1>Empório Paulistano</h1><p>Queijos e vinhos</p></div>
    </section>
    <section class="pagina">
      <div class="atalhos">
        <a routerLink="/colecao/promocoes"><i><app-icone nome="etiqueta" /></i>Promoções</a>
        <a routerLink="/colecao/kits"><i><app-icone nome="maleta" /></i>Kits</a>
        <a routerLink="/colecao/premium"><i class="ouro">★★★★★</i>Premium</a>
      </div>

      <div class="titulo"><h2>Mais pedidos</h2><a routerLink="/colecao/mais-pedidos">Veja todos</a></div>
      <div class="trilho">@for (p of maisPedidos; track p.id) { <app-card [produto]="p" /> }</div>

      <div class="titulo"><h2>Kits</h2><a routerLink="/colecao/kits">{{ kits.length }} itens</a></div>
      <div class="trilho">@for (p of kits; track p.id) { <app-card [produto]="p" /> }</div>

      <div class="titulo"><h2>Escolha por região</h2></div>
      <div class="trilho">
        @for (r of regioes; track r.id) {
          <a class="card regiao" [routerLink]="['/colecao', r.id]">
            <img [src]="'assets/img/paises/' + r.id + '.svg'" alt="" loading="lazy" />
            <span class="nome">{{ r.nome }}</span>
            <span>{{ r.total }} {{ r.total === 1 ? 'opção' : 'opções' }}</span>
          </a>
        }
      </div>
    </section>`,
})
export class InicioComponent {
  maisPedidos = PRODUTOS.filter((p) => p.maisPedido);
  kits = PRODUTOS.filter((p) => p.categoria === 'kits');
  regioes = PAISES.map((r) => ({ ...r, total: PRODUTOS.filter((p) => p.pais === r.id).length }));
}

@Component({
  selector: 'app-colecao',
  standalone: true,
  imports: [TopoComponent, CardComponent],
  template: `
    <app-topo [titulo]="titulo" />
    <section class="pagina">
      <div class="grade">@for (p of lista; track p.id) { <app-card [produto]="p" /> } @empty { <p class="vazio">Nada por aqui ainda.</p> }</div>
    </section>`,
})
export class ColecaoComponent implements OnChanges {
  @Input() tipo = '';
  titulo = '';
  lista: Produto[] = [];

  ngOnChanges(): void {
    const colecoes: Record<string, [string, (p: Produto) => boolean]> = {
      promocoes: ['Promoções', (p) => !!p.precoAntigo],
      kits: ['Kits', (p) => p.categoria === 'kits'],
      premium: ['Premium', (p) => !!p.premium],
      'mais-pedidos': ['Mais pedidos', (p) => !!p.maisPedido],
    };
    const pais = PAISES.find((x) => x.id === this.tipo);
    const [titulo, filtro] = pais ? [pais.nome, (p: Produto) => p.pais === pais.id] as const : colecoes[this.tipo] ?? ['Coleção', () => false];
    this.titulo = titulo;
    this.lista = PRODUTOS.filter(filtro);
  }
}

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [RouterLink, FormsModule, TopoComponent, IconeComponent],
  template: `
    <app-topo titulo="Catálogo" [voltar]="false" />
    <section class="pagina">
      <form class="busca" (ngSubmit)="pesquisar()" role="search">
        <app-icone nome="busca" />
        <input name="q" [(ngModel)]="termo" placeholder="O que você procura?" aria-label="Buscar produtos" />
      </form>
      <div class="categorias">
        @for (c of categorias; track c.id) {
          <a [routerLink]="['/catalogo', c.id]"><img [src]="'assets/img/categorias/' + c.id + '.svg'" alt="" />{{ c.nome }}</a>
        }
      </div>
    </section>`,
})
export class CatalogoComponent {
  private router = inject(Router);
  categorias = CATEGORIAS;
  termo = '';
  pesquisar(): void {
    this.router.navigate(['/busca'], { queryParams: { q: this.termo } });
  }
}

@Component({
  selector: 'app-categoria',
  standalone: true,
  imports: [TopoComponent, CardComponent],
  template: `
    <app-topo [titulo]="titulo" />
    <section class="pagina">
      <div class="abas" role="group" aria-label="Filtrar">
        <button [class.ativo]="!filtro" (click)="filtro = ''">Todos</button>
        @for (g of grupos; track g.nome) { <button [class.ativo]="filtro === g.nome" (click)="filtro = g.nome">{{ g.nome }}</button> }
      </div>
      @for (g of grupos; track g.nome) {
        @if (!filtro) {
          <div class="faixa"><h2>{{ g.nome }}</h2><div class="trilho">@for (p of g.itens; track p.id) { <app-card [produto]="p" /> }</div></div>
        } @else if (filtro === g.nome) {
          <div class="grade">@for (p of g.itens; track p.id) { <app-card [produto]="p" /> }</div>
        }
      }
    </section>`,
})
export class CategoriaComponent implements OnChanges {
  @Input() categoria = '';
  titulo = '';
  filtro = '';
  grupos: { nome: string; itens: Produto[] }[] = [];

  ngOnChanges(): void {
    this.filtro = '';
    this.titulo = CATEGORIAS.find((c) => c.id === this.categoria)?.nome ?? 'Catálogo';
    const itens = PRODUTOS.filter((p) => p.categoria === this.categoria);
    this.grupos = [...new Set(itens.map((p) => p.grupo))].map((nome) => ({ nome, itens: itens.filter((p) => p.grupo === nome) }));
  }
}

@Component({
  selector: 'app-busca',
  standalone: true,
  imports: [TopoComponent, CardComponent],
  template: `
    <app-topo titulo="Busca" />
    <section class="pagina">
      <p>{{ lista.length }} resultado(s) para “{{ q }}”</p>
      <div class="grade">@for (p of lista; track p.id) { <app-card [produto]="p" /> }</div>
    </section>`,
})
export class BuscaComponent implements OnChanges {
  @Input() q?: string = '';
  lista: Produto[] = [];
  ngOnChanges(): void {
    this.lista = buscar(this.q ?? '');
  }
}

@Component({
  selector: 'app-produto',
  standalone: true,
  imports: [TopoComponent, PrecoComponent, RouterLink],
  template: `
    @if (produto; as p) {
      <app-topo [titulo]="titulo" />
      <section class="pagina detalhe">
        <img [src]="'assets/img/p/' + p.id + '.svg'" [alt]="p.nome" />
        <div>
          <h2>{{ p.nome }}</h2>
          <app-preco [produto]="p" />
          @if (p.unidade === 'kg') { <p>Vendido por quilo. O valor final pode variar com o peso.</p> }
          @if (p.categoria === 'queijos') { <p>Entrega apenas na Grande São Paulo.</p> }
          <button class="botao escuro" (click)="adicionar(p)">Adicionar ao carrinho</button>
          @if (cesta.qtd(p.id)) { <a class="botao link" routerLink="/carrinho">Ver carrinho</a> }
          <small>Foto ilustrativa.</small>
        </div>
      </section>
    } @else {
      <app-topo titulo="Produto" />
      <p class="pagina vazio">Produto não encontrado.</p>
    }`,
})
export class ProdutoComponent implements OnChanges {
  @Input() id = '';
  cesta = inject(CestaService);
  private aviso = inject(AvisoService);
  produto?: Produto;
  titulo = '';

  ngOnChanges(): void {
    const p = porId(this.id);
    this.produto = p;
    this.titulo = !p ? '' : p.premium ? 'Premium' : p.precoAntigo ? 'Promoções' : p.categoria === 'kits' ? 'Kit' : CATEGORIAS.find((c) => c.id === p.categoria)!.nome;
  }

  adicionar(p: Produto): void {
    this.cesta.adicionar(p.id);
    this.aviso.mostrar(`${p.nome} adicionado ao carrinho.`);
  }
}
