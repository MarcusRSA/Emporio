import { Injectable, computed, signal } from '@angular/core';
import { db } from './backend';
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

function traduzirErro(mensagem: string): string {
  if (/already registered/i.test(mensagem)) return 'Este e-mail já tem cadastro. Faça login.';
  if (/invalid login/i.test(mensagem)) return 'E-mail ou senha inválidos.';
  if (/not confirmed/i.test(mensagem)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  return 'Não foi possível concluir. Tente novamente.';
}

/**
 * Customer account. With Supabase configured it uses real authentication and the database;
 * otherwise it is a demo kept in this browser.
 */
@Injectable({ providedIn: 'root' })
export class ContaService {
  readonly email = signal<string | null>(db ? null : ler<string | null>('sessao', null));
  readonly ehAdmin = signal(false);
  private readonly _dados = signal<Dados>(db ? vazio() : this.lerLocal());

  readonly logado = computed(() => this.email() !== null);
  readonly enderecos = computed(() => this._dados().enderecos);
  readonly cartoes = computed(() => this._dados().cartoes);
  readonly pedidos = computed(() => this._dados().pedidos);
  readonly assinante = computed(() => this._dados().assinante);
  readonly notificacoes = computed(() => this._dados().notificacoes);

  /** Restores a saved session; called once before the app renders. */
  async restaurar(): Promise<void> {
    if (!db) return;
    const { data } = await db.auth.getSession();
    if (data.session) await this.carregarRemoto(data.session.user.email ?? '');
  }

  async carregarRemoto(email: string): Promise<void> {
    const [admin, enderecos, pedidos, perfil] = await Promise.all([
      db!.rpc('is_admin'),
      db!.from('enderecos').select('*').order('criado_em'),
      // Admins can read every order, so the customer's own list is filtered explicitly.
      db!.from('pedidos').select('*, pedido_itens(*)').eq('user_id', (await db!.auth.getUser()).data.user!.id).order('criado_em', { ascending: false }),
      db!.from('perfis').select('*').maybeSingle(),
    ]);
    this.ehAdmin.set(admin.data === true);
    this._dados.set({
      cartoes: [],
      enderecos: (enderecos.data ?? []) as Endereco[],
      pedidos: (pedidos.data ?? []).map((p) => ({
        id: p.id, numero: p.numero, status: p.status, criadoEm: p.criado_em, entregaPrevista: p.entrega_prevista, total: Number(p.total),
        pagamento: p.pagamento === 'pix' ? 'PIX' : p.pagamento === 'cartao' ? 'Cartão' : 'Na entrega', endereco: p.endereco,
        itens: p.pedido_itens.map((i: any) => ({ id: i.produto_id, nome: i.nome, qtd: i.qtd, unidade: i.unidade, preco: Number(i.preco) })),
      })),
      assinante: !!perfil.data?.assinante,
      notificacoes: !!perfil.data?.notificacoes,
    });
    this.email.set(email);
  }

  private usuarios(): Usuario[] {
    return ler<Usuario[]>('usuarios', []);
  }

  private lerLocal(email = ler<string | null>('sessao', null)): Dados {
    return { ...vazio(), ...ler<Partial<Dados>>('dados.' + (email ?? 'visitante'), {}) };
  }

  private salvar(parcial: Partial<Dados>): void {
    this._dados.update((d) => ({ ...d, ...parcial }));
    if (!db) gravar('dados.' + (this.email() ?? 'visitante'), this._dados());
  }

  private entrarLocal(email: string): void {
    this.email.set(email);
    gravar('sessao', email);
    this._dados.set(this.lerLocal(email));
  }

  /** Only known in demo mode: the real backend does not reveal who has an account. */
  existe(email: string): boolean {
    const e = email.trim().toLowerCase();
    return !db && this.usuarios().some((u) => u.email === e);
  }

  /** Returns null on success, or a message for the customer. */
  async cadastrar(email: string, senha: string): Promise<string | null> {
    const e = email.trim().toLowerCase();
    if (db) {
      const { data, error } = await db.auth.signUp({ email: e, password: senha });
      if (error) return traduzirErro(error.message);
      if (!data.session) return 'Enviamos um link de confirmação para o seu e-mail. Confirme e depois faça login.';
      await this.carregarRemoto(e);
      return null;
    }
    if (this.existe(e)) return 'Este e-mail já tem cadastro. Faça login.';
    const salt = novoId();
    gravar('usuarios', [...this.usuarios(), { email: e, salt, hash: await hashSenha(senha, salt) }]);
    this.entrarLocal(e);
    return null;
  }

  async entrar(email: string, senha: string): Promise<string | null> {
    const e = email.trim().toLowerCase();
    if (db) {
      const { error } = await db.auth.signInWithPassword({ email: e, password: senha });
      if (error) return traduzirErro(error.message);
      await this.carregarRemoto(e);
      return null;
    }
    const u = this.usuarios().find((x) => x.email === e);
    if (!u || u.hash !== (await hashSenha(senha, u.salt))) return 'E-mail ou senha inválidos.';
    this.entrarLocal(e);
    return null;
  }

  async sair(): Promise<void> {
    await db?.auth.signOut();
    this.email.set(null);
    this.ehAdmin.set(false);
    if (db) return this._dados.set(vazio());
    gravar('sessao', null);
    this._dados.set(this.lerLocal(null));
  }

  async addEndereco(e: Omit<Endereco, 'id'>): Promise<string> {
    let novo: Endereco = { ...e, id: novoId() };
    if (db) {
      const { data, error } = await db.from('enderecos').insert(e).select().single();
      if (error) throw new Error('Não foi possível salvar o endereço. Confira os campos.');
      novo = data as Endereco;
    }
    this.salvar({ enderecos: [...this.enderecos(), novo] });
    return novo.id;
  }

  async removerEndereco(id: string): Promise<void> {
    if (db && (await db.from('enderecos').delete().eq('id', id)).error) return;
    this.salvar({ enderecos: this.enderecos().filter((e) => e.id !== id) });
  }

  /** Demo mode only: a real store never handles card numbers itself. */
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

  podeCancelar(p: Pedido): boolean {
    if (p.status) return ['aguardando_pagamento', 'novo', 'pago'].includes(p.status);
    return new Date(p.entregaPrevista) > new Date();
  }

  /** Returns null on success, or a message for the customer. */
  async cancelarPedido(p: Pedido): Promise<string | null> {
    if (!db) {
      this.salvar({ pedidos: this.pedidos().map((x) => (x.id === p.id ? { ...x, status: 'cancelado' } : x)) });
      return null;
    }
    let falha: string | null = null;
    if (p.pagamento === 'Cartão') {
      const { error } = await db.functions.invoke('pagamento', { body: { cancelar: p.id } });
      if (error) falha = (await error.context?.json?.().catch(() => null))?.erro ?? 'Não foi possível cancelar. Fale com a loja.';
    } else {
      const { error } = await db.rpc('cancelar_pedido', { p_pedido: p.id });
      if (error) falha = error.code === 'P0001' ? error.message : 'Não foi possível cancelar. Fale com a loja.';
    }
    await this.carregarRemoto(this.email()!);
    return falha;
  }

  private salvarPerfil(parcial: { assinante?: boolean; notificacoes?: boolean }): void {
    this.salvar(parcial);
    db?.from('perfis').upsert({ assinante: this.assinante(), notificacoes: this.notificacoes() }).then();
  }

  setAssinante(assinante: boolean): void {
    this.salvarPerfil({ assinante });
  }

  setNotificacoes(notificacoes: boolean): void {
    this.salvarPerfil({ notificacoes });
  }
}
