/** Store identity and delivery rules. With a database configured, these come from the `loja` table. */
export const LOJA = {
  nome: 'Empório Paulistano',
  descricao: 'Queijos e vinhos selecionados',
  telefone: '(11) 97450-3740',
  email: 'Paulistano.SP@gmail.com',
  cidade: 'Moema, São Paulo',
  chavePix: '',
  /** Mercado Pago public key; card payment is offered only when set. */
  mpPublicKey: '',
  frete: 20,
  freteGratisAcima: 500,
  cepInicial: '01000000',
  cepFinal: '09999999',
};
export type Loja = typeof LOJA;
