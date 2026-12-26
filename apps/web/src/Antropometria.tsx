import { useId } from 'react';
import { lerAntropometria, medidaAntropometricaVazia, periodosAntropometria, fontes, type Form, type MedidaAntropometrica } from '@nutriuti/calc';
import Estimativas from './Estimativas';

export default function Antropometria({f,set,erro}:{f:Form;set:(f:Form)=>void;erro?:string}) {
  const uid=useId(), leitura=lerAntropometria(f.antropometria);
  const medidas=leitura.itens.length?leitura.itens:[medidaAntropometricaVazia('24h'),medidaAntropometricaVazia('48h'),medidaAntropometricaVazia()];
  const salvar=(novas:MedidaAntropometrica[])=>set({...f,antropometria:JSON.stringify(novas),glimRevisado:'',fechado:''});
  const mudar=(i:number,k:keyof MedidaAntropometrica,valor:string)=>salvar(medidas.map((m,j)=>j===i?{...m,estimativaConferida:k==='observacoes'?m.estimativaConferida:'',[k]:valor}:m));
  return <section className="anthropometry" aria-labelledby={`${uid}-titulo`}>
    <h3 id={`${uid}-titulo`}>Acompanhamento antropométrico · AJ, CB e CP</h3>
    <p className="muted">Organização solicitada pelo serviço: 24 horas, 48 horas e reavaliações a cada 7 dias da admissão. Registre a data/hora real da aferição; os períodos não calculam prazos automaticamente.</p>
    <p className="note">AJ: altura do joelho. CB: circunferência do braço. CP: circunferência da panturrilha. Todas em cm. Registre lado, edema e condições da medida para comparar as avaliações. <a href={fontes.antropometria.url} target="_blank" rel="noreferrer">Referência de avaliação antropométrica</a>.</p>
    {(erro || leitura.erro) && <p className="erro" role="alert">{erro || leitura.erro}</p>}
    <div className="anthro-list">{medidas.map((m,i)=><fieldset className="anthro-period" key={i}>
      <legend>{periodosAntropometria[m.periodo] || 'Período a revisar'}{m.periodo==='semanal'?` · registro ${medidas.slice(0,i+1).filter(x=>x.periodo==='semanal').length}`:''}</legend>
      <div className="grade">
        <label className="campo" htmlFor={`${uid}-${i}-data`}><span>Data/hora da medida · {i+1}</span><input id={`${uid}-${i}-data`} type="datetime-local" value={m.dataHora} onChange={e=>mudar(i,'dataHora',e.target.value)} /></label>
        <label className="campo" htmlFor={`${uid}-${i}-lado`}><span>Lado medido · {i+1}</span><select id={`${uid}-${i}-lado`} value={m.lado} onChange={e=>mudar(i,'lado',e.target.value)}><option value="">Não informado</option><option value="direito">Direito</option><option value="esquerdo">Esquerdo</option><option value="bilateral">Bilateral · detalhar observações</option></select></label>
        {([['aj','AJ · altura do joelho'],['cb','CB · circunferência do braço'],['cp','CP · circunferência da panturrilha']] as const).map(([k,t])=><label className="campo" key={k} htmlFor={`${uid}-${i}-${k}`}><span>{t} (cm) · {i+1}</span><input id={`${uid}-${i}-${k}`} inputMode="decimal" autoComplete="off" maxLength={16} value={m[k]} onChange={e=>mudar(i,k,e.target.value)}/></label>)}
        <label className="campo" htmlFor={`${uid}-${i}-edema`}><span>Edema no local da medida? · {i+1}</span><select id={`${uid}-${i}-edema`} value={m.edema} onChange={e=>mudar(i,'edema',e.target.value)}><option value="">Não avaliado</option><option value="sim">Sim</option><option value="nao">Não</option></select></label>
        <label className="campo full" htmlFor={`${uid}-${i}-obs`}><span>Condições e observações da aferição · {i+1}</span><textarea id={`${uid}-${i}-obs`} rows={2} maxLength={300} value={m.observacoes} onChange={e=>mudar(i,'observacoes',e.target.value)} placeholder="Técnica, lado de cada medida se necessário, impossibilidade de aferir…"/></label>
      </div>
      <Estimativas f={f} m={m} indice={i+1} mudar={(k,v)=>mudar(i,k,v)} set={set}/>
      {i>=3 && <button type="button" className="secondary small" onClick={()=>{if(window.confirm('Remover este registro semanal da ficha em edição?'))salvar(medidas.filter((_,j)=>j!==i));}}>Remover registro semanal {i-1}</button>}
    </fieldset>)}</div>
    <button type="button" className="secondary small" disabled={medidas.length>=104} onClick={()=>salvar([...medidas,medidaAntropometricaVazia()])}>Adicionar reavaliação semanal</button>
    <p className="muted">As medidas e a origem dos valores estimados permanecem na ficha ao abrir uma nova avaliação diária. As estimativas exigem aplicação explícita e não preenchem o critério muscular GLIM sem avaliação profissional.</p>
  </section>;
}
