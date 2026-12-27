import { CurrencyPipe, Location } from '@angular/common';
import { Component, Input, Pipe, PipeTransform, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { porId } from '../core/catalogo';
import { CestaService } from '../core/cesta.service';
import { foto } from '../core/editorial';
import { Produto } from '../core/models';

const ICONES = {
  casa: 'M3 11 12 3l9 8M5 9v11h5v-6h4v6h5V9',
  catalogo: 'M5 3h10l4 4v5M5 3v18h6M15 17a3 3 0 1 0 .01 0M17.5 19.5 21 23M8 8h7M8 12h5',
  perfil: 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 4-7 8-7s8 2 8 7',
  loja: 'M6 2h3v5l1.5 3v12h-6V10L6 7zM13 10h7c0 4-1.5 6-3.500 6S13 14 13 10zM16.500 16v6M14 22h5',
  carrinho: 'M2 3h3l2.500 12h11L21 7H6M9 20a1 1 0 1 0 .01 0M17 20a1 1 0 1 0 .01 0',
  voltar: 'M15 4 6 12l9 8',
  busca: 'M10 3a7 7 0 1 0 .01 0M15.500 15.500 21 21',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  lixo: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  fechar: 'M6 6l12 12M18 6 6 18',
  caminhao: 'M2 6h11v10H2zM13 10h5l3 3v3h-8M6 16a2 2 0 1 0 .01 0M17 16a2 2 0 1 0 .01 0',
  cartao: 'M3 5h18v14H3zM3 9h18M6 15h5',
  local: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zM12 7a2 2 0 1 0 .01 0',
  sino: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  telefone: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4c-10 2-18-7-16-16z',
  email: 'M3 5h18v14H3zM3 6l9 7 9-7',
  etiqueta: 'M3 3h8l10 10-8 8L3 11zM7.500 7.500h.01',
  maleta: 'M3 8h18v12H3zM9 8V4h6v4',
  estrela: 'm12 3 2.700 5.800 6.300.800-4.600 4.400 1.200 6.200L12 17.100 6.400 20.200l1.200-6.200L3 9.600l6.300-.800z',
  olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0',
  alerta: 'M12 3 22 20H2zM12 10v4M12 17h.01',
} as const;

export type NomeIcone = keyof typeof ICONES;

/** Product photo by id: <img [src]="id | foto" /> */
@Pipe({ name: 'foto', standalone: true })
export class FotoPipe implements PipeTransform {
  transform(id: string): string {
    const p = porId(id);
    return p ? foto(p) : 'assets/img/logo.png';
  }
}

@Component({
  selector: 'app-icone',
  standalone: true,
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d" /></svg>`,
  styles: [':host{display:inline-flex;width:1.5em;height:1.5em}svg{width:100%;height:100%}'],
})
export class IconeComponent {
  d = '';
  @Input({ required: true }) set nome(n: NomeIcone) { this.d = ICONES[n]; }
}

@Component({
  selector: 'app-topo',
  standalone: true,
  imports: [IconeComponent, RouterLink],
  template: `
    <header class="topo">
      @if (voltar) { <button class="icone-btn" (click)="retornar()" aria-label="Voltar"><app-icone nome="voltar" /></button> }
      @else { <span></span> }
      <h1>{{ titulo }}</h1>
      @if (carrinho) {
        <a class="cesta-pill" routerLink="/carrinho" [attr.aria-label]="'Carrinho com ' + cesta.quantidade() + ' itens'">
          <app-icone nome="carrinho" /> {{ cesta.quantidade() }}
        </a>
      } @else { <span></span> }
    </header>`,
})
export class TopoComponent {
  @Input() titulo = '';
  @Input() voltar = true;
  @Input() carrinho = true;
  cesta = inject(CestaService);
  private location = inject(Location);
  private router = inject(Router);

  retornar(): void {
    // A page opened from a direct link has no in-app history to go back to.
    if (this.router.navigated && history.length > 1) this.location.back();
    else this.router.navigateByUrl('/inicio');
  }
}

@Component({
  selector: 'app-contador',
  standalone: true,
  imports: [IconeComponent],
  template: `
    @if (cesta.qtd(produto.id); as q) {
      <div class="contador">
        <button (click)="cesta.diminuir(produto.id)" [attr.aria-label]="'Diminuir ' + produto.nome">
          <app-icone [nome]="q === 1 ? 'lixo' : 'menos'" />
        </button>
        <b>{{ q }}{{ produto.unidade === 'kg' ? ' kg' : '' }}</b>
        <button (click)="cesta.adicionar(produto.id)" [attr.aria-label]="'Mais ' + produto.nome"><app-icone nome="mais" /></button>
      </div>
    } @else {
      <button class="add" (click)="cesta.adicionar(produto.id)" [attr.aria-label]="'Adicionar ' + produto.nome"><app-icone nome="mais" /></button>
    }`,
})
export class ContadorComponent {
  @Input({ required: true }) produto!: Produto;
  cesta = inject(CestaService);
}

@Component({
  selector: 'app-preco',
  standalone: true,
  imports: [CurrencyPipe],
  template: `
    @if (produto.precoAntigo) {
      <s>{{ produto.precoAntigo | currency: 'BRL' }}</s>
      <span class="off">{{ desconto }}% OFF</span>
    }
    <strong>{{ produto.preco | currency: 'BRL' }}{{ produto.unidade === 'kg' ? '/kg' : '' }}</strong>`,
  host: { class: 'preco' },
})
export class PrecoComponent {
  @Input({ required: true }) produto!: Produto;
  get desconto(): number {
    return Math.round((1 - this.produto.preco / this.produto.precoAntigo!) * 100);
  }
}

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [RouterLink, PrecoComponent, ContadorComponent],
  template: `
    <a [routerLink]="['/produto', produto.id]">
      <figure>
        <img [src]="imagem" [alt]="produto.nome" loading="lazy" />
        @if (selo; as s) { <span class="selo">{{ s }}</span> }
      </figure>
      <span class="sobre">{{ produto.grupo === 'Kits' ? 'Kit' : produto.grupo }}</span>
      <span class="nome">{{ produto.nome }}</span>
      <app-preco [produto]="produto" />
    </a>
    <app-contador [produto]="produto" />`,
  host: { class: 'card' },
})
export class CardComponent {
  @Input({ required: true }) produto!: Produto;
  get imagem(): string {
    return foto(this.produto);
  }
  get selo(): string {
    const p = this.produto;
    return p.precoAntigo ? 'Oferta' : p.premium ? 'Premium' : p.maisPedido ? 'Mais pedido' : '';
  }
}
