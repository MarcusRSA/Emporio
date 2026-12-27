import { APP_INITIALIZER, ApplicationConfig, Injector, LOCALE_ID, inject, isDevMode } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AvisoService } from './core/aviso.service';
import { carregarLoja, conectar } from './core/backend';
import { ContaService } from './core/conta.service';

/** Connects (when configured) and loads the store before the first screen. */
function iniciar() {
  const injector = inject(Injector);
  return async () => {
    await conectar();
    // ContaService is created only now, so it knows whether there is a database.
    const carregou = await carregarLoja().catch(() => false);
    await injector.get(ContaService).restaurar().catch(() => undefined);
    if (!carregou) injector.get(AvisoService).mostrar('Não foi possível carregar a loja. Verifique a conexão.');
  };
}

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: APP_INITIALIZER, useFactory: iniciar, multi: true },
  ],
};
