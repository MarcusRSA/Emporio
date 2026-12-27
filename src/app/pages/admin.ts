import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService, LojaLinha, PedidoAdmin, ProdutoAdmin, STATUS } from '../core/admin.service';
import { AvisoService } from '../core/aviso.service';
import { CATEGORIAS, PAISES, normalizar } from '../core/catalogo';
import { foto } from '../core/editorial';
import { Produto } from '../core/models';
import { soDigitos } from '../core/util';
import { TopoComponent } from '../shared/ui';

const produtoVazio = (): Produto => ({ id: '', nome: '', categoria: 'vinhos', grupo: '', preco: 0, unidade: 'un' });

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, TopoComponent],
  template: `
    <app-topo titulo="Painel da loja" [carrinho]="false" />
    <section class="pagina">
      <div class="abas largas">
        @for (a of abas; track a.id) { <button [class.ativo]="aba() === a.id" (click)="abrir(a.id)">{{ a.nome }}</button> }
      </div>
      @if (erro()) { <p class="erro" role="alert">{{ erro() }}</p> }

      @if (aba() === 'pedidos') {
        <ul class="indicadores">
          <li><b>{{ resumo().hoje }}</b>pedidos hoje</li>
          <li><b>{{ resumo().abertos }}</b>em aberto</li>
          <li><b>{{ resumo().mes | currency: 'BRL' }}</b>vendidos no mês</li>
        </ul>
        <button class="botao contorno escuro curto" (click)="abrir('pedidos')">Atualizar</button>
        @for (p of pedidos(); track p.id) {
          <article class="pedido" [class.fechado]="p.status === 'cancelado' || p.status === 'entregue'">
            <header>
              <b>#{{ p.numero }} · {{ p.cliente_nome }}</b>
              <span>{{ p.criado_em | date: "dd/MM HH:mm" }}</span>
              <select [ngModel]="p.status" (ngModelChange)="status(p, $event)" [attr.aria-label]="'Situação do pedido ' + p.numero">
                @for (s of listaStatus; track s) { <option [value]="s">{{ s.replace('_', ' ') }}</option> }
              </select>
            </header>
            <ul>@for (i of p.pedido_itens; track i.produto_id) { <li>{{ i.qtd }}{{ i.unidade === 'kg' ? ' kg' : 'x' }} {{ i.nome }}</li> }</ul>
            <p>{{ p.total | currency: 'BRL' }} · {{ p.pagamento === 'pix' ? 'PIX (confira o recebimento)' : p.pagamento === 'cartao' ? 'cartão (Mercado Pago)' : 'na entrega' }}</p>
            <p>{{ p.endereco }}</p>
            <p><a [href]="whatsapp(p)" target="_blank" rel="noopener">WhatsApp {{ p.cliente_telefone }}</a> · {{ p.cliente_email }}</p>
          </article>
        } @empty { <p class="vazio">Nenhum pedido ainda.</p> }
      }

      @if (aba() === 'produtos') {
        @if (editando(); as e) {
          <form class="estreita" (ngSubmit)="salvarProduto()">
            <h2>{{ e.novo ? 'Novo produto' : 'Editar produto' }}</h2>
            <label class="campo">Nome<input name="nome" [(ngModel)]="e.produto.nome" required maxlength="120" /></label>
            <label class="campo">Categoria
              <select name="categoria" [(ngModel)]="e.produto.categoria">
                @for (c of categorias; track c.id) { <option [value]="c.id">{{ c.nome }}</option> }
              </select>
            </label>
            <label class="campo">Seção dentro da categoria<input name="grupo" [(ngModel)]="e.produto.grupo" placeholder="Ex.: Secos, Fracionado" /></label>
            <label class="campo">Preço (R$)<input name="preco" type="number" min="0" step="0.01" [(ngModel)]="e.produto.preco" required /></label>
            <label class="campo">Preço "de" (só em oferta real)<input name="precoAntigo" type="number" min="0" step="0.01" [(ngModel)]="e.produto.precoAntigo" /></label>
            <label class="campo">Vendido por
              <select name="unidade" [(ngModel)]="e.produto.unidade"><option value="un">unidade</option><option value="kg">quilo</option></select>
            </label>
            <label class="campo">País
              <select name="pais" [(ngModel)]="e.produto.pais">
                <option [ngValue]="undefined">—</option>
                @for (p of paises; track p.id) { <option [value]="p.id">{{ p.nome }}</option> }
              </select>
            </label>
            <label class="campo">Foto (JPG, PNG ou WEBP, até 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" (change)="escolherFoto($event)" /></label>
            <img class="previa" [src]="imagem(e.produto)" alt="Foto atual" />
            <label class="marcar"><input type="checkbox" name="ativo" [(ngModel)]="e.ativo" /> Visível na loja</label>
            <label class="marcar"><input type="checkbox" name="maisPedido" [(ngModel)]="e.produto.maisPedido" /> Destaque em "Mais pedidos"</label>
            <label class="marcar"><input type="checkbox" name="premium" [(ngModel)]="e.produto.premium" /> Premium</label>
            <label class="marcar"><input type="checkbox" name="zeroLactose" [(ngModel)]="e.produto.zeroLactose" /> Zero lactose</label>
            <button class="botao" type="submit" [disabled]="salvando()">Salvar</button>
            <button class="botao link" type="button" (click)="editando.set(null)">Cancelar</button>
          </form>
        } @else {
          <button class="botao curto" (click)="novo()">Novo produto</button>
          <label class="busca"><input name="filtro" [(ngModel)]="filtro" placeholder="Filtrar por nome" aria-label="Filtrar produtos" /></label>
          @for (x of filtrados(); track x.produto.id) {
            <button class="opcao" [class.apagado]="!x.ativo" (click)="editar(x)">
              <img [src]="imagem(x.produto)" alt="" />
              <span>{{ x.produto.nome }}<small>{{ x.produto.preco | currency: 'BRL' }}{{ x.produto.unidade === 'kg' ? '/kg' : '' }}{{ x.ativo ? '' : ' · oculto' }}</small></span>
            </button>
          }
        }
      }

      @if (aba() === 'loja') {
        @if (loja(); as l) {
          <form class="estreita" (ngSubmit)="salvarLoja()">
            <label class="campo">Nome da loja<input name="nome" [(ngModel)]="l.nome" required /></label>
            <label class="campo">Descrição curta<input name="descricao" [(ngModel)]="l.descricao" /></label>
            <label class="campo">WhatsApp / telefone<input name="telefone" [(ngModel)]="l.telefone" /></label>
            <label class="campo">E-mail<input name="email" type="email" [(ngModel)]="l.email" /></label>
            <label class="campo">Bairro e cidade<input name="cidade" [(ngModel)]="l.cidade" /></label>
            <label class="campo">Chave Pix (aparece para quem escolher Pix)<input name="chave_pix" [(ngModel)]="l.chave_pix" /></label>
            <label class="campo">Mercado Pago: Public Key (liga o cartão no site)<input name="mp_public_key" [(ngModel)]="l.mp_public_key" autocomplete="off" /></label>
            <label class="campo">Frete (R$)<input name="frete" type="number" min="0" step="0.01" [(ngModel)]="l.frete" /></label>
            <label class="campo">Frete grátis a partir de (R$)<input name="gratis" type="number" min="0" step="0.01" [(ngModel)]="l.frete_gratis_acima" /></label>
            <label class="campo">Queijos: CEP inicial<input name="cepi" [(ngModel)]="l.cep_inicial" inputmode="numeric" maxlength="9" /></label>
            <label class="campo">Queijos: CEP final<input name="cepf" [(ngModel)]="l.cep_final" inputmode="numeric" maxlength="9" /></label>
            <button class="botao" type="submit" [disabled]="salvando()">Salvar</button>
          </form>
        }
      }
    </section>`,
})
export class AdminComponent implements OnInit {
  private admin = inject(AdminService);
  private aviso = inject(AvisoService);
  abas = [{ id: 'pedidos', nome: 'Pedidos' }, { id: 'produtos', nome: 'Produtos' }, { id: 'loja', nome: 'Loja' }];
  listaStatus = STATUS;
  categorias = [...CATEGORIAS, { id: 'kits' as const, nome: 'Kits' }];
  paises = PAISES;
  aba = signal('pedidos');
  erro = signal('');
  salvando = signal(false);
  pedidos = signal<PedidoAdmin[]>([]);
  produtos = signal<ProdutoAdmin[]>([]);
  editando = signal<(ProdutoAdmin & { novo: boolean; arquivo?: File }) | null>(null);
  loja = signal<LojaLinha | null>(null);
  filtro = '';
  imagem = foto;

