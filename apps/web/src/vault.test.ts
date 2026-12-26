import { describe,it,expect } from 'vitest';
import { vazio, versaoCalculo, camposNutri, camposAcompanhamento, camposEstimativas, medidaAntropometricaVazia, aplicarEstimativa } from '@nutriuti/calc';
import { dadosVazios, criarSessao, cifrar, abrirCofre, validarDados, lerEnvelope, escreverCofre } from './vault';
describe('cofre local',()=>{
  it('migra 2.2 sem presumir estimativa ou grau de edema',()=>{
    const f={...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'1',kcalKg:'25',pct:'70',protKg:'1,5',edema:'sim'};
    const antigo=Object.fromEntries(Object.entries(f).filter(([k])=>!(camposEstimativas as readonly string[]).includes(k)));
    const dados=validarDados({versao:2,formulas:[],pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[{id:'h',dia:f.data,em:'2026-01-01T12:00:00Z',versao:'2.2.0',f:antigo}]}]});
    const atual=dados.pacientes[0].historico[0].f;
    expect(atual.edema).toBe('sim');for(const k of camposEstimativas)expect(atual[k]).toBe('');
  });
  it('round-trip de estimativa e grau mantém origem e valores no cofre',async()=>{
    const m={...medidaAntropometricaVazia('24h'),dataHora:'2026-01-01T10:00',aj:'50',idadeEstimativa:'70',sexoEstimativa:'M',metodoAltura:'chumlea1985',lado:'direito',restricoesEstimativa:'nao',estimativaConferida:'sim'};
    const f=aplicarEstimativa({...vazio(),data:'2026-01-01',peso:'70',idade:'70',sexo:'M',dia:'1',kcalKg:'25',pct:'70',protKg:'1,5',edema:'sim',edemaGrau:'6',antropometria:JSON.stringify([m,medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()])},m,'altura');
    const dados={...dadosVazios(),pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[{id:'h',dia:f.data,em:'2026-01-01T12:00:00Z',versao:versaoCalculo,f}]}]};
    const cifrado=await cifrar(dados,await criarSessao('teste-estimativa-123456'));
    expect(cifrado).not.toContain('chumlea');expect((await abrirCofre(cifrado,'teste-estimativa-123456')).dados).toEqual(dados);
  });
  it('round-trip preserva dados e produz somente conteúdo cifrado',async()=>{
    const sessao=await criarSessao('senha-de-teste-123456');
    const dados={...dadosVazios(),formulas:[{id:'1',nome:'Produto local',dens:'1,5',protL:'60',agua:'80',fonte:'Rótulo 2026'}]};
    const texto=await cifrar(dados,sessao);
    expect(texto).not.toContain('Produto local');
    expect((await abrirCofre(texto,'senha-de-teste-123456')).dados).toEqual(dados);
    const outro=await cifrar(dados,sessao);expect(outro).not.toBe(texto);
  });
  it('senha incorreta falha sem retornar conteúdo',async()=>{
    const texto=await cifrar(dadosVazios(),await criarSessao('senha-correta-123456'));
    await expect(abrirCofre(texto,'outra-senha-123456')).rejects.toThrow('Não foi possível abrir');
  });
  it('exige senha com 12 caracteres',async()=>{await expect(criarSessao('curta')).rejects.toThrow('12');});
  it('rejeita formato de arquivo desconhecido',()=>expect(()=>lerEnvelope('{"versao":99}')).toThrow());
  it('rejeita prontuário sem histórico',()=>expect(()=>validarDados({...dadosVazios(),pacientes:[{id:'1',registro:'A',leito:'1',historico:[]}]})).toThrow());
  it('rejeita catálogo sem composição válida',()=>expect(()=>validarDados({...dadosVazios(),formulas:[{id:'1',nome:'A'}]})).toThrow());
});


describe('persistência sem sobrescrever outra aba',()=>{
 it('salva quando o estado conhecido corresponde ao disco',()=>{
   let valor: string | null=null;
   const storage={getItem:()=>valor,setItem:(_k:string,v:string)=>{valor=v;}};
   escreverCofre(storage,'cifrado-1',null);expect(valor).toBe('cifrado-1');
   escreverCofre(storage,'cifrado-2','cifrado-1');expect(valor).toBe('cifrado-2');
 });
 it('recusa sobrepor um cofre que mudou',()=>{
   let valor='outra-aba';
   const storage={getItem:()=>valor,setItem:(_k:string,v:string)=>{valor=v;}};
   expect(()=>escreverCofre(storage,'meu-rascunho','versao-antiga')).toThrow('outra aba');expect(valor).toBe('outra-aba');
 });
});


