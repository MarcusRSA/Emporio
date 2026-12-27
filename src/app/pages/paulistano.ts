import { Component } from '@angular/core';
import { db } from '../core/backend';
import { LOJA } from '../core/loja';
import { IconeComponent } from '../shared/ui';

@Component({
  selector: 'app-paulistano',
  standalone: true,
  imports: [IconeComponent],
  template: `
    <section class="pagina estreita">
      <div class="quadro">
        <p><img src="assets/img/logo-completo.png" [alt]="loja.nome" />{{ loja.nome }} - {{ loja.descricao }}.</p>
        <p><app-icone nome="casa" />Estamos localizados em {{ loja.cidade }}.</p>
        <p><app-icone nome="telefone" /><a [href]="'tel:' + loja.telefone">{{ loja.telefone }}</a></p>
        @if (loja.email) { <p><app-icone nome="email" /><a [href]="'mailto:' + loja.email">{{ loja.email }}</a></p> }
      </div>
      <div class="alerta"><app-icone nome="alerta" /><p><b>Alerta!</b>Os queijos são entregues apenas na área de entrega da loja.</p></div>
      <h2>Termos de compra</h2>
      <p>Fotos ilustrativas. Compras podem ser canceladas em caso de suspeita de fraude. O valor total da sua compra poderá ser alterado para mais ou menos por conta dos produtos de peso variável.</p>
      <p>Preços, ofertas e condições exclusivas para internet e válidas durante o dia de hoje, podendo sofrer alteração sem prévia notificação. Em caso de divergência de valores no site, o valor válido é o do carrinho de compras.</p>
      <p>Venda sujeita à disponibilidade de estoque no dia da entrega. No caso de faltar algum produto, este não será entregue e o valor correspondente não será cobrado.</p>
      <p><b>Proibida a venda de bebidas alcoólicas para menores de 18 anos. Beba com moderação.</b></p>
      @if (demo) { <p class="demo">Projeto acadêmico de demonstração: nenhuma venda ou cobrança é realizada.</p> }
    </section>`,
})
export class PaulistanoComponent {
  loja = LOJA;
  demo = !db;
}
