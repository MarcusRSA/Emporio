import { LOJA } from './loja';

export const calcularFrete = (subtotal: number) => (subtotal >= LOJA.freteGratisAcima ? 0 : LOJA.frete);

export const soDigitos = (s: string) => s.replace(/\D/g, '');

/** Is the CEP inside the store's cheese delivery area? (Greater São Paulo by default.) */
export function cepNaArea(cep: string): boolean {
  const d = soDigitos(cep);
  return d.length === 8 && d >= LOJA.cepInicial && d <= LOJA.cepFinal;
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

export function validadeValida(v: string, hoje = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const mes = Number(m[1]);
  if (mes < 1 || mes > 12) return false;
  return new Date(2000 + Number(m[2]), mes, 1) > hoje;
}

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem('ep.' + chave);
    return v === null ? padrao : (JSON.parse(v) as T);
  } catch {
    return padrao;
  }
}

export function gravar(chave: string, valor: unknown): void {
  localStorage.setItem('ep.' + chave, JSON.stringify(valor));
}