describe('restauração de prontuários completos',()=>{
 const f={...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5'};
 const p={id:'ficticio',registro:'TESTE',leito:'DEMO',historico:[{id:'h1',dia:f.data,em:'2026-01-01T12:00:00Z',versao:versaoCalculo,f}]};
 it('preserva os registros clínicos no round-trip',async()=>{
   const dados={...dadosVazios(),pacientes:[p]};
   const e=await cifrar(dados,await criarSessao('teste-restauracao-1234'));
   expect(e).not.toContain('TESTE');
   expect((await abrirCofre(e,'teste-restauracao-1234')).dados).toEqual(dados);
 });
 it('recusa avaliações de motor incompatível',()=>expect(()=>validarDados({...dadosVazios(),pacientes:[{...p,historico:[{...p.historico[0],versao:'desconhecida'}]}]})).toThrow('Histórico incompatível'));
 it('recusa data clínica diferente da data do histórico',()=>expect(()=>validarDados({...dadosVazios(),pacientes:[{...p,historico:[{...p.historico[0],dia:'2026-01-02'}]}]})).toThrow());
});


describe('compatibilidade clínica com o cofre 2.0',()=>{
 const ficha={...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5',risco:'sim',glimFenotipo:'sim',glimEtiologia:'sim'};
 const registro={id:'r',dia:ficha.data,em:'2026-01-01T12:00:00Z',versao:'2.0.0',f:Object.fromEntries(Object.entries(ficha).filter(([k])=>!(camposNutri as readonly string[]).includes(k)))};
 it('adiciona novos campos vazios sem inferir risco ou diagnóstico GLIM',()=>{
   const d=validarDados({...dadosVazios(),pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[registro]}]});
   const h=d.pacientes[0].historico[0];
   expect(h.versao).toBe('2.0.0');expect(h.f.risco).toBe('sim');expect(h.f.glimFenotipo).toBe('sim');
   for(const k of camposNutri) expect(h.f[k]).toBe('');
 });
 it('cofre atual não aceita ausência silenciosa de campos novos',()=>expect(()=>validarDados({...dadosVazios(),pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[{...registro,versao:versaoCalculo}]}]})).toThrow('Campos de avaliação inválidos'));
 it('persiste os achados GLIM e escore no formato novo',async()=>{
   const f={...ficha,triagemFerramenta:'nrs',nrsImc:'nao',nrsPerda:'sim',nrsIngestao:'sim',nrsGrave:'sim',nrsNutricao:'2',nrsDoenca:'2',nrsEvidencia:'Caso fictício conferido',glimMusculo:'sim',glimMetodo:'Exame físico',glimMedida:'Redução muscular',glimReferencia:'Referência documentada'};
   const d={...dadosVazios(),pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[{...registro,versao:versaoCalculo,f}]}]};
   const e=await cifrar(d,await criarSessao('teste-nutri-cofre-123'));
   expect((await abrirCofre(e,'teste-nutri-cofre-123')).dados).toEqual(d);
 });
});

describe('compatibilidade do acompanhamento clínico 2.2',()=>{
 const ficha={...vazio(),data:'2026-01-01',peso:'70',idade:'50',dia:'4',kcalKg:'25',pct:'70',protKg:'1,5'};
 const fichaAntiga=Object.fromEntries(Object.entries(ficha).filter(([k])=>!(camposAcompanhamento as readonly string[]).includes(k)));
 const registro={id:'r',dia:ficha.data,em:'2026-01-01T12:00:00Z',versao:'2.1.0',f:fichaAntiga};
 const dados=(h:unknown)=>({...dadosVazios(),pacientes:[{id:'p',registro:'TESTE',leito:'DEMO',historico:[h]}]});
 it('abre cofre 2.1 com novos campos desconhecidos, preservando a versão original',()=>{
   const h=validarDados(dados(registro)).pacientes[0].historico[0];expect(h.versao).toBe('2.1.0');expect(h.f.peso).toBe('70');
   for(const k of camposAcompanhamento)expect(h.f[k]).toBe('');
 });
 it('não aceita campo novo ausente em registro identificado como atual',()=>expect(()=>validarDados(dados({...registro,versao:versaoCalculo}))).toThrow('Campos de avaliação inválidos'));
 it('preserva água, eletrólitos, Destro e semanas no backup cifrado',async()=>{
   const m=[{...medidaAntropometricaVazia('24h'),dataHora:'2026-01-01T08:00',aj:'50,5',cb:'28',cp:'32'},medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()];
   const d=validarDados(dados({...registro,versao:versaoCalculo,f:{...ficha,antropometria:JSON.stringify(m),renalPotassio:'4,2',renalSodio:'138',aguaFora:'250',glicemiaValor:'65',glicemiaEstado:'hipo'}}));
   const e=await cifrar(d,await criarSessao('teste-cofre-upgrades-123'));expect(e).not.toContain('TESTE');expect((await abrirCofre(e,'teste-cofre-upgrades-123')).dados).toEqual(d);
 });
 it('recusa antropometria estruturalmente inválida na importação',()=>expect(()=>validarDados(dados({...registro,versao:versaoCalculo,f:{...ficha,antropometria:'[{"periodo":"semanal"}]'}}))).toThrow('campos inválidos'));
});
