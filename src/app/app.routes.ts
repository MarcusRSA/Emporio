import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { ContaService } from './core/conta.service';
import { AcessoComponent, BemVindoComponent } from './pages/acesso';
import { BuscaComponent, CatalogoComponent, CategoriaComponent, ColecaoComponent, InicioComponent, ProdutoComponent } from './pages/loja';
import { CarrinhoComponent, ConfirmacaoComponent, EnderecoEntregaComponent, PagamentoCartaoComponent, PagamentoComponent, PedidoFeitoComponent } from './pages/compra';
import { CartoesComponent, EnderecosComponent, NovoCartaoComponent, NovoEnderecoComponent, PedidosComponent, PerfilComponent } from './pages/perfil';
import { PaulistanoComponent } from './pages/paulistano';

const t = (s: string) => `${s} · Empório Paulistano`;

export const routes: Routes = [
  { path: '', component: BemVindoComponent, title: 'Empório Paulistano · Queijos e Vinhos' },
  { path: 'entrar', component: AcessoComponent, data: { modo: 'entrar' }, title: t('Entrar') },
  { path: 'cadastro', component: AcessoComponent, data: { modo: 'cadastro' }, title: t('Cadastro') },
  { path: 'inicio', component: InicioComponent, title: t('Destaque') },
  { path: 'catalogo', component: CatalogoComponent, title: t('Catálogo') },
  { path: 'catalogo/:categoria', component: CategoriaComponent, title: t('Catálogo') },
  { path: 'colecao/:tipo', component: ColecaoComponent, title: t('Coleção') },
  { path: 'produto/:id', component: ProdutoComponent, title: t('Produto') },
  { path: 'busca', component: BuscaComponent, title: t('Busca') },
  { path: 'carrinho', component: CarrinhoComponent, title: t('Carrinho') },
  { path: 'pagamento', component: PagamentoComponent, title: t('Pagamento') },
  { path: 'pagamento/cartao', component: PagamentoCartaoComponent, title: t('Cartão') },
  { path: 'entrega', component: EnderecoEntregaComponent, title: t('Endereço') },
  { path: 'confirmacao', component: ConfirmacaoComponent, title: t('Confirmar compra') },
  { path: 'pedido-feito', component: PedidoFeitoComponent, title: t('Pedido feito') },
  { path: 'perfil', component: PerfilComponent, title: t('Perfil') },
  { path: 'perfil/pedidos', component: PedidosComponent, title: t('Seus pedidos') },
  { path: 'perfil/cartoes', component: CartoesComponent, title: t('Seus cartões') },
  { path: 'perfil/cartoes/novo', component: NovoCartaoComponent, title: t('Adicionar cartão') },
  { path: 'perfil/enderecos', component: EnderecosComponent, title: t('Seus endereços') },
  { path: 'perfil/enderecos/novo', component: NovoEnderecoComponent, title: t('Adicionar endereço') },
  { path: 'paulistano', component: PaulistanoComponent, title: t('Paulistano') },
  {
    path: 'admin',
    title: t('Painel'),
    // Convenience only: the database refuses everything to non-admins anyway.
    canActivate: [() => inject(ContaService).ehAdmin() || inject(Router).parseUrl('/entrar')],
    loadComponent: () => import('./pages/admin').then((m) => m.AdminComponent),
  },
  { path: '**', redirectTo: 'inicio' },
];