  ngOnInit(): void {
    this.abrir('pedidos');
  }

  private async tentar(acao: () => Promise<void>): Promise<void> {
    this.erro.set('');
    this.salvando.set(true);
    try {
      await acao();
    } catch (e) {
      this.erro.set((e as Error).message);
    } finally {
      this.salvando.set(false);
    }
  }

  abrir(aba: string): void {
    this.aba.set(aba);
    this.editando.set(null);
    this.tentar(async () => {
      if (aba === 'pedidos') this.pedidos.set(await this.admin.pedidos());
      if (aba === 'produtos') this.produtos.set(await this.admin.produtos());
      if (aba === 'loja') this.loja.set(await this.admin.loja());
    });
  }

  resumo() {
    const validos = this.pedidos().filter((p) => p.status !== 'cancelado' && p.status !== 'aguardando_pagamento');
    const agora = new Date();
    const mesmoMes = (d: Date) => d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
    return {
      hoje: validos.filter((p) => new Date(p.criado_em).toDateString() === agora.toDateString()).length,
      abertos: validos.filter((p) => p.status !== 'entregue').length,
      mes: validos.filter((p) => mesmoMes(new Date(p.criado_em))).reduce((s, p) => s + Number(p.total), 0),
    };
  }

  status(p: PedidoAdmin, status: string): void {
    this.tentar(async () => {
      try {
        await this.admin.mudarStatus(p, status);
      } catch (e) {
        this.pedidos.set(await this.admin.pedidos());
        throw e;
      }
      this.pedidos.update((lista) => lista.map((x) => (x.id === p.id ? { ...x, status } : x)));
      this.aviso.mostrar(`Pedido #${p.numero}: ${status}.`);
    });
  }

