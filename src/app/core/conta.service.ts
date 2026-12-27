import { Injectable, computed, signal } from '@angular/core';
import { Cartao, Endereco, Pedido } from './models';
import { gravar, ler, novoId } from './util';

interface Usuario { email: string; salt: string; hash: string; }
interface Dados { enderecos: Endereco[]; cartoes: Cartao[]; pedidos: Pedido[]; assinante: boolean; notificacoes: boolean; }

const vazio = (): Dados => ({ enderecos: [], cartoes: [], pedidos: [], assinante: false, notificacoes: false });

async function hashSenha(senha: string, salt: string): Promise<string> {
  const texto = `${salt}:${senha}`;
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // crypto.subtle only exists on HTTPS/localhost; this keeps LAN testing working.
  let h = 5381;
  for (const c of texto) h = (Math.imul(h, 33) + c.charCodeAt(0)) >>> 0;
  return 'djb2-' + h.toString(16);
}

/**
 * Demo account kept in the browser (localStorage). Replace with a real
 * backend (e.g. an API with server-side auth) before selling anything.
 */
@Injectable({ providedIn: 'root' })
export class ContaService {
  readonly email = signal<string | null>(ler<string | null>('sessao', null));
  private readonly _dados = signal<Dados>(this.carregar());

  readonly logado = computed(() => this.email() !== null);
  readonly enderecos = computed(() => this._dados().enderecos);
  readonly cartoes = computed(() => this._dados().cartoes);
  readonly pedidos = computed(() => this._dados().pedidos);
  readonly assinante = computed(() => this._dados().assinante);
  readonly notificacoes = computed(() => this._dados().notificacoes);

  private usuarios(): Usuario[] {
    return ler<Usuario[]>('usuarios', []);
  }

  private chave(): string {
    return 'dados.' + (this.email() ?? 'visitante');
  }

  private carregar(): Dados {
    return { ...vazio(), ...ler<Partial<Dados>>(this.chave(), {}) };
  }

  private salvar(parcial: Partial<Dados>): void {
    this._dados.update((d) => ({ ...d, ...parcial }));
    gravar(this.chave(), this._dados());
  }

  private entrarComo(email: string): void {
    this.email.set(email);
    gravar('sessao', email);
    this._dados.set(this.carregar());
  }

  existe(email: string): boolean {
    const e = email.trim().toLowerCase();
    return this.usuarios().some((u) => u.email === e);
  }

  async cadastrar(email: string, senha: string): Promise<boolean> {
    if (this.existe(email)) return false;
    const e = email.trim().toLowerCase();
    const salt = novoId();
    gravar('usuarios', [...this.usuarios(), { email: e, salt, hash: await hashSenha(senha, salt) }]);
    this.entrarComo(e);
    return true;
  }

  async entrar(email: string, senha: string): Promise<boolean> {
    const u = this.usuarios().find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.hash !== (await hashSenha(senha, u.salt))) return false;
    this.entrarComo(u.email);
    return true;
  }

  sair(): void {
    this.email.set(null);
    gravar('sessao', null);
    this._dados.set(this.carregar());
  }

  addEndereco(e: Omit<Endereco, 'id'>): string {
    const id = novoId();
    this.salvar({ enderecos: [...this.enderecos(), { ...e, id }] });
    return id;
  }

  removerEndereco(id: string): void {
    this.salvar({ enderecos: this.enderecos().filter((e) => e.id !== id) });
  }

  addCartao(c: Omit<Cartao, 'id'>): string {
    const id = novoId();
    this.salvar({ cartoes: [...this.cartoes(), { ...c, id }] });
    return id;
  }

  removerCartao(id: string): void {
    this.salvar({ cartoes: this.cartoes().filter((c) => c.id !== id) });
  }

  addPedido(p: Pedido): void {
    this.salvar({ pedidos: [p, ...this.pedidos()] });
  }

  setAssinante(assinante: boolean): void {
    this.salvar({ assinante });
  }

  setNotificacoes(notificacoes: boolean): void {
    this.salvar({ notificacoes });
  }
}
