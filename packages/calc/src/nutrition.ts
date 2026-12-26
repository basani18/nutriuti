import { entre, numero } from './core';

export type Resposta = 'sim' | 'nao' | '';
export type Criterio = 'presente' | 'ausente' | 'nao_avaliado';
export const camposNutri = ['triagemFerramenta','antroConfiavel','perdaInvoluntaria',
  'nrsImc','nrsPerda','nrsIngestao','nrsGrave','nrsNutricao','nrsDoenca','nrsEvidencia',
  'nutricIdade','nutricApache','nutricSofa','nutricComorb','nutricDias','nutricData','nutricConfirmado',
  'mustAgudo','glimPopulacao','glimMusculo','glimMetodo','glimMedida','glimReferencia',
  'glimIngestao','glimIngestaoPct','glimIngestaoDias','glimAbsorcao','glimAbsorcaoEvidencia',
  'glimInflamacao','glimInflamacaoEvidencia','glimSuspeita','glimJustificativa','glimRevisado'] as const;
export type CampoNutri = (typeof camposNutri)[number];
export type FichaNutri = Record<CampoNutri | 'idade' | 'peso' | 'altura' | 'pesoHabitual' | 'mesesPerda' | 'data', string>;
export const nutriVazio = (): Record<CampoNutri,string> => Object.fromEntries(camposNutri.map(k => [k,''])) as Record<CampoNutri,string>;
const inteiro = (n: number | null, min: number, max: number): n is number => n !== null && entre(n,min,max) && Number.isInteger(n);
const conhecido = (r: string) => r === 'sim' || r === 'nao';
const estado = (r: string): Criterio => r === 'sim' ? 'presente' : r === 'nao' ? 'ausente' : 'nao_avaliado';
const unir = (...cs: Criterio[]): Criterio => cs.includes('presente') ? 'presente' : cs.includes('nao_avaliado') ? 'nao_avaliado' : 'ausente';
const grau = (s: string) => /^[0-3]$/.test(s) ? Number(s) : null;
export interface TriagemResultado {
  instrumento: string; pontos: number | null; maximo: number; risco: boolean | null; classificacao: string;
  componentes: { nome:string; pontos:number }[]; pendencias:string[]; orientacao:string;
}
const incompleta = (instrumento:string,maximo:number,pendencias:string[]): TriagemResultado => ({ instrumento,pontos:null,maximo,risco:null,classificacao:'Incompleta',componentes:[],pendencias,orientacao:'Complete os dados; ausência de informação não equivale a zero.' });

/** NRS-2002: domínios clínicos classificados pelo avaliador, conforme ficha ESPEN 2003. */
export function nrs2002(d: { idade:number | null; inicial:readonly string[]; nutricao:number | null; doenca:number | null; evidencia:string }): TriagemResultado {
  const pendencias:string[]=[];
  if (!inteiro(d.idade,18,120)) pendencias.push('Informe idade adulta válida.');
  if (d.inicial.length !== 4 || !d.inicial.every(conhecido)) pendencias.push('Responda as quatro questões iniciais.');
  if (pendencias.length) return incompleta('NRS-2002',7,pendencias);
  if (d.inicial.every(r => r === 'nao')) return { instrumento:'NRS-2002',pontos:null,maximo:7,risco:false,classificacao:'Triagem inicial negativa',componentes:[],pendencias:[],orientacao:'Repetir a triagem semanalmente e se houver mudança clínica; considerar o contexto cirúrgico.' };
  if (!inteiro(d.nutricao,0,3)) pendencias.push('Classifique o comprometimento nutricional (0–3).');
  if (!inteiro(d.doenca,0,3)) pendencias.push('Classifique a gravidade da doença (0–3).');
  if (!d.evidencia.trim()) pendencias.push('Registre os achados que fundamentam os dois domínios.');
  if (pendencias.length) return incompleta('NRS-2002',7,pendencias);
  const idade = d.idade! >= 70 ? 1 : 0;
  const pontos = d.nutricao! + d.doenca! + idade;
  return { instrumento:'NRS-2002',pontos,maximo:7,risco:pontos >= 3,classificacao:pontos >= 3 ? 'Risco nutricional' : 'Sem risco pelo escore',componentes:[{nome:'Comprometimento nutricional',pontos:d.nutricao!},{nome:'Gravidade da doença',pontos:d.doenca!},{nome:'Idade ≥ 70 anos',pontos:idade}],pendencias:[],orientacao:pontos >= 3 ? 'Prosseguir com avaliação e plano nutricional individualizado.' : 'Reavaliar semanalmente ou antes, se houver mudança clínica.' };
}

