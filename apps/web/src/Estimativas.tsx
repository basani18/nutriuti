import { useId } from 'react';
import { aplicarEstimativa, avaliarEstimativas, metodosPesoEstimado, metodosAlturaEstimada, type Form, type MedidaAntropometrica } from '@nutriuti/calc';
import { fmt } from './format';

export default function Estimativas({f,m,indice,mudar,set}:{f:Form;m:MedidaAntropometrica;indice:number;mudar:(k:keyof MedidaAntropometrica,v:string)=>void;set:(f:Form)=>void}) {
  const uid=useId(),r=avaliarEstimativas(m,f);
  const escolha=(k:keyof MedidaAntropometrica,t:string,opcoes:Record<string,string>)=><label className="campo"><span>{t} · {indice}</span><select value={m[k]} onChange={e=>mudar(k,e.target.value)}><option value="">Não informado</option>{Object.entries(opcoes).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>;
  const campo=(k:keyof MedidaAntropometrica,t:string)=><label className="campo"><span>{t} · {indice}</span><input inputMode="decimal" autoComplete="off" maxLength={16} value={m[k]} onChange={e=>mudar(k,e.target.value)}/></label>;
  return <details className="estimate-details"><summary>Estimar peso e altura · {indice}</summary>
    <p className="muted">Escolha o método e registre a idade na data da aferição. O cálculo só preencherá a avaliação quando você clicar em “Usar”. Todas as medidas em cm; idade em anos completos.</p>
    <div className="grade">
      {escolha('metodoPeso','Método de peso estimado',Object.fromEntries(Object.entries(metodosPesoEstimado).map(([k,v])=>[k,v.nome])))}
      {escolha('metodoAltura','Método de altura estimada',Object.fromEntries(Object.entries(metodosAlturaEstimada).map(([k,v])=>[k,v.nome])))}
      {(m.metodoPeso || m.metodoAltura) && <>
        {campo('idadeEstimativa','Idade na aferição (anos)')}{escolha('sexoEstimativa','Sexo para a estimativa',{M:'Masculino',F:'Feminino'})}
        {m.metodoPeso && campo('ca','CA · circunferência abdominal (cm)')}
        {m.metodoAltura==='rabito2006-vii' && campo('me','Meia envergadura (cm)')}
        {escolha('restricoesEstimativa','Há condição que impeça aplicar os métodos?',{sim:'Sim',nao:'Não, condições revisadas'})}
      </>}
    </div>
    {(m.metodoPeso || m.metodoAltura) && <>
      {(m.metodoPeso || m.metodoAltura==='rabito2006-vii') && <p className="note">Rabito: estudo em adultos hospitalizados maiores de 18 anos que deambulavam, sem validação específica em UTI. Protocolo: medidas do lado esquerdo, média de três aferições. Exclusões incluíram edema/ascite, gestação/puerpério e membros amputados ou imobilizados. S = 1 masculino; S = 2 feminino. Confira a técnica das medidas e da meia envergadura nas referências do artigo.</p>}
      {m.metodoAltura==='chumlea1985' && <p className="note">Chumlea: somente 60–90 anos, estudo original em população branca dos EUA; avalie a transferência para o paciente. AJ em decúbito, joelho e tornozelo a 90°, do calcanhar à face anterior da coxa acima do joelho. Não aplicar com deformidade, amputação ou impossibilidade de posicionar o membro. A estimativa individual tem incerteza de aproximadamente ±6 cm.</p>}
      <label className="check" htmlFor={`${uid}-revisao`}><input id={`${uid}-revisao`} type="checkbox" checked={m.estimativaConferida==='sim'} onChange={e=>mudar('estimativaConferida',e.target.checked?'sim':'')}/><span>Conferi técnica, condições e aplicabilidade das equações · {indice}</span></label>
      {(['peso','altura'] as const).map(tipo=>{
        const resultado=r[tipo];if(!resultado.metodo)return null;
        return <div className="estimate-result" key={tipo}>
          <p><strong>{tipo==='peso'?'Peso estimado':'Altura estimada'}: {Number.isFinite(resultado.valor)?`${fmt(resultado.valor,1)} ${tipo==='peso'?'kg':'cm'}`:'pendente'}</strong></p>
          <p className="formula-expression">{resultado.metodo.expressao}</p>
          <a href={resultado.metodo.fonte.url} target="_blank" rel="noreferrer">{resultado.metodo.nome} · referência clínica</a>
          {resultado.pendencias.length>0 && <ul className="error-list">{resultado.pendencias.map(p=><li key={p}>{p}</li>)}</ul>}
          <button type="button" className="secondary small" disabled={!resultado.podeAplicar} onClick={()=>set(aplicarEstimativa(f,m,tipo))}>Usar {tipo==='peso'?'peso estimado':'altura estimada'} na avaliação · {indice}</button>
        </div>;
      })}
    </>}
  </details>;
}
