export type Sexo = 'M' | 'F';
export interface Dados { peso: number; altura: number; idade: number; sexo: Sexo }
export const faixas = { peso: [25, 350], altura: [120, 230], idade: [18, 120] } as const;
export function validar(d: Dados): string[] {
  const erros = (Object.keys(faixas) as (keyof typeof faixas)[])
    .filter((k) => !Number.isFinite(d[k]) || !(d[k] >= faixas[k][0] && d[k] <= faixas[k][1]))
    .map((k) => `Informe ${k} entre ${faixas[k][0]} e ${faixas[k][1]}.`);
  if (d.sexo !== 'M' && d.sexo !== 'F') erros.push('Informe sexo válido para a equação.');
  return erros;
}
export const imc = (d: Pick<Dados, 'peso' | 'altura'>) => d.peso / (d.altura / 100) ** 2;
export const mifflin = (d: Dados) => 10 * d.peso + 6.25 * d.altura - 5 * d.idade + (d.sexo === 'M' ? 5 : -161);
export const vig = (glicoseG: number, peso: number) => (glicoseG * 1000) / (peso * 1440);
export const enteral = (metaKcal: number, densidade: number, horas: number) => {
  const volume = metaKcal >= 0 && densidade > 0 && horas > 0 && horas <= 24 ? metaKcal / densidade : NaN;
  return { volume, vazao: volume / horas };
};
/** Aceita vírgula OU ponto decimal, sem separador de milhar. */
export function numero(s: string): number {
  const t = s.trim();
  return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(t) ? Number(t.replace(',', '.')) : NaN;
}
export const entre = (x: number, min: number, max: number) => Number.isFinite(x) && x >= min && x <= max;