/** mNUTRIC sem IL-6: pontos originais de Heyland 2011; corte ≥5 validado por Mendes 2016. */
export function mnutric(d: { idade:number | null; apache:number | null; sofa:number | null; comorbidades:number | null; diasAntesUti:number | null; admissaoConfirmada:boolean }): TriagemResultado {
  const pendencias:string[]=[];
  if (!inteiro(d.idade,18,120)) pendencias.push('Informe a idade na admissão (18–120 anos).');
  if (!inteiro(d.apache,0,71)) pendencias.push('Informe APACHE II inteiro de 0 a 71.');
  if (!inteiro(d.sofa,0,24)) pendencias.push('Informe SOFA original inteiro de 0 a 24; não usar SOFA-2.');
  if (!inteiro(d.comorbidades,0,100)) pendencias.push('Informe o número de comorbidades.');
  if (d.diasAntesUti === null || !entre(d.diasAntesUti,0,3650)) pendencias.push('Informe o tempo de internação antes da UTI em dias (frações permitidas).');
  if (!d.admissaoConfirmada) pendencias.push('Confirme a data e que os dados são da admissão na UTI.');
  if (pendencias.length) return incompleta('mNUTRIC',9,pendencias);
  const componentes = [
    {nome:'Idade na admissão',pontos:d.idade! >= 75 ? 2 : d.idade! >= 50 ? 1 : 0},
    {nome:'APACHE II',pontos:d.apache! >= 28 ? 3 : d.apache! >= 20 ? 2 : d.apache! >= 15 ? 1 : 0},
    {nome:'SOFA original',pontos:d.sofa! >= 10 ? 2 : d.sofa! >= 6 ? 1 : 0},
    {nome:'Comorbidades',pontos:d.comorbidades! >= 2 ? 1 : 0},
    {nome:'Internação antes da UTI ≥ 1 dia',pontos:d.diasAntesUti! >= 1 ? 1 : 0},
  ];
  const pontos = componentes.reduce((s,x) => s+x.pontos,0);
  return { instrumento:'mNUTRIC',pontos,maximo:9,risco:pontos >= 5,classificacao:pontos >= 5 ? 'Alto risco' : 'Baixo risco pelo escore',componentes,pendencias:[],orientacao:'Estratificação de risco na UTI, sem IL-6. Não diagnostica desnutrição nem autoriza oferta plena; integrar à avaliação clínica.' };
}

/** MUST objetivo: BAPEN. Limites sem arredondar IMC ou perda antes de pontuar. */
export function must(d: { idade:number | null; imc:number | null; antropometriaConfiavel:boolean; perda:number | null; meses:number | null; involuntaria:string; efeitoAgudo:string }): TriagemResultado {
  const pendencias:string[]=[];
  if (!inteiro(d.idade,18,120)) pendencias.push('MUST é destinado a adultos.');
  if (!d.antropometriaConfiavel || d.imc === null || !entre(d.imc,5,150)) pendencias.push('Confirme peso/altura confiáveis para pontuar IMC.');
  if (!conhecido(d.involuntaria)) pendencias.push('Avalie se houve perda de peso involuntária.');
  if (d.involuntaria === 'sim' && (d.perda === null || !entre(d.perda,-1300,100) || d.meses === null || !entre(d.meses,3,6))) pendencias.push('Para MUST, informe peso anterior comparável com intervalo de 3 a 6 meses.');
  if (!conhecido(d.efeitoAgudo)) pendencias.push('Avalie doença aguda com ausência de ingestão por mais de cinco dias.');
  if (pendencias.length) return incompleta('MUST',6,pendencias);
  const componentes=[
    {nome:'IMC',pontos:d.imc! < 18.5 ? 2 : d.imc! <= 20 ? 1 : 0},
    {nome:'Perda involuntária em 3–6 meses',pontos:d.involuntaria === 'nao' ? 0 : d.perda! > 10 ? 2 : d.perda! >= 5 ? 1 : 0},
    {nome:'Efeito da doença aguda',pontos:d.efeitoAgudo === 'sim' ? 2 : 0},
  ];
  const pontos=componentes.reduce((s,x) => s+x.pontos,0);
  return { instrumento:'MUST',pontos,maximo:6,risco:pontos >= 1,classificacao:pontos >= 2 ? 'Alto risco' : pontos === 1 ? 'Risco médio' : 'Baixo risco',componentes,pendencias:[],orientacao:'Aplicar plano de cuidado e acompanhamento conforme o risco e o protocolo do serviço. MUST é da BAPEN; o escore não substitui avaliação clínica.' };
}

