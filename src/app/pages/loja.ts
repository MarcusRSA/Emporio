import { Component, Input, OnChanges, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { CATEGORIAS, PAISES, PRODUTOS, buscar, porId } from '../core/catalogo';
import { CestaService } from '../core/cesta.service';
import { HARMONIZACOES, Harmonizacao, cena, foto, itensDe, notas, sugestoes } from '../core/editorial';
import { Produto } from '../core/models';
import { CardComponent, FotoPipe, IconeComponent, PrecoComponent, TopoComponent } from '../shared/ui';
import { LOJA } from '../core/loja';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, CardComponent, IconeComponent, FotoPipe],
  template: `
    <section class="hero">
      <img src="assets/fotos/hero.jpg" alt="" fetchpriority="high" />
      <div>
        <p class="olho">Queijos e vinhos · {{ loja.cidade }}</p>
        <h1>O prazer de uma<br /><em>boa mesa</em></h1>
        <p>Rótulos e queijos selecionados, entregues na sua porta para noites que merecem ser lembradas.</p>
        <div class="acoes">
          <a class="botao claro" routerLink="/catalogo">Explorar a seleção</a>
          <a class="botao contorno" routerLink="/colecao/kits">Presentear</a>
        </div>
      </div>
    </section>

    <ul class="garantias">
      <li><app-icone nome="caminhao" /><span><b>Entrega no dia seguinte</b>Na Grande São Paulo</span></li>
      <li><app-icone nome="etiqueta" /><span><b>Frete grátis</b>Acima de {{ minimo | currency: 'BRL' : 'symbol' : '1.0-0' }}</span></li>
      <li><app-icone nome="estrela" /><span><b>Curadoria</b>Escolhas de sommelier</span></li>
      <li><app-icone nome="maleta" /><span><b>Kits para presente</b>Prontos para surpreender</span></li>
    </ul>

    <section class="pagina">
      <nav class="mosaico" aria-label="Coleções">
        @for (c of colecoes; track c.rota) {
          <a [routerLink]="c.rota"><img [src]="cena(c.foto)" alt="" loading="lazy" /><span><b>{{ c.nome }}</b>{{ c.texto }}</span></a>
        }
      </nav>

      <header class="titulo"><div><p class="olho">Os favoritos da casa</p><h2>Mais pedidos</h2></div><a routerLink="/colecao/mais-pedidos">Ver todos</a></header>
      <div class="trilho">@for (p of maisPedidos; track p.id) { <app-card [produto]="p" /> }</div>

      <header class="titulo"><div><p class="olho">Combinações que funcionam</p><h2>Harmonizações</h2></div></header>
      <div class="pares">
        @for (h of harmonizacoes; track h.titulo) {
          <article>
            <div class="trio">@for (p of itens(h); track p.id) { <a [routerLink]="['/produto', p.id]"><img [src]="p.id | foto" [alt]="p.nome" loading="lazy" /></a> }</div>
            <h3>{{ h.titulo }}</h3>
            <p>{{ h.texto }}</p>
            <ul>@for (p of itens(h); track p.id) { <li>{{ p.nome }}<span>{{ p.preco | currency: 'BRL' }}{{ p.unidade === 'kg' ? '/kg' : '' }}</span></li> }</ul>
            <button class="botao contorno escuro" (click)="levar(h)">Levar a combinação · {{ total(h) | currency: 'BRL' }}</button>
          </article>
        }
      </div>
    </section>

    <section class="clube-faixa">
      <img [src]="cena('adega')" alt="" loading="lazy" />
      <div>
        <p class="olho">Club Paulistano</p>
        <h2>Todo mês, uma nova descoberta</h2>
        <p>Vinhos e queijos renomados no conforto da sua casa, escolhidos a dedo pelos nossos sommeliers.</p>
        <a class="botao claro" routerLink="/perfil">Conhecer o clube</a>
      </div>
    </section>

    <section class="pagina">
      <header class="titulo"><div><p class="olho">Do mundo para a sua taça</p><h2>Escolha por região</h2></div></header>
      <div class="regioes">
        @for (r of regioes; track r.id) {
          <a [routerLink]="['/colecao', r.id]"><b>{{ r.nome }}</b><span>{{ r.total }} {{ r.total === 1 ? 'rótulo' : 'rótulos' }}</span></a>
        }
      </div>
      <header class="titulo"><div><p class="olho">Para receber e presentear</p><h2>Kits</h2></div><a routerLink="/colecao/kits">{{ kits.length }} itens</a></header>
      <div class="trilho">@for (p of kits; track p.id) { <app-card [produto]="p" /> }</div>
    </section>`,
})
export class InicioComponent {
  cena = cena;
  private cesta = inject(CestaService);
  private aviso = inject(AvisoService);
  minimo = LOJA.freteGratisAcima;
  harmonizacoes = HARMONIZACOES.filter((h) => itensDe(h).length > 1);
  loja = LOJA;
  itens = itensDe;
  maisPedidos = PRODUTOS.filter((p) => p.maisPedido);
  kits = PRODUTOS.filter((p) => p.categoria === 'kits');
  regioes = PAISES.map((r) => ({ ...r, total: PRODUTOS.filter((p) => p.pais === r.id).length }));
  colecoes = [
    { nome: 'Queijos', texto: 'Curados, frescos e especiais', rota: '/catalogo/queijos', foto: 'emmental' },
    { nome: 'Vinhos', texto: 'Tintos, rosés e doces', rota: '/catalogo/vinhos', foto: 'tinto' },
    { nome: 'Premium', texto: 'Para ocasiões raras', rota: '/colecao/premium', foto: 'premium' },
    { nome: 'Ofertas', texto: 'Preços especiais', rota: '/colecao/promocoes', foto: 'kit' },
  ];

