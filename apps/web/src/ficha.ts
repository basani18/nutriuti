import { vazio, nutriVazio, type Form } from '@nutriuti/calc';

/** O histórico antropométrico e o plano permanecem visíveis; aferições pontuais são renovadas. */
export const novaFicha = (f:Form,data:string):Form => ({...f,...nutriVazio(),pesoHabitual:'',mesesPerda:'',risco:'',glimFenotipo:'',glimEtiologia:'',evidencia:'',data,dia:'',fechado:'',infundido:'',modulo:'',moduloKcal:'',propVolume:'',glicoseReal:'',oralKcal:'',oralProt:'',pnKcal:'',pnProt:'',pausa:'',fosBase:'',fosAtual:'',kBase:'',kAtual:'',mgBase:'',mgAtual:'',diasRealimentacao:'',creat:'',renal:'',renalPotassio:'',renalSodio:'',renalColeta:'',glicemiaValor:'',glicemiaColeta:'',glicemiaEstado:'',conduta:''});
export function temDadosNaFicha(f:Form) {
  const padrao=vazio();
  return (Object.keys(padrao) as (keyof Form)[]).some(k=>k!=='data' && f[k]!==padrao[k]);
}