  whatsapp(p: PedidoAdmin): string {
    const d = soDigitos(p.cliente_telefone);
    return `https://wa.me/${d.length > 11 ? d : '55' + d}`;
  }

  filtrados(): ProdutoAdmin[] {
    const t = normalizar(this.filtro);
    return this.produtos().filter((x) => normalizar(x.produto.nome).includes(t));
  }

  novo(): void {
    this.editando.set({ produto: produtoVazio(), ativo: true, novo: true });
  }

  editar(x: ProdutoAdmin): void {
    this.editando.set({ produto: { ...x.produto }, ativo: x.ativo, novo: false });
  }

  escolherFoto(ev: Event): void {
    const e = this.editando();
    if (e) e.arquivo = (ev.target as HTMLInputElement).files?.[0];
  }

  salvarProduto(): void {
    const e = this.editando()!;
    const p = e.produto;
    p.nome = p.nome.trim();
    if (!p.nome || !(p.preco >= 0)) return this.erro.set('Informe nome e preço.');
    if (e.novo) p.id = normalizar(p.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    if (!p.precoAntigo) p.precoAntigo = undefined;
    this.tentar(async () => {
      if (e.arquivo) p.foto = await this.admin.enviarFoto(e.arquivo, p.id);
      await this.admin.salvarProduto(p, e.ativo, e.novo);
      this.editando.set(null);
      this.produtos.set(await this.admin.produtos());
      this.aviso.mostrar('Produto salvo.');
    });
  }

  salvarLoja(): void {
    const l = this.loja()!;
    this.tentar(async () => {
      if (l.mp_public_key && !/^(APP_USR|TEST)-/.test(l.mp_public_key.trim())) throw new Error('A Public Key começa com APP_USR- ou TEST-.');
      // A secret Access Token is much longer than a public key and must never be stored here.
      if (l.mp_public_key.trim().length > 50) throw new Error('Isso parece o Access Token, que é secreto. Use a Public Key.');
      await this.admin.salvarLoja({ ...l, mp_public_key: l.mp_public_key.trim(), cep_inicial: soDigitos(l.cep_inicial), cep_final: soDigitos(l.cep_final) });
      this.aviso.mostrar('Dados da loja salvos.');
    });
  }
}