export interface GlimEntrada {
  triagem:TriagemResultado | null; suspeitaClinica:boolean; justificativa:string;
  idade:number | null; imc:number | null; antropometriaConfiavel:boolean; populacao:string;
  perda:number | null; meses:number | null; involuntaria:string;
  musculo:string; metodo:string; medida:string; referenciaMusculo:string;
  ingestao:string; ingestaoPct:number | null; ingestaoDias:number | null; absorcao:string; evidenciaAbsorcao:string;
  inflamacao:string; evidenciaInflamacao:string; revisado:boolean;
}
export function avaliarGlim(d:GlimEntrada) {
  const pendencias:string[]=[];
  const antropo=d.antropometriaConfiavel;
  const perdaValida=d.perda !== null && entre(d.perda,-1300,100) && d.meses !== null && entre(d.meses,0.1,120);
  const perda:Criterio=d.involuntaria === 'nao' ? 'ausente' : d.involuntaria === 'sim' && antropo && perdaValida ? (d.perda! > (d.meses! <= 6 ? 5 : 10) ? 'presente' : 'ausente') : 'nao_avaliado';
  const imcValido=antropo && d.imc !== null && entre(d.imc,5,150) && inteiro(d.idade,18,120) && ['geral','asia'].includes(d.populacao);
  const corteImc=d.populacao === 'asia' ? (d.idade! >= 70 ? 20 : 18.5) : (d.idade! >= 70 ? 22 : 20);
  const imc:Criterio=imcValido ? (d.imc! < corteImc ? 'presente' : 'ausente') : 'nao_avaliado';
  const musculo:Criterio=conhecido(d.musculo) && !!d.metodo.trim() && !!d.medida.trim() && !!d.referenciaMusculo.trim() ? estado(d.musculo) : 'nao_avaliado';
  let ingestao:Criterio='nao_avaliado';
  if (d.ingestao === 'normal') ingestao='ausente';
  if (d.ingestao === 'reduzida' && d.ingestaoPct !== null && entre(d.ingestaoPct,0,100) && d.ingestaoDias !== null && entre(d.ingestaoDias,0,3650)) {
    ingestao=(d.ingestaoPct <= 50 && d.ingestaoDias > 7) || (d.ingestaoPct < 100 && d.ingestaoDias > 14) ? 'presente' : 'ausente';
  }
  const absorcao:Criterio=d.absorcao === 'sim' && !d.evidenciaAbsorcao.trim() ? 'nao_avaliado' : estado(d.absorcao);
  const ingestaoAbsorcao=unir(ingestao,absorcao);
  const inflamacao:Criterio=d.inflamacao === 'sim' && !d.evidenciaInflamacao.trim() ? 'nao_avaliado' : estado(d.inflamacao);
  const criterios=[
    {id:'perda',nome:'Perda de peso involuntária',estado:perda},
    {id:'imc',nome:'Baixo IMC',estado:imc},
    {id:'musculo',nome:'Massa muscular reduzida',estado:musculo},
    {id:'ingestao',nome:'Menor ingestão ou assimilação',estado:ingestaoAbsorcao},
    {id:'inflamacao',nome:'Inflamação / carga da doença',estado:inflamacao},
  ];
  const fenotipo=[perda,imc,musculo].includes('presente'), etiologia=[ingestaoAbsorcao,inflamacao].includes('presente');
  const completos=criterios.every(c=>c.estado !== 'nao_avaliado');
  const triagemCompleta=d.triagem !== null && d.triagem.risco !== null;
  const encaminhado=triagemCompleta && (d.triagem!.risco === true || (d.suspeitaClinica && !!d.justificativa.trim()));
  if (!triagemCompleta) pendencias.push('Conclua uma triagem e selecione o instrumento para este encaminhamento.');
  else if (!encaminhado) pendencias.push('Triagem sem risco: reavalie a suspeita clínica. Para prosseguir, documente a justificativa de encaminhamento.');
  for (const c of criterios) if (c.estado === 'nao_avaliado') pendencias.push(`${c.nome}: avaliação pendente.`);
  const criteriosPresentes=fenotipo && etiologia;
  let gravidade: 'moderada' | 'grave' | 'indeterminada' | null=null;
  // GLIM 2025: não graduar gravidade por massa muscular sem pontos de corte consensuais.
  if (criteriosPresentes && completos && encaminhado) {
    const gravePerda=perda === 'presente' && d.perda! > (d.meses! <= 6 ? 10 : 20);
    const graveImc=imc === 'presente' && d.populacao === 'geral' && d.imc! < (d.idade! >= 70 ? 20 : 18.5);
    const moderadaPerda=perdaValida && d.involuntaria === 'sim' && antropo && d.perda! >= (d.meses! <= 6 ? 5 : 10);
    gravidade=gravePerda || graveImc ? 'grave' : moderadaPerda || (imc === 'presente' && d.populacao === 'geral') ? 'moderada' : 'indeterminada';
  }
  const status=!encaminhado ? 'aguardando_triagem' : !completos ? 'incompleto' : criteriosPresentes ? 'criterios_presentes' : 'criterios_nao_identificados';
  const classificacao=status === 'aguardando_triagem' ? 'Aguardando encaminhamento após triagem'
    : status === 'incompleto' ? (criteriosPresentes ? 'Critérios mínimos identificados; avaliação dos cinco componentes incompleta' : 'Avaliação GLIM incompleta')
    : status === 'criterios_presentes' ? `Critérios GLIM presentes · ${gravidade === 'grave' ? 'estágio 2 (grave)' : gravidade === 'moderada' ? 'estágio 1 (moderada)' : 'gravidade indeterminada'}`
    : 'Combinação de critérios GLIM não identificada nesta avaliação';
  return { status,classificacao,criterios,fenotipo,etiologia,completos,encaminhado,criteriosPresentes,gravidade,pendencias,
    revisado:d.revisado && status === 'criterios_presentes',
    orientacao:gravidade === 'indeterminada' ? 'Não há base para graduar apenas por massa muscular; para a população asiática, o consenso não define cortes específicos de gravidade por IMC. Revisar com profissional.' : 'Resultado baseado nos achados informados. O diagnóstico e a conduta exigem revisão profissional; risco ou suspeita clínica persistentes requerem reavaliação.' };
}

