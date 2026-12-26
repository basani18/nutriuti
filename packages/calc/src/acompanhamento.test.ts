import { describe,it,expect } from 'vitest';
import { acompanhamentoVazio, avaliarAcompanhamento, medidaAntropometricaVazia, lerAntropometria, dataHoraClinicaValida, alertaHipoglicemia, avaliar, vazio, previstoCampos } from '.';
const f=()=>({...acompanhamentoVazio(),data:'2026-01-15'});
const medidas=()=>[medidaAntropometricaVazia('24h'),medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()];

describe('registro renal e água adicional sem inferências clínicas',()=>{
 it('ausência permanece desconhecida; água zero é um registro explícito',()=>{
   expect(avaliarAcompanhamento(f()).aguaFora).toBeNaN();
   expect(avaliarAcompanhamento({...f(),aguaFora:'0'}).aguaFora).toBe(0);
 });
 it('preserva vírgula decimal e não altera volume, energia ou água da fórmula',()=>{
   const p={...vazio(),data:'2026-01-01',peso:'70',altura:'170',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5',...Object.fromEntries(previstoCampos.map(k=>[k,'0'])),dens:'1,5',protL:'60',horas:'22',agua:'80'};
   const r=avaliar({...p,aguaFora:'250,5'});
   expect(r.acompanhamento.aguaFora).toBe(250.5);
   // 70 × 25 × 0,70 / 1,5 = 816,6667 mL; 80% = 653,3333 mL da fórmula.
   expect(r.volume).toBeCloseTo(816.6666667,6);expect(r.agua).toBeCloseTo(653.3333333,6);expect(r.meta).toBe(1225);
 });
 it('aceita potássio renal sem exigir o basal da realimentação',()=>{
   const r=avaliar({...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5',renalPotassio:'4,2',renalSodio:'138'});
   expect(r.erros).toEqual([]);expect(r.acompanhamento.renalPotassio).toBe(4.2);expect(r.acompanhamento.renalSodio).toBe(138);expect(r.quedas.every(q=>Number.isNaN(q.percentual))).toBe(true);
 });
 it.each(['-1','texto','1.000,5','Infinity'])('recusa água inválida %s',v=>expect(avaliarAcompanhamento({...f(),aguaFora:v}).problemas.aguaFora).toBeTruthy());
 it.each(['0','-1','4 mmol/L','NaN'])('recusa eletrólito inválido %s',v=>expect(avaliarAcompanhamento({...f(),renalPotassio:v}).problemas.renalPotassio).toBeTruthy());
});

describe('antropometria seriada com medidas reais',()=>{
 it('preserva 24 h, 48 h e semanas repetidas sem calcular peso, estatura ou GLIM',()=>{
   const m=medidas();m[0]={...m[0],dataHora:'2026-01-01T10:00',aj:'50,5',cb:'28,2',cp:'32,1',lado:'esquerdo',edema:'nao'};
   m[1]={...m[1],dataHora:'2026-01-02T10:00',aj:'50,5'};
   m[2]={...m[2],dataHora:'2026-01-07T10:00',cb:'28'};m.push({...medidaAntropometricaVazia(),dataHora:'2026-01-14T10:00',cp:'32'});
   const r=avaliarAcompanhamento({...f(),antropometria:JSON.stringify(m)});
   expect(r.problemas).toEqual({});expect(r.medidas).toHaveLength(4);expect(r.medidas[0].aj).toBe('50,5');
   const a=avaliar({...vazio(),...f(),antropometria:JSON.stringify(m)});expect(a.nutricional.iniciado).toBe(false);expect(a.imc).toBeNaN();
 });
 it('períodos vazios não se transformam em medidas zero',()=>expect(avaliarAcompanhamento({...f(),antropometria:JSON.stringify(medidas())}).medidas).toEqual([]));
 it('permite registrar impossibilidade de aferição sem inventar medidas',()=>{
   const m=medidas();m[0]={...m[0],dataHora:'2026-01-01T09:00',observacoes:'Não aferido: curativo no membro.'};
   expect(avaliarAcompanhamento({...f(),antropometria:JSON.stringify(m)}).problemas).toEqual({});
 });
 it('não aceita medida sem data, valor negativo ou data posterior à avaliação',()=>{
   for(const alteracao of [{cb:'28'},{dataHora:'2026-01-01T10:00',cp:'-2'},{dataHora:'2026-01-16T10:00',aj:'50'}]) {
     const m=medidas();m[0]={...m[0],...alteracao};expect(avaliarAcompanhamento({...f(),antropometria:JSON.stringify(m)}).problemas.antropometria).toBeTruthy();
   }
 });
 it.each(['null','{}','[{}]','{invalido','[{"periodo":"__proto__"}]'])('rejeita estrutura %s',s=>expect(lerAntropometria(s).erro).toBeTruthy());
 it('rejeita perda ou troca dos períodos fixos',()=>{const m=medidas();m[0].periodo='semanal';expect(lerAntropometria(JSON.stringify(m)).erro).toBeTruthy();});
 it('limita o volume de registros e de observações importadas',()=>{
   expect(lerAntropometria(JSON.stringify([...medidas(),...Array.from({length:102},()=>medidaAntropometricaVazia())])).erro).toBeTruthy();
   const m=medidas();m[0].observacoes='a'.repeat(301);expect(lerAntropometria(JSON.stringify(m)).erro).toBeTruthy();
 });
});

describe('Destro simples sem controle ou prescrição para diabéticos',()=>{
 it.each(['hipo','normo','hiper'])('aceita classificação clínica explícita %s',glicemiaEstado=>expect(avaliarAcompanhamento({...f(),glicemiaEstado}).problemas).toEqual({}));
 it('não infere classificação normal a partir de dados ausentes',()=>{expect(f().glicemiaEstado).toBe('');expect(avaliarAcompanhamento(f()).glicemia).toBeNaN();expect(avaliarAcompanhamento(f()).alertas).toEqual([]);});
 it.each([[53,'nível 2'],[54,'<70'],[69,'<70'],[69.9,'<70'],[70,''],[140,''],[180,'']] as const)('fronteira ADA: %s mg/dL', (valor,texto)=>{
   if(texto)expect(alertaHipoglicemia(valor)).toContain(texto);else expect(alertaHipoglicemia(valor)).toBe('');
 });
 it.each([NaN,Infinity,0,-1])('não interpreta valor inválido %s',valor=>expect(alertaHipoglicemia(valor)).toBe(''));
 it('avisa hipoglicemia mesmo quando faltam dados para metas nutricionais',()=>{
   const r=avaliar({...vazio(),glicemiaValor:'53',glicemiaEstado:'normo'});expect(r.erros.length).toBeGreaterThan(0);expect(r.acompanhamento.alertas[0]).toContain('nível 2');expect(r.alertas).toContain(r.acompanhamento.alertas[0]);
 });
 it('recusa classificação desconhecida e aferição inválida',()=>{expect(avaliarAcompanhamento({...f(),glicemiaEstado:'__proto__',glicemiaValor:'0'}).problemas).toMatchObject({glicemiaEstado:expect.any(String),glicemiaValor:expect.any(String)});});
});

describe('data/hora clínica por calendário local',()=>{
 it('aceita data bissexta válida e preserva horário local',()=>expect(dataHoraClinicaValida('2024-02-29T23:59','2024-02-29')).toBe(true));
 it.each(['2026-02-30T10:00','2026-01-01T24:00','2026-01-01T10:60','2026-01-01','2026-01-01T10:00Z'])('recusa data/hora %s',s=>expect(dataHoraClinicaValida(s,'2026-12-31')).toBe(false));
 it('não aceita coleta posterior à data da ficha',()=>expect(avaliarAcompanhamento({...f(),renalColeta:'2026-01-16T08:00',glicemiaColeta:'2026-01-16T08:00'}).problemas).toMatchObject({renalColeta:expect.any(String),glicemiaColeta:expect.any(String)}));
});
