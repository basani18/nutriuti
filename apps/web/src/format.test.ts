import { describe,it,expect } from 'vitest';
import { vazio, versaoCalculo, medidaAntropometricaVazia, aplicarEstimativa } from '@nutriuti/calc';
import { evolucao } from './format';
const f={...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5'};
describe('rascunho de evolução',()=>{
 it('explicita origem estimada, medidas, referência e grau observado do edema',()=>{
   const m={...medidaAntropometricaVazia('24h'),dataHora:'2026-01-01T08:00',aj:'50',idadeEstimativa:'70',sexoEstimativa:'M',metodoAltura:'chumlea1985',lado:'direito',restricoesEstimativa:'nao',estimativaConferida:'sim'};
   const nova=aplicarEstimativa({...f,idade:'70',sexo:'M',edema:'sim',edemaGrau:'4',antropometria:JSON.stringify([m,medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()])},m,'altura');
   const t=evolucao(nova);expect(t).toContain('ALTURA ESTIMADA APLICADA: 162,4 cm');expect(t).toContain('altura-estimada-chumlea-1985 v1');expect(t).toContain('AJ 50 cm');expect(t).toContain('2+ · 4 mm');expect(t).toContain('https://pubmed.ncbi.nlm.nih.gov/3968366/');
   expect(()=>evolucao({...nova,altura:'170'})).toThrow();
 });
 it('bloqueia geração de rascunho com dados inválidos',()=>expect(()=>evolucao(vazio())).toThrow());
 it('declara fontes incompletas em vez de transformar ausências em zero',()=>{const t=evolucao(f);expect(t).toContain('balanço em aberto');expect(t).toContain('PLANEJAMENTO ENTERAL: incompleto');expect(t).not.toContain('NaN');expect(t).not.toContain('undefined');});
 it('identifica método, data e versão',()=>{const t=evolucao(f);expect(t).toContain('01/01/2026');expect(t).toContain('25 kcal/kg/dia');expect(t).toContain(versaoCalculo);});
 it('identifica composição manual sem atribuir produto do catálogo',()=>expect(evolucao({...f,dens:'1,5',protL:'60',agua:'80',horas:'22',propofol:'0',glicose:'0',complementoKcal:'0',complementoProt:'0'})).toContain('com composição manual'));
});

describe('rascunho com acompanhamento solicitado pelo serviço',()=>{
 it('inclui água adicional, eletrólitos renais, medidas por período e Destro sem prescrição para diabetes',()=>{
   const m=[{...medidaAntropometricaVazia('24h'),dataHora:'2026-01-01T08:00',aj:'50,5',cb:'28',cp:'32',lado:'esquerdo',edema:'nao'},medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()];
   const t=evolucao({...f,aguaFora:'250',renalPotassio:'4,2',renalSodio:'138',renalColeta:'2026-01-01T09:00',glicemiaValor:'65',glicemiaEstado:'hipo',glicemiaColeta:'2026-01-01T10:00',antropometria:JSON.stringify(m)});
   expect(t).toContain('Água livre fora da fórmula prevista: 250 mL/24 h');expect(t).toContain('potássio 4,2 mEq/L; sódio 138 mEq/L');
   expect(t).toContain('ANTROPOMETRIA · 24 horas · 01/01/2026 às 08:00: AJ 50,5 cm; CB 28 cm; CP 32 cm');
   expect(t).toContain('DESTRO: 65 mg/dL; classificação clínica registrada: Hipoglicêmico');expect(t).toContain('Glicemia <70 mg/dL');
   expect(t).not.toContain('NaN');expect(t).not.toContain('undefined');expect(t).not.toContain('48 horas');
 });
 it('mantém água fora da fórmula desconhecida sem transformar em zero',()=>expect(evolucao(f)).toContain('Água livre fora da fórmula prevista: não informada'));
});


describe('rascunho com triagem e avaliação GLIM',()=>{
 const n={...f,altura:'170',triagemFerramenta:'nrs',nrsImc:'nao',nrsPerda:'nao',nrsIngestao:'sim',nrsGrave:'sim',nrsNutricao:'1',nrsDoenca:'2',nrsEvidencia:'Ingestão e doença conferidas',antroConfiavel:'sim',perdaInvoluntaria:'nao',glimPopulacao:'geral',glimMusculo:'sim',glimMetodo:'Exame físico',glimMedida:'Redução muscular confirmada',glimReferencia:'Referência clínica documentada',glimIngestao:'normal',glimAbsorcao:'nao',glimInflamacao:'sim',glimInflamacaoEvidencia:'Doença inflamatória documentada'};
 it('inclui soma e componentes da NRS e cinco critérios GLIM',()=>{
   const texto=evolucao(n);expect(texto).toContain('NRS-2002 · 3/7');expect(texto).toContain('Comprometimento nutricional: 1');expect(texto).toContain('Gravidade da doença: 2');
   expect(texto).toContain('Massa muscular reduzida: presente');expect(texto).toContain('gravidade indeterminada');expect(texto).toContain('revisão profissional ainda pendente');
 });
 it('registra a revisão explícita sem assiná-la automaticamente',()=>expect(evolucao({...n,glimRevisado:'sim'})).toContain('revisão profissional registrada na ficha'));
 it('evolução incompleta declara critérios não avaliados, sem inferir normalidade',()=>{const t=evolucao({...n,glimMetodo:''});expect(t).toContain('Massa muscular reduzida: não avaliado');expect(t).toContain('incompleta');});
});
