import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AvisoService {
  readonly texto = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  mostrar(texto: string): void {
    this.texto.set(texto);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.texto.set(''), 3500);
  }
}
