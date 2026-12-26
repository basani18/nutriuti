import { describe,it,expect } from 'vitest';
import { vazio, medidaAntropometricaVazia } from '@nutriuti/calc';
import { novaFicha, temDadosNaFicha } from './ficha';
describe('proteção e renovação da ficha',()=>{
 it('protege dados novos preenchidos sem peso ou metas',()=>{
   expect(temDadosNaFicha(vazio())).toBe(false);
   for(const alteracao of [{glicemiaValor:'65'},{renalSodio:'138'},{aguaFora:'0'},{antropometria:JSON.stringify([medidaAntropometricaVazia('24h'),medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()])}])expect(temDadosNaFicha({...vazio(),...alteracao})).toBe(true);
 });
 it('nova avaliação limpa exames e Destro e preserva série antropométrica e plano hídrico',()=>{
   const f={...vazio(),data:'2026-01-01',renalPotassio:'4,2',renalSodio:'138',renalColeta:'2026-01-01T10:00',glicemiaValor:'65',glicemiaEstado:'hipo',glicemiaColeta:'2026-01-01T11:00',aguaFora:'500',antropometria:'[]'};
   const nova=novaFicha(f,'2026-01-02');expect(nova.data).toBe('2026-01-02');expect(nova.antropometria).toBe('[]');expect(nova.aguaFora).toBe('500');
   for(const k of ['renalPotassio','renalSodio','renalColeta','glicemiaValor','glicemiaEstado','glicemiaColeta'] as const)expect(nova[k]).toBe('');
   expect(f.glicemiaValor).toBe('65');
 });
});
