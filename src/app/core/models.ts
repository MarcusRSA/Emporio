export type Categoria = 'queijos' | 'vinhos' | 'doces' | 'destilados' | 'acessorios' | 'kits';
export type Unidade = 'un' | 'kg';

export interface Produto {
  id: string;
  nome: string;
  categoria: Categoria;
  grupo: string;
  preco: number;
  precoAntigo?: number;
  unidade: Unidade;
  pais?: string;
  premium?: boolean;
  maisPedido?: boolean;
  zeroLactose?: boolean;
}

export interface ItemCesta { id: string; qtd: number; }

export interface Endereco {
  id: string;
  apelido: string;
  cep: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  referencia?: string;
}

/** Only non-sensitive card data is ever kept: no full number, no security code. */
export interface Cartao {
  id: string;
  apelido: string;
  titular: string;
  final: string;
  validade: string;
}

export interface Pedido {
  id: string;
  criadoEm: string;
  entregaPrevista: string;
  itens: { id: string; nome: string; qtd: number; unidade: Unidade; preco: number }[];
  total: number;
  pagamento: string;
  endereco: string;
}
