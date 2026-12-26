import { avaliar, type Form } from './uti';
export interface Registro { id: string; em: string; dia: string; versao: string; f: Form }
export interface Paciente { id: string; registro: string; leito: string; historico: Registro[] }
/** Última revisão por data; reabrir balanço invalida a revisão anterior daquele dia. */
export function resumoHistorico(historico: Registro[]) {
  const ultimos = [...new Map(historico.map((x) => [x.dia, x])).values()].sort((a,b) => a.dia.localeCompare(b.dia));
  let kcal = 0, prot = 0, diasFechados = 0;
  const dias = ultimos.map((registro) => {
    const r = avaliar(registro.f);
    if (r.temOferta) { kcal += r.deficitKcal; prot += r.deficitProt; diasFechados++; }
    return { registro, resultado: r };
  });
  return { kcal, prot, diasFechados, diasAbertos: dias.length - diasFechados, dias };
}
