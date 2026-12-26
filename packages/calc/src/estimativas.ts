import { numero, faixas, type Sexo } from './core';
import { fontes } from './references';
import type { Form } from './uti';

export const metodosPesoEstimado = {
  'rabito2006-v': {id:'peso-estimado-rabito-2006-v',versao:'1',nome:'Rabito 2006 · equação V',fonte:fontes.rabito2006,expressao:'0,5759 × CB + 0,5263 × CA + 1,2452 × CP − 4,8689 × S − 32,9241'},
} as const;
export const metodosAlturaEstimada = {
  'rabito2006-vii': {id:'altura-estimada-rabito-2006-vii',versao:'1',nome:'Rabito 2006 · equação VII',fonte:fontes.rabito2006,expressao:'63,525 − 3,237 × S − 0,06904 × idade + 1,293 × meia envergadura'},
  chumlea1985: {id:'altura-estimada-chumlea-1985',versao:'1',nome:'Chumlea 1985 · AJ · 60–90 anos',fonte:fontes.chumlea1985,expressao:'Masculino: 64,19 − 0,04 × idade + 2,02 × AJ. Feminino: 84,88 − 0,24 × idade + 1,83 × AJ'},
} as const;
export const estimativaCamposVazios = () => ({ca:'',me:'',idadeEstimativa:'',sexoEstimativa:'',metodoPeso:'',metodoAltura:'',restricoesEstimativa:'',estimativaConferida:''});
export interface EntradaEstimativa {
  periodo:string;dataHora:string;aj:string;cb:string;cp:string;ca:string;me:string;lado:string;edema:string;
  idadeEstimativa:string;sexoEstimativa:string;metodoPeso:string;metodoAltura:string;restricoesEstimativa:string;estimativaConferida:string;
}
const camposOrigem = ['periodo','dataHora','aj','cb','cp','ca','me','lado','edema','idadeEstimativa','sexoEstimativa','metodoPeso','metodoAltura','restricoesEstimativa','estimativaConferida'] as const;
const sexoValido = (s:string):s is Sexo => s==='M' || s==='F';
const positivo = (n:number) => Number.isFinite(n) && n>0;
const idadeRabito = (n:number) => Number.isInteger(n) && n>18 && n<=120;
/** Rabito et al. 2006, tabela 2, V; medidas cm, S=1 masculino e S=2 feminino. */
export function pesoEstimadoRabito2006(cb:number,ca:number,cp:number,sexo:Sexo,idade:number) {
  if(![cb,ca,cp].every(positivo) || !sexoValido(sexo) || !idadeRabito(idade))return NaN;
  const p=0.5759*cb+0.5263*ca+1.2452*cp-4.8689*(sexo==='M'?1:2)-32.9241;
  return positivo(p)?p:NaN;
}
/** Rabito et al. 2006, tabela 2, VII; meia envergadura cm, idade anos. */
export function alturaEstimadaRabito2006(me:number,idade:number,sexo:Sexo) {
  if(!positivo(me) || !sexoValido(sexo) || !idadeRabito(idade))return NaN;
  const a=63.525-3.237*(sexo==='M'?1:2)-0.06904*idade+1.293*me;
  return positivo(a)?a:NaN;
}
/** Chumlea et al. 1985, 60–90 anos; transcrição conferida também nos métodos de Rabito 2006. */
export function alturaEstimadaChumlea1985(aj:number,idade:number,sexo:Sexo) {
  if(!positivo(aj) || !sexoValido(sexo) || !Number.isInteger(idade) || idade<60 || idade>90)return NaN;
  const a=sexo==='M'?64.19-0.04*idade+2.02*aj:84.88-0.24*idade+1.83*aj;
  return positivo(a)?a:NaN;
}
export type TipoEstimativa = 'peso' | 'altura';
type Metodo = typeof metodosPesoEstimado[keyof typeof metodosPesoEstimado] | typeof metodosAlturaEstimada[keyof typeof metodosAlturaEstimada];
export interface ResultadoEstimativa {metodo:Metodo | null;valor:number;pendencias:string[];podeAplicar:boolean}
export interface ContextoEstimativa {edema?:string;sexo?:string;data?:string}
export function avaliarEstimativas(m:EntradaEstimativa, contexto:ContextoEstimativa={}) {
  function calcular(tipo:TipoEstimativa):ResultadoEstimativa {
    const chave=tipo==='peso'?m.metodoPeso:m.metodoAltura;
    if(!chave)return {metodo:null,valor:NaN,pendencias:[],podeAplicar:false};
    const catalogo=tipo==='peso'?metodosPesoEstimado:metodosAlturaEstimada;
    const metodo=Object.hasOwn(catalogo,chave)?catalogo[chave as keyof typeof catalogo] as Metodo:undefined;
    if(!metodo)return {metodo:null,valor:NaN,pendencias:['Selecione um método conhecido.'],podeAplicar:false};
    const pendencias:string[]=[],idade=numero(m.idadeEstimativa);
    const rabito=chave.startsWith('rabito');
    if(!sexoValido(m.sexoEstimativa))pendencias.push('Informe o sexo para a equação nesta aferição.');
    const partes=m.dataHora.split(/[-T:]/).map(Number),[ano,mes,dia,hora,minuto]=partes;
    const data=new Date(ano,mes-1,dia,hora,minuto);
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(m.dataHora) || data.getFullYear()!==ano || data.getMonth()!==mes-1 || data.getDate()!==dia || data.getHours()!==hora || data.getMinutes()!==minuto || (contexto.data && m.dataHora.slice(0,10)>contexto.data))pendencias.push('Registre data/hora válida da aferição, até a data de referência.');
    if(!m.lado)pendencias.push('Registre o lado das medidas.');
    if(!Number.isInteger(idade) || idade<18 || idade>120)pendencias.push('Informe a idade na data da aferição, em anos completos.');
    else if(rabito && idade<=18)pendencias.push('Rabito 2006: amostra de adultos maiores de 18 anos.');
    else if(chave==='chumlea1985' && (idade<60 || idade>90))pendencias.push('Chumlea 1985 disponível apenas de 60 a 90 anos.');
    if(contexto.sexo && sexoValido(m.sexoEstimativa) && contexto.sexo!==m.sexoEstimativa)pendencias.push('O sexo da aferição difere do informado na ficha; revise antes de aplicar.');
    if(m.restricoesEstimativa!=='nao')pendencias.push(m.restricoesEstimativa==='sim'?'Há condição informada que impede aplicar o método.':'Revise as condições que impedem aplicar os métodos.');
    if(rabito) {
      if(m.lado!=='esquerdo')pendencias.push('Rabito: medidas do lado esquerdo, conforme o protocolo do estudo.');
      if(m.edema!=='nao' || contexto.edema==='sim')pendencias.push('Rabito: edema/ascite estavam entre as exclusões; confirme ausência de edema e revise a aplicabilidade.');
    }
    const campos=tipo==='peso'?(['cb','ca','cp'] as const):chave==='chumlea1985'?(['aj'] as const):(['me'] as const);
    for(const k of campos)if(!positivo(numero(m[k])))pendencias.push(`Informe ${k==='me'?'meia envergadura':k.toUpperCase()} em cm.`);
    if(m.estimativaConferida!=='sim')pendencias.push('Confirme a revisão da técnica e da aplicabilidade.');
    let valor=NaN;
    if(!pendencias.length) {
      valor=tipo==='peso'?pesoEstimadoRabito2006(numero(m.cb),numero(m.ca),numero(m.cp),m.sexoEstimativa as Sexo,idade)
        :chave==='chumlea1985'?alturaEstimadaChumlea1985(numero(m.aj),idade,m.sexoEstimativa as Sexo)
        :alturaEstimadaRabito2006(numero(m.me),idade,m.sexoEstimativa as Sexo);
      if(!Number.isFinite(valor))pendencias.push('A equação não produziu valor positivo válido; revise as entradas.');
    }
    const [min,max]=faixas[tipo];
    const podeAplicar=Number.isFinite(valor) && valor>=min && valor<=max;
    if(Number.isFinite(valor) && !podeAplicar)pendencias.push(`Resultado fora dos limites técnicos de entrada do app (${min}–${max} ${tipo==='peso'?'kg':'cm'}); não aplicado.`);
    return {metodo,valor,pendencias,podeAplicar};
  }
  return {peso:calcular('peso'),altura:calcular('altura')};
}
export interface OrigemEstimativa {tipo:TipoEstimativa;id:string;versao:string;valorAplicado:string;medida:EntradaEstimativa}
const capturar = (m:EntradaEstimativa):EntradaEstimativa => Object.fromEntries(camposOrigem.map(k=>[k,m[k]])) as unknown as EntradaEstimativa;
function assinatura(m:EntradaEstimativa,tipo:TipoEstimativa) {
  const metodo=tipo==='peso'?m.metodoPeso:m.metodoAltura;
  const usados=(tipo==='peso'?['cb','ca','cp']:metodo==='chumlea1985'?['aj']:['me']) as (keyof EntradaEstimativa)[];
  const comuns:(keyof EntradaEstimativa)[]=['periodo','dataHora','idadeEstimativa','sexoEstimativa','restricoesEstimativa','estimativaConferida','lado',tipo==='peso'?'metodoPeso':'metodoAltura'];
  if(metodo.startsWith('rabito'))comuns.push('edema');
  return JSON.stringify([...comuns,...usados].map(k=>m[k]));
}
/** Aplicação explícita guarda cópia dos insumos; não transforma estimado em aferido. */
export function aplicarEstimativa(f:Form,m:EntradaEstimativa,tipo:TipoEstimativa):Form {
  const r=avaliarEstimativas(m,f)[tipo];
  if(!r.podeAplicar || !r.metodo)throw new Error('Revise os dados e a aplicabilidade antes de usar a estimativa.');
  const valorAplicado=r.valor.toFixed(1).replace('.',',');
  const origem:OrigemEstimativa={tipo,id:r.metodo.id,versao:r.metodo.versao,valorAplicado,medida:capturar(m)};
  return {...f,[tipo]:valorAplicado,[tipo==='peso'?'pesoEstimativa':'alturaEstimativa']:JSON.stringify(origem),antroConfiavel:'',glimRevisado:'',fechado:''};
}
export function conferirOrigemEstimativa(raw:string,tipo:TipoEstimativa,valorAtual:string,medidas:EntradaEstimativa[],contexto:ContextoEstimativa) {
  if(!raw)return {origem:null as OrigemEstimativa | null,erro:''};
  const falha={origem:null as OrigemEstimativa | null,erro:`A origem do ${tipo==='peso'?'peso':'valor de altura'} estimado mudou ou é inválida. Reaplique a estimativa ou informe o valor manualmente.`};
  try {
    if(raw.length>4000)return falha;
    const s=JSON.parse(raw) as OrigemEstimativa;
    if(!s || typeof s!=='object' || Object.keys(s).sort().join(',')!=='id,medida,tipo,valorAplicado,versao' || s.tipo!==tipo || s.versao!=='1' || typeof s.id!=='string' || typeof s.valorAplicado!=='string' || !s.medida || typeof s.medida!=='object' || Object.keys(s.medida).length!==camposOrigem.length || camposOrigem.some(k=>typeof s.medida[k]!=='string' || s.medida[k].length>40))return falha;
    const r=avaliarEstimativas(s.medida,contexto)[tipo];
    if(!r.podeAplicar || r.metodo?.id!==s.id || s.valorAplicado!==r.valor.toFixed(1).replace('.',',') || numero(valorAtual)!==numero(s.valorAplicado) || !medidas.some(m=>assinatura(m,tipo)===assinatura(s.medida,tipo)))return falha;
    return {origem:s,erro:''};
  }catch{return falha;}
}
