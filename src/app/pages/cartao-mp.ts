import { AfterViewInit, Component, EventEmitter, Input, OnDestroy, Output, signal } from '@angular/core';
import { LOJA } from '../core/loja';

declare global {
  interface Window { MercadoPago?: new (chave: string, opcoes?: object) => any; }
}

const SDK = 'https://sdk.mercadopago.com/js/v2';

function carregarSdk(): Promise<void> {
  if (window.MercadoPago) return Promise.resolve();
  return new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = SDK;
    s.onload = () => ok();
    s.onerror = () => { s.remove(); falha(new Error('sdk')); };
    document.head.appendChild(s);
  });
}

/** Mercado Pago's card form. Card data goes straight to them; we only receive a one-use token. */
@Component({
  selector: 'app-cartao-mp',
  standalone: true,
  template: `
    @if (estado() === 'carregando') { <p class="vazio">Carregando o formulário do cartão…</p> }
    @if (estado() === 'falha') { <p class="erro" role="alert">Não foi possível abrir o pagamento com cartão. Recarregue a página ou pague com Pix.</p> }
    <div id="cartao-mp"></div>`,
})
export class CartaoMpComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) valor = 0;
  @Input({ required: true }) pagar!: (dados: unknown) => Promise<void>;
  estado = signal<'carregando' | 'pronto' | 'falha'>('carregando');
  private brick?: { unmount(): void };
  private fechado = false;

  async ngAfterViewInit(): Promise<void> {
    try {
      await carregarSdk();
      if (this.fechado) return;
      const mp = new window.MercadoPago!(LOJA.mpPublicKey, { locale: 'pt-BR' });
      this.brick = await mp.bricks().create('cardPayment', 'cartao-mp', {
        initialization: { amount: this.valor },
        customization: { paymentMethods: { maxInstallments: 6 } },
        callbacks: {
          onReady: () => this.estado.set('pronto'),
          onSubmit: (dados: unknown) => this.pagar(dados),
          onError: (e: unknown) => console.error(e),
        },
      });
      if (this.fechado) this.brick?.unmount();
    } catch {
      this.estado.set('falha');
    }
  }

  ngOnDestroy(): void {
    this.fechado = true;
    this.brick?.unmount();
  }
}
