import { Categoria, Produto, Unidade } from './models';

type Extra = Partial<Produto>;
const p = (id: string, nome: string, categoria: Categoria, grupo: string, preco: number, unidade: Unidade = 'un', extra: Extra = {}): Produto =>
  ({ id, nome, categoria, grupo, preco, unidade, ...extra });

export const PRODUTOS: Produto[] = [
  // Queijos
  p('mussarela-argentina', 'Queijo Mussarela da Argentina', 'queijos', 'Fatiado e ralado', 70, 'kg', { pais: 'argentina' }),
  p('cheddar-ingles', 'Queijo Cheddar Inglês fatiado', 'queijos', 'Fatiado e ralado', 110, 'kg'),
  p('mussarela-cabra-ralada', 'Mussarela de cabra ralada', 'queijos', 'Fatiado e ralado', 80, 'kg'),
  p('emmental-argentino', 'Queijo Emmental Argentino', 'queijos', 'Fracionado', 90, 'un', { pais: 'argentina', maisPedido: true }),
  p('brie-alemao', 'Queijo Brie Alemão', 'queijos', 'Fracionado', 110),
  p('gouda', 'Queijo Gouda', 'queijos', 'Fracionado', 80),
  p('fermentado-2-anos', 'Queijo fermentado há 2 anos', 'queijos', 'Leite de búfala', 200, 'kg'),
  p('mussarela-bufala', 'Mussarela de búfala', 'queijos', 'Leite de búfala', 150, 'kg', { pais: 'brasil' }),
  p('reune-11', 'Queijo Reúne 11', 'queijos', 'Leite de búfala', 229, 'kg'),
  p('minas-bufala', 'Queijo Minas', 'queijos', 'Leite de búfala', 160, 'kg', { pais: 'brasil' }),
  p('seulement', 'Queijo Seulement', 'queijos', 'Leite de búfala', 229, 'kg', { pais: 'franca' }),
  p('tempere', 'Queijo Tempéré', 'queijos', 'Leite de búfala', 229, 'kg', { pais: 'franca' }),
  p('minas-zero-lactose', 'Queijo Minas zero lactose', 'queijos', 'Zero lactose', 85, 'kg', { zeroLactose: true, pais: 'brasil' }),
  p('parmesao-zero-lactose', 'Parmesão zero lactose', 'queijos', 'Zero lactose', 140, 'kg', { zeroLactose: true, pais: 'italia' }),

  // Vinhos
  p('paz-en-el-cielo', 'Vinho Paz en el Cielo', 'vinhos', 'Suaves', 550, 'un', { pais: 'argentina' }),
  p('bodegas', 'Vinho Bodegas', 'vinhos', 'Suaves', 490, 'un', { pais: 'chile' }),
  p('amontillado', 'Vinho Amontillado', 'vinhos', 'Suaves', 299, 'un', { pais: 'espanha' }),
  p('chateau-baret', 'Vinho Château Baret Pessac-Léognan', 'vinhos', 'Secos', 900, 'un', { pais: 'franca' }),
  p('san-marzano', 'Vinho San Marzano', 'vinhos', 'Secos', 550, 'un', { pais: 'italia' }),
  p('monte-das-talhas', 'Monte das Talhas', 'vinhos', 'Secos', 300, 'un', { pais: 'portugal', maisPedido: true }),
  p('miolo', 'Miolo Seleção', 'vinhos', 'Secos', 329, 'un', { pais: 'brasil', maisPedido: true }),
  p('pera-doce', 'Vinho Pêra Doce', 'vinhos', 'Doces', 649, 'un', { pais: 'portugal' }),
  p('pera-doce-regional', 'Vinho Pêra Doce Regional', 'vinhos', 'Doces', 710, 'un', { pais: 'portugal' }),
  p('freixenet', 'Vinho Freixenet', 'vinhos', 'Rosé', 540, 'un', { pais: 'espanha' }),
  p('abanico', 'Vinho Abanico Espanhol', 'vinhos', 'Rosé', 750, 'un', { pais: 'espanha' }),
  p('trapiche-astica', 'Vinho Trapiche Astica', 'vinhos', 'Rosé', 429, 'un', { pais: 'argentina' }),
  p('wild', 'Vinho Wild', 'vinhos', 'Rosé', 460, 'un', { pais: 'franca' }),
  p('somm-rose', 'Vinho Somm Rosé', 'vinhos', 'Rosé', 229, 'un', { pais: 'italia' }),
  p('salton-lunae', 'Vinho Salton Lunae', 'vinhos', 'Rosé', 479, 'un', { pais: 'brasil' }),
  p('zanotto', 'Zanotto Rosé', 'vinhos', 'Rosé', 400, 'un', { pais: 'brasil', maisPedido: true }),
  p('tinto-dragao', 'Vinho tinto Dragão', 'vinhos', 'Secos', 9000, 'un', { pais: 'portugal', premium: true }),
  p('luiz-argenta', 'Vinho Luiz Argenta', 'vinhos', 'Secos', 3500, 'un', { pais: 'brasil', premium: true }),
  p('chateau-durfort', 'Vinho Château Durfort', 'vinhos', 'Secos', 1250, 'un', { pais: 'franca', precoAntigo: 2500 }),

  // Kits
  p('kit-tres-paises', 'Kit três países', 'kits', 'Kits', 760, 'un', { maisPedido: true }),
  p('kit-suave', 'Kit Suave', 'kits', 'Kits', 900),
  p('kit-deguste', 'Kit Deguste', 'kits', 'Kits', 3500),
  p('kit-expedicion', 'Kit Expedicion: três Lestruelle', 'kits', 'Kits', 4000, 'un', { pais: 'franca' }),
  p('kit-marche', 'Kit Marché: três vinhos suaves', 'kits', 'Kits', 3500),
  p('kit-carolina', 'Kit vinho seco Carolina + taça', 'kits', 'Kits', 2700, 'un', { pais: 'chile', precoAntigo: 4500 }),

  // Geleias e doces
  p('geleia-syrah', 'Geleia de uva Syrah', 'doces', 'Geleias', 120),
  p('geleia-carmenere', 'Geleia de uva Carménère', 'doces', 'Geleias', 290),
  p('geleia-pinot', 'Geleia de uva Pinot Noir', 'doces', 'Geleias', 80),
  p('doce-queijo', 'Doce de queijo', 'doces', 'Doces', 150),
  p('doce-leite-cabra', 'Doce de leite de cabra', 'doces', 'Doces', 310),
  p('sagu', 'Sagu de vinho', 'doces', 'Doces', 180),

  // Destilados
  p('vodka-rose', 'Vodka Rosé', 'destilados', 'Vodkas e licores', 229),
  p('licor-chocolate', 'Licor de chocolate sueco', 'destilados', 'Vodkas e licores', 670),
  p('sheridan', 'Sheridan', 'destilados', 'Vodkas e licores', 294),
  p('jack-daniels', 'Jack Daniel’s edição limitada', 'destilados', 'Whisky e gin', 350),
  p('kit-gin', 'Kit de Gin', 'destilados', 'Whisky e gin', 1100),
  p('southern-comfort', 'Whisky Southern Comfort', 'destilados', 'Whisky e gin', 80),

  // Acessórios
  p('tacas-cristal', '6 taças de cristal de 470 ml', 'acessorios', 'Para vinhos', 720),
  p('kit-aco', 'Kit de aço: saca-rolhas, abridor, tampa e dosador', 'acessorios', 'Para vinhos', 990),
  p('suporte-garrafa', 'Suporte para garrafa', 'acessorios', 'Para vinhos', 80),
  p('tabua-kit', 'Kit tábua e ferramentas de corte', 'acessorios', 'Para queijos', 150),
  p('faca-inox', 'Faca inox para queijo', 'acessorios', 'Para queijos', 310),
  p('kit-facas', 'Kit de facas com cabo de madeira', 'acessorios', 'Para queijos', 180),
];

export const CATEGORIAS: { id: Categoria; nome: string }[] = [
  { id: 'queijos', nome: 'Queijos' },
  { id: 'doces', nome: 'Geleias e doces' },
  { id: 'vinhos', nome: 'Vinhos' },
  { id: 'destilados', nome: 'Destilados' },
  { id: 'acessorios', nome: 'Acessórios' },
];

export const PAISES = [
  { id: 'franca', nome: 'França' },
  { id: 'italia', nome: 'Itália' },
  { id: 'portugal', nome: 'Portugal' },
  { id: 'espanha', nome: 'Espanha' },
  { id: 'argentina', nome: 'Argentina' },
  { id: 'chile', nome: 'Chile' },
  { id: 'brasil', nome: 'Brasil' },
];

export const porId = (id: string) => PRODUTOS.find((x) => x.id === id);

export const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function buscar(termo: string): Produto[] {
  const t = normalizar(termo.trim());
  if (!t) return [];
  return PRODUTOS.filter((x) => normalizar(`${x.nome} ${x.categoria} ${x.grupo}`).includes(t));
}
