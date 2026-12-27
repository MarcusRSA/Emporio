import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContaService } from '../core/conta.service';
import { soDigitos, validadeValida } from '../core/util';

@Component({
  selector: 'app-form-cartao',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="salvar()" autocomplete="off" novalidate>
      <p class="demo">Projeto de demonstração: não digite um cartão verdadeiro. Guardamos só os 4 últimos dígitos.</p>
      <label class="campo"><span>Nome de cadastro do cartão</span><input name="apelido" [(ngModel)]="apelido" maxlength="30" /></label>
      <label class="campo"><span>Nome (como escrito no cartão)</span><input name="titular" [(ngModel)]="titular" maxlength="60" /></label>
      <label class="campo"><span>Número do cartão</span><input name="numero" [ngModel]="numero" (ngModelChange)="numero = $event" inputmode="numeric" maxlength="23" /></label>
      <label class="campo"><span>Validade MM/AA</span><input name="validade" [(ngModel)]="validade" (input)="mascarar()" inputmode="numeric" maxlength="5" /></label>
      <label class="campo"><span>Código de segurança</span><input name="cvv" type="password" [(ngModel)]="cvv" inputmode="numeric" maxlength="4" /></label>
      <p class="erro" role="alert">{{ erro() }}</p>
      <button class="botao verde" type="submit">Salvar cartão</button>
    </form>`,
})
export class FormCartaoComponent {
  @Output() salvo = new EventEmitter<string>();
  private conta = inject(ContaService);
  erro = signal('');
  apelido = '';
  titular = '';
  numero = '';
  validade = '';
  cvv = '';

  mascarar(): void {
    const d = soDigitos(this.validade).slice(0, 4);
    this.validade = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  }

  salvar(): void {
    const n = soDigitos(this.numero);
    if (!this.titular.trim()) return this.erro.set('Informe o nome como está no cartão.');
    if (n.length < 13 || n.length > 19) return this.erro.set('Número de cartão inválido.');
    if (!validadeValida(this.validade)) return this.erro.set('Validade inválida ou vencida.');
    if (!/^\d{3,4}$/.test(this.cvv)) return this.erro.set('Código de segurança inválido.');
    const id = this.conta.addCartao({
      apelido: this.apelido.trim() || 'Meu cartão',
      titular: this.titular.trim(),
      final: n.slice(-4),
      validade: this.validade,
    });
    this.numero = this.cvv = '';
    this.salvo.emit(id);
  }
}

@Component({
  selector: 'app-form-endereco',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="salvar()" novalidate>
      <label class="campo"><span>Quem vai receber</span><input name="nome" [(ngModel)]="e.nome" maxlength="80" autocomplete="name" /></label>
      <label class="campo"><span>WhatsApp com DDD</span><input name="telefone" [(ngModel)]="e.telefone" inputmode="tel" maxlength="20" autocomplete="tel" /></label>
      <label class="campo"><span>CEP</span><input name="cep" [(ngModel)]="e.cep" (input)="mascarar()" inputmode="numeric" maxlength="9" autocomplete="postal-code" /></label>
      <label class="campo"><span>Rua, avenida</span><input name="rua" [(ngModel)]="e.rua" autocomplete="address-line1" /></label>
      <label class="campo"><span>Número</span><input name="numero" [(ngModel)]="e.numero" /></label>
      <label class="campo"><span>Bairro</span><input name="bairro" [(ngModel)]="e.bairro" /></label>
      <label class="campo"><span>Cidade</span><input name="cidade" [(ngModel)]="e.cidade" autocomplete="address-level2" /></label>
      <label class="campo"><span>Estado (UF)</span><input name="estado" [(ngModel)]="e.estado" maxlength="2" autocomplete="address-level1" /></label>
      <label class="campo"><span>Ponto de referência (opcional)</span><input name="referencia" [(ngModel)]="e.referencia" /></label>
      <p class="erro" role="alert">{{ erro() }}</p>
      <button class="botao verde" type="submit">Salvar endereço</button>
    </form>`,
})
export class FormEnderecoComponent {
  @Output() salvo = new EventEmitter<string>();
  private conta = inject(ContaService);
  erro = signal('');
  e = { nome: '', telefone: '', cep: '', rua: '', numero: '', bairro: '', cidade: '', estado: '', referencia: '' };

  mascarar(): void {
    const d = soDigitos(this.e.cep).slice(0, 8);
    this.e.cep = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }

  async salvar(): Promise<void> {
    if (this.e.nome.trim().length < 2) return this.erro.set('Informe quem vai receber.');
    if (soDigitos(this.e.telefone).length < 10) return this.erro.set('Informe o telefone com DDD.');
    if (soDigitos(this.e.cep).length !== 8) return this.erro.set('CEP inválido.');
    if (![this.e.rua, this.e.numero, this.e.bairro, this.e.cidade].every((v) => v.trim())) return this.erro.set('Preencha rua, número, bairro e cidade.');
    if (!/^[a-z]{2}$/i.test(this.e.estado)) return this.erro.set('Informe o estado com 2 letras.');
    try {
      this.salvo.emit(await this.conta.addEndereco({
        ...this.e,
        estado: this.e.estado.toUpperCase(),
        apelido: `Endereço ${this.conta.enderecos().length + 1}`,
      }));
    } catch (err) {
      this.erro.set((err as Error).message);
    }
  }
}
