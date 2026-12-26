import { describe,it,expect } from 'vitest';
import { resumoHistorico, vazio, realizadoCampos, versaoCalculo, type Registro } from '.';
const f={ ...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'100',protKg:'1',dens:'1',protL:'50',fechado:'sim',...Object.fromEntries(realizadoCampos.map(k=>[k,'0'])),infundido:'1000' };
const registro=(id:string, dia='2026-01-01', overrides={ }):Registro=>({ id,dia,em:'2026-01-01T12:00:00Z',versao:versaoCalculo,f:{ ...f,data:dia,...overrides } });
describe('déficits por data e revisão',()=>{
  it('1750−1000 = 750 kcal; 70−50 = 20 g',()=>{ const r=resumoHistorico([registro('1')]);expect(r.kcal).toBe(750);expect(r.prot).toBe(20);expect(r.diasFechados).toBe(1); });
  it('última revisão do mesmo dia substitui a anterior',()=>{ const r=resumoHistorico([registro('1'),registro('2','2026-01-01',{infundido:'1200'})]);expect(r.kcal).toBe(550);expect(r.diasFechados).toBe(1); });
  it('reabertura do dia remove balanço anterior do acumulado',()=>{ const r=resumoHistorico([registro('1'),registro('2','2026-01-01',{fechado:''})]);expect(r.kcal).toBe(0);expect(r.diasFechados).toBe(0);expect(r.diasAbertos).toBe(1); });
  it('dias ausentes não viram zero e dias distintos somam',()=>{ const r=resumoHistorico([registro('1'),registro('2','2026-01-04')]);expect(r.kcal).toBe(1500);expect(r.diasFechados).toBe(2); });
  it('excedente de outro dia não compensa déficit',()=>{ const r=resumoHistorico([registro('1'),registro('2','2026-01-02',{infundido:'2000'})]);expect(r.kcal).toBe(750); });
  it('dia com campos inválidos não entra no acumulado',()=>{const r=resumoHistorico([registro('1','2026-01-01',{peso:'-70'})]);expect(r.diasFechados).toBe(0);});
});
