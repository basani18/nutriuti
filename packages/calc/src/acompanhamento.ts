import { numero } from './core';
import { estimativaCamposVazios, type EntradaEstimativa, metodosPesoEstimado, metodosAlturaEstimada } from './estimativas';

export const camposEstimativas = ['pesoEstimativa','alturaEstimativa','edemaGrau'] as const;
export const grausEdema = {'2':'1+ · 2 mm','4':'2+ · 4 mm','6':'3+ · 6 mm','8':'4+ · 8 mm'} as const;
export const camposAcompanhamento = ['aguaFora','renalPotassio','renalSodio','renalColeta','antropometria','glicemiaValor','glicemiaColeta','glicemiaEstado',...camposEstimativas] as const;
export type CampoAcompanhamento = typeof camposAcompanhamento[number];
export const acompanhamentoVazio = () => Object.fromEntries(camposAcompanhamento.map(k=>[k,''])) as Record<CampoAcompanhamento,string>;
export const periodosAntropometria = { '24h':'24 horas', '48h':'48 horas', semanal:'Semanal · a cada 7 dias' } as const;
export const estadosGlicemia = { hipo:'Hipoglicêmico', normo:'Normoglicêmico', hiper:'Hiperglicêmico' } as const;
export interface MedidaAntropometrica extends EntradaEstimativa { periodo:keyof typeof periodosAntropometria; observacoes:string }
export const medidaAntropometricaVazia = (periodo:MedidaAntropometrica['periodo']='semanal'):MedidaAntropometrica => ({periodo,dataHora:'',aj:'',cb:'',cp:'',lado:'',edema:'',observacoes:'',...estimativaCamposVazios()});
const esquemaAntro = ['periodo','dataHora','aj','cb','cp','lado','edema','observacoes'];
function lerLista<T>(raw:string, keys:readonly string[], max:number):{itens:T[];erro:string} {
  if (!raw) return {itens:[],erro:''};
  try {
    if (raw.length>120000) throw new Error();
    const x:unknown=JSON.parse(raw);
    if (!Array.isArray(x) || x.length>max || x.some(item=>!item || typeof item!=='object' || Array.isArray(item) || ![keys,[...keys,...Object.keys(estimativaCamposVazios())]].some(esquema=>Object.keys(item).length===esquema.length && esquema.every(k=>typeof item[k]==='string' && item[k].length<=(k==='observacoes'?300:40))))) throw new Error();
    return {itens:x.map(item=>({...estimativaCamposVazios(),...item})) as T[],erro:''};
  } catch { return {itens:[],erro:'Lista inválida ou acima do limite. Preserve o registro original e revise os dados.'}; }
}
export const lerAntropometria = (raw:string) => {
  const r=lerLista<MedidaAntropometrica>(raw,esquemaAntro,104);
  if (!r.erro && r.itens.length && (r.itens.length<3 || r.itens[0].periodo!=='24h' || r.itens[1].periodo!=='48h' || r.itens.slice(2).some(m=>m.periodo!=='semanal'))) return {itens:[] as MedidaAntropometrica[],erro:'Antropometria: preserve os períodos de 24 h, 48 h e os registros semanais.'};
  return r;
};
/** Calendário local: não converte a medida para UTC nem aceita normalização de datas impossíveis. */
export function dataHoraClinicaValida(s:string, dataReferencia:string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) || s.slice(0,10)>dataReferencia) return false;
  const [ano,mes,dia,hora,minuto]=s.split(/[-T:]/).map(Number);
  const d=new Date(ano,mes-1,dia,hora,minuto);
  return d.getFullYear()===ano && d.getMonth()===mes-1 && d.getDate()===dia && d.getHours()===hora && d.getMinutes()===minuto;
}
/** ADA 2026, seção 16: alerta de hipoglicemia; não calcula insulina nem define meta. */
export function alertaHipoglicemia(valor:number):string {
  return !Number.isFinite(valor) || valor<=0 || valor>=70 ? '' : valor<54
    ? 'Glicemia <54 mg/dL: hipoglicemia nível 2. Requer intervenção imediata pela equipe conforme protocolo institucional.'
    : 'Glicemia <70 mg/dL: hipoglicemia. Acione a equipe e siga o protocolo institucional prontamente.';
}
export function avaliarAcompanhamento(f:Record<CampoAcompanhamento,string> & {data:string;edema?:string}) {
  const problemas:Partial<Record<CampoAcompanhamento,string>>={}, alertas:string[]=[];
  const erro=(k:CampoAcompanhamento,msg:string)=>{if(!problemas[k])problemas[k]=msg;};
  const positivo=(s:string, zero=false)=>{const n=numero(s);return Number.isFinite(n) && (zero?n>=0:n>0);};
  if(f.edemaGrau && (!Object.hasOwn(grausEdema,f.edemaGrau) || f.edema!=='sim'))erro('edemaGrau','Grau de edema: selecione 2, 4, 6 ou 8 mm somente quando houver retenção líquida/edema.');
  for (const k of ['aguaFora','renalPotassio','renalSodio','glicemiaValor'] as const) {
    if (f[k] && !positivo(f[k],k==='aguaFora')) erro(k, k==='aguaFora'?'Água fora da fórmula: informe zero ou um volume positivo em mL/24 h.':'Informe um número positivo, sem separador de milhar.');
  }
  if(f.renalColeta && !dataHoraClinicaValida(f.renalColeta,f.data)) erro('renalColeta','Coleta renal: data/hora válida, até a data de referência.');
  if(f.glicemiaEstado && !Object.hasOwn(estadosGlicemia,f.glicemiaEstado)) erro('glicemiaEstado','Confira a classificação clínica da glicemia.');
  if(f.glicemiaColeta && !dataHoraClinicaValida(f.glicemiaColeta,f.data)) erro('glicemiaColeta','Destro: data/hora válida, até a data de referência.');
  const antro=lerAntropometria(f.antropometria);
  if(antro.erro)erro('antropometria',antro.erro);
  const medidas=antro.itens.filter(m=>Object.entries(m).some(([k,v])=>k!=='periodo' && v!==''));
  for(const [i,m] of antro.itens.entries()) {
    const nome=`Antropometria ${i+1}`;
    if(!Object.hasOwn(periodosAntropometria,m.periodo) || !['','direito','esquerdo','bilateral'].includes(m.lado) || !['','sim','nao'].includes(m.edema)) erro('antropometria',`${nome}: confira período, lado e edema.`);
    if(!medidas.includes(m))continue;
    if(!dataHoraClinicaValida(m.dataHora,f.data))erro('antropometria',`${nome}: informe data/hora válida, até a data de referência.`);
    for(const k of ['aj','cb','cp','ca','me'] as const)if(m[k] && !positivo(m[k]))erro('antropometria',`${nome}: ${k.toUpperCase()} deve ser um valor positivo em cm.`);
    if(m.idadeEstimativa && (!Number.isInteger(numero(m.idadeEstimativa)) || numero(m.idadeEstimativa)<18 || numero(m.idadeEstimativa)>120))erro('antropometria',`${nome}: idade da aferição entre 18 e 120 anos completos.`);
    if(!['','M','F'].includes(m.sexoEstimativa) || !['','sim','nao'].includes(m.restricoesEstimativa) || !['','sim'].includes(m.estimativaConferida) || (m.metodoPeso && !Object.hasOwn(metodosPesoEstimado,m.metodoPeso)) || (m.metodoAltura && !Object.hasOwn(metodosAlturaEstimada,m.metodoAltura)))erro('antropometria',`${nome}: revise sexo, método e confirmações da estimativa.`);
  }
  const glicemia=positivo(f.glicemiaValor)?numero(f.glicemiaValor):NaN;
  const alertaGlicemia=alertaHipoglicemia(glicemia);
  if(alertaGlicemia)alertas.push(alertaGlicemia);
  return {problemas,alertas,medidas,glicemia,
    aguaFora:positivo(f.aguaFora,true)?numero(f.aguaFora):NaN,
    renalPotassio:positivo(f.renalPotassio)?numero(f.renalPotassio):NaN,
    renalSodio:positivo(f.renalSodio)?numero(f.renalSodio):NaN,
  };
}
