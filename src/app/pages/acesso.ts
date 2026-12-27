import { Component, Input, OnChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../core/aviso.service';
import { ContaService } from '../core/conta.service';
import { emailValido } from '../core/util';
import { IconeComponent } from '../shared/ui';

@Component({
  selector: 'app-bem-vindo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="entrada">
    <img class="fundo" src="assets/fotos/hero.jpg" alt="" />
    <section class="pagina estreita boas-vindas">
      <img class="logo" src="assets/img/logo-completo.png" alt="Empório Paulistano" />
      <div class="sociais">
        @for (s of sociais; track s.nome) {
          <button [style.background]="s.cor" [style.color]="s.texto" (click)="social(s.nome)" [attr.aria-label]="'Entrar com ' + s.nome">{{ s.letra }}</button>
        }
      </div>
      <a class="botao" routerLink="/entrar">Fazer login</a>
      <a class="botao" routerLink="/cadastro">Cadastrar-se</a>
      <a class="botao link" routerLink="/inicio">Agora não</a>
    </section></div>`,
})
export class BemVindoComponent {
  private aviso = inject(AvisoService);
  sociais = [
    { nome: 'Google', letra: 'G', cor: '#fff', texto: '#4285f4' },
    { nome: 'Facebook', letra: 'f', cor: '#1877f2', texto: '#fff' },
    { nome: 'X (Twitter)', letra: '𝕏', cor: '#000', texto: '#fff' },
  ];
  social(nome: string): void {
    this.aviso.mostrar(`Login com ${nome} ainda não está disponível. Use o e-mail.`);
  }
}

@Component({
  selector: 'app-acesso',
  standalone: true,
  imports: [FormsModule, IconeComponent],
  template: `
    <form class="pagina estreita passo" (ngSubmit)="avancar()" novalidate>
      @if (passo() === 1) {
        <h1>Qual o seu e-mail?</h1>
        <label class="linha"><span>Digite seu email</span>
          <input type="email" name="email" [(ngModel)]="email" autocomplete="email" autofocus />
        </label>
      } @else {
        <h1>Qual sua senha?</h1>
        <label class="linha"><span>Digite sua senha</span>
          <input [type]="ver ? 'text' : 'password'" name="senha" [(ngModel)]="senha" [attr.autocomplete]="modo === 'cadastro' ? 'new-password' : 'current-password'" />
          <button type="button" class="icone-btn" (click)="ver = !ver" aria-label="Mostrar senha"><app-icone nome="olho" /></button>
        </label>
        <small>Mínimo de 8 caracteres</small>
      }
      <p class="erro" role="alert">{{ erro() }}</p>
      <div class="barra">
        <button type="button" (click)="anterior()">Anterior</button>
        <button type="submit">{{ passo() === 1 ? 'Continuar' : modo === 'cadastro' ? 'Cadastrar' : 'Logar' }}</button>
      </div>
    </form>`,
})
export class AcessoComponent implements OnChanges {
  @Input() modo: 'entrar' | 'cadastro' = 'entrar';
  private conta = inject(ContaService);
  private router = inject(Router);
  private aviso = inject(AvisoService);
  passo = signal(1);
  erro = signal('');
  email = '';
  senha = '';
  ver = false;

  ngOnChanges(): void {
    this.passo.set(1);
    this.erro.set('');
    this.senha = '';
  }

  anterior(): void {
    this.erro.set('');
    if (this.passo() === 2) this.passo.set(1);
    else this.router.navigateByUrl('/');
  }

  async avancar(): Promise<void> {
    this.erro.set('');
    if (this.passo() === 1) {
      if (!emailValido(this.email)) return this.erro.set('Digite um e-mail válido.');
      if (this.modo === 'cadastro' && this.conta.existe(this.email)) return this.erro.set('Este e-mail já tem cadastro. Faça login.');
      return this.passo.set(2);
    }
    if (this.senha.length < 8) return this.erro.set('A senha precisa de pelo menos 8 caracteres.');
    const ok = this.modo === 'cadastro'
      ? await this.conta.cadastrar(this.email, this.senha)
      : await this.conta.entrar(this.email, this.senha);
    if (!ok) return this.erro.set('E-mail ou senha inválidos.');
    this.aviso.mostrar('Boas-vindas ao Empório Paulistano!');
    this.router.navigateByUrl('/inicio');
  }
}