  total(h: Harmonizacao): number {
    return itensDe(h).reduce((s, p) => s + p.preco, 0);
  }

  levar(h: Harmonizacao): void {
    itensDe(h).forEach((p) => this.cesta.adicionar(p.id));
    this.aviso.mostrar(`${h.titulo} está no seu carrinho.`);
  }
}

@Component({
  selector: 'app-colecao',
  standalone: true,
  imports: [TopoComponent, CardComponent, FormsModule],
  template: `
    <app-topo [titulo]="titulo" />
    <section class="pagina">
      <div class="barra-lista">
        <span>{{ lista.length }} {{ lista.length === 1 ? 'item' : 'itens' }}</span>
        <label>Ordenar <select name="ordem" [(ngModel)]="ordem" (ngModelChange)="ordenar()">
          <option value="destaque">Destaques</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option>
        </select></label>
      </div>
      <div class="grade">@for (p of lista; track p.id) { <app-card [produto]="p" /> } @empty { <p class="vazio">Nada por aqui ainda.</p> }</div>
    </section>`,
})
export class ColecaoComponent implements OnChanges {
  @Input() tipo = '';
  titulo = '';
  lista: Produto[] = [];
  private base: Produto[] = [];
  ordem = 'destaque';

  ordenar(): void {
    const destaque = (p: Produto) => Number(!!p.maisPedido) + Number(!!p.precoAntigo);
    this.lista = [...this.base].sort((a, b) =>
      this.ordem === 'menor' ? a.preco - b.preco : this.ordem === 'maior' ? b.preco - a.preco : destaque(b) - destaque(a));
  }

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
    this.base = PRODUTOS.filter(filtro);
    this.ordenar();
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
          <a [routerLink]="['/catalogo', c.id]"><img [src]="cena(capas[c.id])" alt="" />{{ c.nome }}</a>
        }
      </div>
    </section>`,
})
export class CatalogoComponent {
  private router = inject(Router);
  categorias = CATEGORIAS;
  cena = cena;
  capas: Record<string, string> = { queijos: 'emmental', doces: 'geleia', vinhos: 'tinto', destilados: 'whisky', acessorios: 'tabua' };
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
  imports: [TopoComponent, PrecoComponent, CardComponent, IconeComponent, RouterLink, CurrencyPipe],
  template: `
    @if (produto; as p) {
      <app-topo [titulo]="titulo" />
      <section class="pagina detalhe">
        <img class="principal" [src]="imagem" [alt]="p.nome" />
        <div>
          <p class="olho">{{ p.grupo }}{{ pais ? ' · ' + pais : '' }}</p>
          <h2>{{ p.nome }}</h2>
          <app-preco [produto]="p" />
          <p class="nota">{{ info.nota }}</p>
          <button class="botao" (click)="adicionar(p)">Adicionar ao carrinho</button>
          @if (cesta.qtd(p.id)) { <a class="botao contorno escuro" routerLink="/carrinho">Ver carrinho</a> }
          <ul class="entrega">
            <li><app-icone nome="caminhao" />Entrega no dia seguinte na Grande São Paulo{{ p.categoria === 'queijos' ? ' (queijos só para essa região)' : '' }}</li>
            <li><app-icone nome="etiqueta" />Frete grátis acima de {{ minimo | currency: 'BRL' : 'symbol' : '1.0-0' }}</li>
          </ul>
          @if (info.servir) { <details open><summary>Como servir</summary><p>{{ info.servir }}</p></details> }
          @if (info.harmoniza) { <details><summary>Harmoniza com</summary><p>{{ info.harmoniza }}</p></details> }
          @if (p.unidade === 'kg') { <details><summary>Peso e preço</summary><p>Vendido por quilo. O valor final pode variar com o peso.</p></details> }
          <small>Foto ilustrativa.</small>
        </div>
      </section>
      <section class="pagina">
        <header class="titulo"><div><p class="olho">Complete a mesa</p><h2>Combina com</h2></div></header>
        <div class="trilho">@for (s of combina; track s.id) { <app-card [produto]="s" /> }</div>
      </section>
      <div class="compra-fixa">
        <app-preco [produto]="p" />
        <button class="botao" (click)="adicionar(p)">Adicionar</button>
      </div>
    } @else {
      <app-topo titulo="Produto" />
      <p class="pagina vazio">Produto não encontrado.</p>
    }`,
})
export class ProdutoComponent implements OnChanges {
  @Input() id = '';
  cesta = inject(CestaService);
  private aviso = inject(AvisoService);
  private tituloAba = inject(Title);
  private meta = inject(Meta);
  minimo = LOJA.freteGratisAcima;
  produto?: Produto;
  titulo = '';
  imagem = '';
  pais = '';
  info = { nota: '', servir: '', harmoniza: '' };
  combina: Produto[] = [];

  ngOnChanges(): void {
    const p = porId(this.id);
    this.produto = p;
    if (!p) return;
    this.titulo = p.premium ? 'Premium' : p.precoAntigo ? 'Oferta' : p.categoria === 'kits' ? 'Kit' : CATEGORIAS.find((c) => c.id === p.categoria)!.nome;
    this.imagem = foto(p);
    this.pais = PAISES.find((x) => x.id === p.pais)?.nome ?? '';
    this.info = notas(p);
    this.combina = sugestoes(p);
    this.tituloAba.setTitle(`${p.nome} · ${LOJA.nome}`);
    this.meta.updateTag({ name: 'description', content: `${p.nome}. ${this.info.nota}` });
  }

  adicionar(p: Produto): void {
    this.cesta.adicionar(p.id);
    this.aviso.mostrar(`${p.nome} adicionado ao carrinho.`);
  }
}
