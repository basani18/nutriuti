import { describe,it,expect } from 'vitest';
import { runInNewContext } from 'node:vm';
import { gerarServiceWorker } from './service-worker.mjs';
function ambiente() {
  const handlers=new Map();
  const matchArgs=[];
  const cache={match:async key=>{matchArgs.push(key);return key==='/index.html' ? 'SHELL' : key==='/assets/app.js' ? 'SCRIPT' : undefined;},addAll:async()=>{}};
  const self={location:{origin:'http://localhost'},clients:{claim:async()=>{}},addEventListener:(name,handler)=>handlers.set(name,handler)};
  runInNewContext(gerarServiceWorker(['/','/index.html','/assets/app.js'],'teste'),{self,caches:{open:async()=>cache},URL,fetch:async()=>{throw new Error('offline');},Promise});
  const executar=async(request)=>{let resposta;handlers.get('fetch')({request,respondWith:p=>{resposta=p;}});return await resposta;};
  return {executar,matchArgs};
}
const request=(path,mode='cors',method='GET')=>({url:`http://localhost${path}`,mode,method,headers:{Origin:'http://localhost'}});
describe('arquivos públicos no cache offline',()=>{
 it('normaliza módulo com Origin para a mesma chave do precache',async()=>{const a=ambiente();expect(await a.executar(request('/assets/app.js'))).toBe('SCRIPT');expect(a.matchArgs).toEqual(['/assets/app.js']);});
 it('reabre a página principal sem servidor',async()=>{const a=ambiente();expect(await a.executar(request('/','navigate'))).toBe('SHELL');});
 it.each(['/api/avaliacao','/assets/app.js?dados=teste','/outro.js'])('não intercepta arquivos ou parâmetros fora da lista: %s',async p=>{expect(await ambiente().executar(request(p))).toBeUndefined();});
 it('não intercepta gravações',async()=>{expect(await ambiente().executar(request('/','cors','POST'))).toBeUndefined();});
 it('não intercepta origem externa',async()=>{expect(await ambiente().executar({...request('/assets/app.js'),url:'https://example.com/assets/app.js'})).toBeUndefined();});
});
