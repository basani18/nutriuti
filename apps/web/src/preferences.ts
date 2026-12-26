import { z } from 'zod';
export const preferenciasSchema=z.object({tema:z.enum(['sistema','claro','escuro']).default('sistema'),texto:z.enum(['padrao','ampliado']).default('padrao'),densidade:z.enum(['confortavel','compacta']).default('confortavel'),movimento:z.enum(['sistema','reduzido']).default('sistema')});
export type Preferencias=z.infer<typeof preferenciasSchema>;
export const chavePreferencias='nutriuti.preferencias.v1';
export const preferenciasPadrao:Preferencias={tema:'sistema',texto:'padrao',densidade:'confortavel',movimento:'sistema'};
export function lerPreferencias(raw:string | null):Preferencias {
  try { const resultado=preferenciasSchema.safeParse(raw ? JSON.parse(raw) : {});return resultado.success ? resultado.data : {...preferenciasPadrao}; }
  catch { return {...preferenciasPadrao}; }
}
export const temaEfetivo=(tema:Preferencias['tema'],sistemaEscuro:boolean):'claro'|'escuro'=>tema === 'sistema' ? sistemaEscuro ? 'escuro' : 'claro' : tema;
