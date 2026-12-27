import { TestBed } from '@angular/core/testing';
import { buscar } from './catalogo';
import { CestaService } from './cesta.service';
import { CheckoutService } from './checkout.service';
import { ContaService } from './conta.service';
import { LOJA } from './loja';
import { calcularFrete, cepNaArea, validadeValida } from './util';

describe('regras da loja', () => {
  beforeEach(() => localStorage.clear());

  const endereco = (cep: string) => ({ apelido: 'Casa', nome: 'Pessoa', telefone: '11999999999', cep, rua: 'Rua A', numero: '1', bairro: 'B', cidade: 'C', estado: 'SP' });

  it('aceita só CEP da Grande São Paulo para queijos', () => {
    expect(cepNaArea('04077-000')).toBeTrue();
    expect(cepNaArea('13010-000')).toBeFalse();
  });

  it('rejeita cartão vencido', () => {
    expect(validadeValida('12/20', new Date(2026, 0, 1))).toBeFalse();
    expect(validadeValida('01/26', new Date(2026, 0, 15))).toBeTrue();
  });

  it('cobra frete só abaixo do mínimo', () => {
    expect(calcularFrete(499)).toBe(LOJA.frete);
    expect(calcularFrete(500)).toBe(0);
  });

  it('busca ignorando acentos', () => {
    expect(buscar('pera').length).toBeGreaterThan(0);
  });

  it('soma a cesta e fecha o pedido com frete', async () => {
    const cesta = TestBed.inject(CestaService);
    const conta = TestBed.inject(ContaService);
    const checkout = TestBed.inject(CheckoutService);
    cesta.adicionar('brie-alemao');
    cesta.adicionar('brie-alemao');
    cesta.adicionar('paz-en-el-cielo');
    expect(cesta.subtotal()).toBe(770);

    checkout.metodo.set('pix');
    checkout.enderecoId.set(await conta.addEndereco(endereco('13010-000')));
    expect(await checkout.confirmar()).toBeNull();

    checkout.enderecoId.set(await conta.addEndereco(endereco('04077-000')));
    expect((await checkout.confirmar())?.total).toBe(770); // above the free-shipping threshold
    expect(cesta.quantidade()).toBe(0);
  });

  it('só entra com a senha certa', async () => {
    const conta = TestBed.inject(ContaService);
    await conta.cadastrar('a@b.com', 'senha-segura');
    conta.sair();
    expect(await conta.entrar('a@b.com', 'errada123')).toBeTruthy();
    expect(await conta.entrar('A@B.com', 'senha-segura')).toBeNull();
  });
});
