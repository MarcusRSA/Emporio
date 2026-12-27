import { Injectable, computed, effect, signal } from '@angular/core';
import { porId } from './catalogo';
import { ItemCesta } from './models';
import { gravar, ler } from './util';

@Injectable({ providedIn: 'root' })
export class CestaService {
  private readonly _itens = signal<ItemCesta[]>(ler<ItemCesta[]>('cesta', []).filter((i) => porId(i.id)));

  readonly linhas = computed(() => this._itens().flatMap((i) => {
    const produto = porId(i.id);
    return produto ? [{ ...i, produto }] : [];
  }));
  readonly quantidade = computed(() => this.linhas().length);
  readonly subtotal = computed(() => this.linhas().reduce((s, l) => s + l.produto.preco * l.qtd, 0));
  readonly temQueijo = computed(() => this.linhas().some((l) => l.produto.categoria === 'queijos'));

  constructor() {
    effect(() => gravar('cesta', this._itens()));
  }

  qtd(id: string): number {
    return this._itens().find((i) => i.id === id)?.qtd ?? 0;
  }

  adicionar(id: string): void {
    this._itens.update((itens) =>
      itens.some((i) => i.id === id)
        ? itens.map((i) => (i.id === id ? { id, qtd: i.qtd + 1 } : i))
        : [...itens, { id, qtd: 1 }],
    );
  }

  diminuir(id: string): void {
    this._itens.update((itens) => itens.map((i) => (i.id === id ? { id, qtd: i.qtd - 1 } : i)).filter((i) => i.qtd > 0));
  }

  remover(id: string): void {
    this._itens.update((itens) => itens.filter((i) => i.id !== id));
  }

  limpar(): void {
    this._itens.set([]);
  }
}
