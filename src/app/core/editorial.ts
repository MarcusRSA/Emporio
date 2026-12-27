/** Editorial content that helps the shopper choose: photos, tasting notes and pairings. */
import { PRODUTOS, porId } from './catalogo';
import { Produto } from './models';

const FOTO_POR_ID: Record<string, string> = {
  'brie-alemao': 'brie', 'seulement': 'bufala', 'tempere': 'bufala', 'mussarela-bufala': 'bufala', 'minas-bufala': 'bufala',
  'fermentado-2-anos': 'maturado', 'parmesao-zero-lactose': 'maturado', 'reune-11': 'maturado', 'minas-zero-lactose': 'bufala',
  'mussarela-argentina': 'fatiados', 'cheddar-ingles': 'fatiados', 'mussarela-cabra-ralada': 'fatiados',
  'emmental-argentino': 'emmental', 'gouda': 'emmental',
  'tinto-dragao': 'premium', 'luiz-argenta': 'premium', 'chateau-durfort': 'premium',
  'doce-leite-cabra': 'docedeleite', 'doce-queijo': 'docedeleite',
  'vodka-rose': 'gin', 'kit-gin': 'gin', 'sheridan': 'licor', 'licor-chocolate': 'licor',
  'jack-daniels': 'whisky', 'southern-comfort': 'whisky',
  'tacas-cristal': 'tacas', 'kit-aco': 'sacarolha', 'suporte-garrafa': 'sacarolha',
  'tabua-kit': 'tabua', 'faca-inox': 'tabua', 'kit-facas': 'tabua',
};

export function nomeFoto(p: Produto): string {
  return FOTO_POR_ID[p.id]
    ?? (p.categoria === 'kits' ? 'kit' : p.categoria === 'doces' ? 'geleia' : p.grupo === 'Rosé' ? 'rose' : 'tinto');
}

/**
 * Photos available in src/assets/fotos. To add one, save it there as <name>.jpg and list the name here:
 * every product and banner that uses it picks it up. Missing ones fall back to the illustration.
 */
const FOTOS = new Set(['hero', 'brie', 'bufala', 'emmental', 'fatiados', 'maturado', 'tinto']);

const imagem = (nome: string, ilustracao: string) => (FOTOS.has(nome) ? `assets/fotos/${nome}.jpg` : `assets/img/${ilustracao}.svg`);

export const foto = (p: Produto) => imagem(nomeFoto(p), `p/${p.id}`);

/** Banners and collection tiles. */
export const cena = (nome: string) => imagem(nome, `p/${SUBSTITUTO[nome]}`);
const SUBSTITUTO: Record<string, string> = {
  premium: 'tinto-dragao', kit: 'luiz-argenta', adega: 'kit-expedicion', geleia: 'geleia-syrah', whisky: 'jack-daniels', tabua: 'tabua-kit',
};

const NOTAS: Record<string, { nota: string; servir: string; harmoniza: string }> = {
  'Fatiado e ralado': { nota: 'Prático para o dia a dia, com textura macia e sabor equilibrado.', servir: 'Retire da geladeira 20 minutos antes.', harmoniza: 'Vinhos brancos leves e tintos jovens.' },
  'Fracionado': { nota: 'Cortado em porções, ideal para montar a tábua.', servir: 'Sirva em temperatura ambiente para liberar os aromas.', harmoniza: 'Tintos de taninos macios, frutas e castanhas.' },
  'Leite de búfala': { nota: 'Cremoso e delicado, com frescor lácteo característico.', servir: 'Sirva fresco, com um fio de azeite.', harmoniza: 'Rosés secos e brancos frescos.' },
  'Zero lactose': { nota: 'Todo o sabor do queijo, sem lactose.', servir: 'Sirva em temperatura ambiente.', harmoniza: 'Vinhos brancos e espumantes.' },
  'Suaves': { nota: 'Tinto de perfil macio, fácil de gostar.', servir: 'Entre 15 e 17 °C.', harmoniza: 'Queijos de massa mole e embutidos.' },
  'Secos': { nota: 'Encorpado, com final persistente.', servir: 'Entre 16 e 18 °C, depois de respirar.', harmoniza: 'Queijos curados e carnes.' },
  'Rosé': { nota: 'Leve, fresco e frutado.', servir: 'Gelado, entre 8 e 10 °C.', harmoniza: 'Queijos frescos, saladas e frutos do mar.' },
  'Kits': { nota: 'Seleção pronta para presentear ou receber bem.', servir: 'Cada rótulo na sua temperatura ideal.', harmoniza: 'Uma tábua de queijos variados.' },
  'Geleias': { nota: 'Doçura de uva que contrasta com o sal do queijo.', servir: 'Ao lado do queijo, em pequenas porções.', harmoniza: 'Brie, gouda e queijos curados.' },
  'Doces': { nota: 'Clássicos de sobremesa para acompanhar a mesa.', servir: 'Em temperatura ambiente.', harmoniza: 'Queijos frescos e vinhos doces.' },
};

export function notas(p: Produto) {
  if (p.categoria === 'vinhos' && p.grupo === 'Doces')
    return { nota: 'Aromático e adocicado, para fechar a refeição.', servir: 'Entre 12 e 14 °C.', harmoniza: 'Queijos intensos e sobremesas.' };
  return NOTAS[p.grupo] ?? { nota: 'Escolhido para completar a sua mesa.', servir: '', harmoniza: '' };
}

export interface Harmonizacao { titulo: string; texto: string; ids: string[]; }

export const HARMONIZACOES: Harmonizacao[] = [
  { titulo: 'Noite francesa', texto: 'Brie cremoso, tinto seco e um toque de geleia.', ids: ['brie-alemao', 'chateau-baret', 'geleia-syrah'] },
  { titulo: 'Fim de tarde', texto: 'Búfala fresca com um rosé bem gelado.', ids: ['mussarela-bufala', 'zanotto'] },
  { titulo: 'Para celebrar', texto: 'Emmental, um bom português e doce de leite de cabra.', ids: ['emmental-argentino', 'monte-das-talhas', 'doce-leite-cabra'] },
];

export const itensDe = (h: Harmonizacao) => h.ids.map((id) => porId(id)!);

/** "Goes well with": cheese suggests wine and jam, wine suggests cheese, the rest suggests best sellers. */
export function sugestoes(p: Produto, limite = 4): Produto[] {
  const quer = p.categoria === 'queijos' ? ['vinhos', 'doces'] : p.categoria === 'vinhos' || p.categoria === 'kits' ? ['queijos', 'acessorios'] : ['vinhos', 'queijos'];
  const grupos = quer.map((c) => PRODUTOS.filter((x) => x.categoria === c && !x.premium && x.id !== p.id).sort((a, b) => Number(!!b.maisPedido) - Number(!!a.maisPedido)));
  const res: Produto[] = [];
  for (let i = 0; res.length < limite && i < 20; i++) for (const g of grupos) if (g[i] && res.length < limite) res.push(g[i]);
  return res;
}