export function avaliarNutricional(f:FichaNutri) {
  const problemas:Partial<Record<CampoNutri,string>>={};
  const num=(k:keyof FichaNutri) => { const n=numero(f[k] || '');return Number.isFinite(n) ? n : null; };
  const limites:[CampoNutri,number,number,boolean][]=[['nutricIdade',18,120,true],['nutricApache',0,71,true],['nutricSofa',0,24,true],['nutricComorb',0,100,true],['nutricDias',0,3650,false],['glimIngestaoPct',0,100,false],['glimIngestaoDias',0,3650,false]];
  for (const [k,min,max,int] of limites) if (f[k] && (num(k) === null || !entre(num(k)!,min,max) || (int && !Number.isInteger(num(k))))) problemas[k]=`Informe ${int ? 'inteiro ' : ''}de ${min.toLocaleString('pt-BR')} a ${max.toLocaleString('pt-BR')}.`;
  if (num('nutricIdade') !== null && num('idade') !== null && num('nutricIdade')! > num('idade')!) problemas.nutricIdade='A idade na admissão não pode ser maior que a idade atual informada.';
  const opcoes:Partial<Record<CampoNutri,readonly string[]>>={triagemFerramenta:['nrs','mnutric','must'],antroConfiavel:['sim','nao'],perdaInvoluntaria:['sim','nao'],nrsImc:['sim','nao'],nrsPerda:['sim','nao'],nrsIngestao:['sim','nao'],nrsGrave:['sim','nao'],nrsNutricao:['0','1','2','3'],nrsDoenca:['0','1','2','3'],nutricConfirmado:['sim'],mustAgudo:['sim','nao'],glimPopulacao:['geral','asia'],glimMusculo:['sim','nao'],glimIngestao:['normal','reduzida'],glimAbsorcao:['sim','nao'],glimInflamacao:['sim','nao'],glimSuspeita:['sim'],glimRevisado:['sim']};
  for (const [key,valores] of Object.entries(opcoes)) { const k=key as CampoNutri; if (f[k] && !valores.includes(f[k])) problemas[k]='Seleção inválida.'; }
  if (f.nutricData) {
    const d=new Date(`${f.nutricData}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.nutricData) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== f.nutricData || f.nutricData > f.data) problemas.nutricData='Informe uma data de admissão válida, até a data da avaliação.';
  }
  const peso=num('peso'),altura=num('altura'),habitual=num('pesoHabitual');
  const imc=peso !== null && entre(peso,25,350) && altura !== null && entre(altura,120,230) ? peso/(altura/100)**2 : null;
  const perda=habitual !== null && entre(habitual,25,350) && peso !== null && entre(peso,25,350) ? (habitual-peso)/habitual*100 : null;
  const nrs=nrs2002({idade:num('idade'),inicial:[f.nrsImc,f.nrsPerda,f.nrsIngestao,f.nrsGrave],nutricao:grau(f.nrsNutricao),doenca:grau(f.nrsDoenca),evidencia:f.nrsEvidencia});
  const nutric=mnutric({idade:problemas.nutricIdade ? null : num('nutricIdade'),apache:num('nutricApache'),sofa:num('nutricSofa'),comorbidades:num('nutricComorb'),diasAntesUti:num('nutricDias'),admissaoConfirmada:f.nutricConfirmado === 'sim' && !!f.nutricData && !problemas.nutricData});
  const mustResultado=must({idade:num('idade'),imc,antropometriaConfiavel:f.antroConfiavel === 'sim',perda,meses:num('mesesPerda'),involuntaria:f.perdaInvoluntaria,efeitoAgudo:f.mustAgudo});
  const triagem=f.triagemFerramenta === 'nrs' ? nrs : f.triagemFerramenta === 'mnutric' ? nutric : f.triagemFerramenta === 'must' ? mustResultado : null;
  const glim=avaliarGlim({triagem,suspeitaClinica:f.glimSuspeita === 'sim',justificativa:f.glimJustificativa,idade:num('idade'),imc,antropometriaConfiavel:f.antroConfiavel === 'sim',populacao:f.glimPopulacao,perda,meses:num('mesesPerda'),involuntaria:f.perdaInvoluntaria,musculo:f.glimMusculo,metodo:f.glimMetodo,medida:f.glimMedida,referenciaMusculo:f.glimReferencia,ingestao:f.glimIngestao,ingestaoPct:num('glimIngestaoPct'),ingestaoDias:num('glimIngestaoDias'),absorcao:f.glimAbsorcao,evidenciaAbsorcao:f.glimAbsorcaoEvidencia,inflamacao:f.glimInflamacao,evidenciaInflamacao:f.glimInflamacaoEvidencia,revisado:f.glimRevisado === 'sim'});
  const iniciado=camposNutri.some(k=>!!f[k]);
  return { iniciado,nrs,nutric,must:mustResultado,triagem,glim,imc,perda,problemas,erros:Object.values(problemas) };
}
