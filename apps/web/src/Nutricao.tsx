import { useId } from 'react';
import { avaliarNutricional, fontes, type Campo, type Form, type TriagemResultado } from '@nutriuti/calc';
import { fmt } from './format';
const respostas:[string,string][]=[['','Não avaliado'],['sim','Sim'],['nao','Não']];
export function ResultadoTriagem({ r }: { r:TriagemResultado }) {
  return <div className="screening-result" aria-live="polite"><div className="summary-title"><h3>{r.instrumento}</h3><span className={`badge ${r.risco === true ? 'risk' : ''}`}>{r.pontos === null ? r.classificacao : `${r.pontos}/${r.maximo} · ${r.classificacao}`}</span></div>
    {r.componentes.length > 0 && <dl className="score-components">{r.componentes.map(c=><div key={c.nome}><dt>{c.nome}</dt><dd>{c.pontos} ponto(s)</dd></div>)}</dl>}
    {r.pendencias.length > 0 && <ul className="nutrition-pending">{r.pendencias.map(p=><li key={p}>{p}</li>)}</ul>}
    <p className="muted">{r.orientacao}</p>
  </div>;
}
export default function Nutricao({ f,set }: { f:Form; set:(f:Form)=>void }) {
  const uid=useId(), n=avaliarNutricional(f);
  const alterar=(k:Campo,v:string)=>set({...f,[k]:v,...(k !== 'glimRevisado' ? {glimRevisado:''} : {})});
  const campo=(k:Campo,label:string,hint?:string,type='text')=><label className="campo" key={k} htmlFor={`${uid}-${k}`}><span>{label}</span><input id={`${uid}-${k}`} type={type} inputMode={type === 'date' ? undefined : ['glimMetodo','glimMedida','glimReferencia'].includes(k) ? 'text' : 'decimal'} value={f[k]} maxLength={type === 'date' ? undefined : 300} autoComplete="off" aria-invalid={!!n.problemas[k as keyof typeof n.problemas]} aria-describedby={hint ? `${uid}-${k}-hint` : undefined} onChange={e=>alterar(k,e.target.value)} />{hint && <small id={`${uid}-${k}-hint`}>{hint}</small>}</label>;
  const select=(k:Campo,label:string,opcoes:[string,string][]=respostas)=><label className="campo" key={k} htmlFor={`${uid}-${k}`}><span>{label}</span><select id={`${uid}-${k}`} value={f[k]} onChange={e=>alterar(k,e.target.value)}>{opcoes.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  const texto=(k:Campo,label:string,hint?:string)=><label className="campo" key={k}><span>{label}</span><textarea rows={3} maxLength={4000} value={f[k]} onChange={e=>alterar(k,e.target.value)} />{hint && <small>{hint}</small>}</label>;
  const check=(k:Campo,label:string)=><label className="check"><input type="checkbox" checked={f[k] === 'sim'} onChange={e=>alterar(k,e.target.checked ? 'sim' : '')}/><span>{label}</span></label>;
  const estados={presente:'Presente',ausente:'Ausente',nao_avaliado:'Não avaliado'};
  return <div className="nutrition-panel">
    <div className="section-heading"><span className="section-number">06</span><div><h2>Triagens e avaliação GLIM</h2><p>Escolha o instrumento adotado no serviço. Pontos de triagem e critérios diagnósticos são apresentados separadamente.</p></div></div>
    <p className="note">Na UTI, escores baixos não afastam desnutrição ou necessidade de avaliação. Nenhum resultado altera as metas ou prescreve oferta automaticamente. Dados vazios permanecem pendentes.</p>
    <div className="nutrition-group">
      <h3>1. Instrumento de triagem</h3>
      {select('triagemFerramenta','Triagem utilizada nesta avaliação',[['','Selecione o instrumento'],['nrs','NRS-2002 · hospitalar'],['mnutric','mNUTRIC · risco na UTI, sem IL-6'],['must','MUST · adultos']])}
      {f.triagemFerramenta === 'nrs' && <>
        <p className="muted">Idade informada: {f.idade || 'pendente'} anos. A NRS-2002 acrescenta um ponto a partir de 70 anos na etapa final.</p>
        <h3>Etapa inicial</h3><div className="grade">{select('nrsImc','IMC abaixo de 20,5 kg/m²?')}{select('nrsPerda','Perdeu peso nos últimos três meses?')}{select('nrsIngestao','Ingestão reduzida na última semana?')}{select('nrsGrave','Doença grave, como em terapia intensiva?')}</div>
        <h3>Etapa final · quando alguma resposta inicial for sim</h3>
        <p className="muted">Classifique os domínios pela ficha clínica e selecione o maior grau aplicável em cada domínio. Os pontos não são inferidos apenas por estar internado na UTI.</p>
        <details className="criteria-help"><summary>Critérios de comprometimento nutricional (0–3)</summary><ul>
          <li><strong>0:</strong> sem comprometimento pelos critérios da ficha.</li>
          <li><strong>1:</strong> perda &gt;5% em três meses ou ingestão de 50–75% na semana anterior.</li>
          <li><strong>2:</strong> perda &gt;5% em dois meses; ou IMC 18,5–20,5 com condição geral prejudicada; ou ingestão de 25–60%.</li>
          <li><strong>3:</strong> perda &gt;5% em um mês ou &gt;15% em três meses; ou IMC &lt;18,5 com condição geral prejudicada; ou ingestão de 0–25%.</li>
        </ul><p>Faixas conforme a tabela publicada pela ESPEN em 2003; onde houver sobreposição, registre o maior grau aplicável.</p></details>
        <details className="criteria-help"><summary>Critérios de gravidade da doença (0–3)</summary><p>0: sem aumento de necessidades; 1: estresse leve, como fratura de quadril ou doença crônica com complicação; 2: estresse moderado, como cirurgia abdominal de grande porte ou AVC; 3: estresse grave, como traumatismo craniano, transplante de medula ou UTI com APACHE II &gt;10. A decisão do domínio é clínica.</p></details>
        <div className="grade">{select('nrsNutricao','Grau de comprometimento nutricional',[['','Não classificado'],['0','0 · ausente'],['1','1 · leve'],['2','2 · moderado'],['3','3 · grave']])}{select('nrsDoenca','Grau de gravidade da doença',[['','Não classificado'],['0','0 · ausente'],['1','1 · leve'],['2','2 · moderado'],['3','3 · grave']])}</div>
        {texto('nrsEvidencia','Achados que fundamentam os domínios NRS-2002','Registre período da perda, ingestão da semana anterior, condição geral e contexto da doença.')}
        <ResultadoTriagem r={n.nrs}/><a className="clinical-reference" href={fontes.nrs.url} target="_blank" rel="noreferrer">Ficha clínica NRS-2002 · ESPEN ↗</a>
      </>}
      {f.triagemFerramenta === 'mnutric' && <>
        <p className="note">Use dados da admissão, APACHE II e SOFA original previamente calculados pela equipe. Não substitua por APACHE III, qSOFA ou SOFA-2. O mNUTRIC não utiliza IL-6, IMC ou perda de peso.</p>
        <div className="grade">{campo('nutricData','Data da admissão na UTI',undefined,'date')}{campo('nutricIdade','Idade na admissão (anos)')}{campo('nutricApache','APACHE II na admissão (0–71)')}{campo('nutricSofa','SOFA original na admissão (0–24)')}{campo('nutricComorb','Número de comorbidades')}{campo('nutricDias','Dias de internação antes da UTI','Permite frações: 0,5 representa meio dia. Não é o dia atual de UTI.')}</div>
        {check('nutricConfirmado','Conferi a data e confirmei que os valores correspondem à admissão na UTI')}
        <ResultadoTriagem r={n.nutric}/><p className="muted"><a href={fontes.nutricOriginal.url} target="_blank" rel="noreferrer">Pontuação original</a> · <a href={fontes.mnutric.url} target="_blank" rel="noreferrer">Validação sem IL-6</a> · <a href={fontes.mnutricCorte.url} target="_blank" rel="noreferrer">Validação do corte ≥5</a></p>
      </>}
    </div>
    <div className="nutrition-group">
      <h3>2. Antropometria e história ponderal</h3>
      <p className="muted">Usa peso atual ({f.peso || 'pendente'} kg), altura ({f.altura || 'pendente'} cm) e idade ({f.idade || 'pendente'} anos) da etapa Paciente. IMC: {n.imc === null ? 'pendente' : fmt(n.imc,2)} kg/m². Pesos ideal e ajustado não entram na triagem ou no IMC da GLIM.</p>
      {select('antroConfiavel','Peso e altura são confiáveis e os pesos comparáveis?')}
      <p className="muted">Considere edema, ascite, ressuscitação volêmica e método de aferição. Sem confirmação, os critérios antropométricos não são concluídos.</p>
      {select('perdaInvoluntaria','Houve perda de peso involuntária?')}
      <div className="grade">{campo('pesoHabitual','Peso anterior comparável (kg)')}{campo('mesesPerda','Intervalo do peso anterior (meses)','GLIM distingue até seis meses e mais de seis; MUST exige 3–6 meses.')}</div>
      {n.perda !== null && <p className="lab-result">Variação ponderal calculada<strong>{fmt(n.perda,2)}% de perda</strong></p>}
      {f.triagemFerramenta === 'must' && <>
        {select('mustAgudo','Doença aguda E ausência de ingestão por mais de cinco dias, ocorrida ou prevista?')}
        <p className="muted">O efeito agudo exige as duas condições. Não pontue apenas por internação na UTI. Nenhuma perda involuntária = zero nesse componente, sem presumir o IMC ou a ingestão.</p>
        <ResultadoTriagem r={n.must}/><a className="clinical-reference" href={fontes.must.url} target="_blank" rel="noreferrer">MUST · BAPEN · instrumento e orientações ↗</a>
      </>}
    </div>
    <div className="nutrition-group">
      <h3>3. Avaliação GLIM · cinco critérios</h3>
      <p className="muted">Encaminhamento pela triagem selecionada acima. Se ela não apontar risco e persistir suspeita clínica, documente o motivo para prosseguir.</p>
      {check('glimSuspeita','Há suspeita clínica apesar de a triagem não indicar risco')}
      {f.glimSuspeita === 'sim' && texto('glimJustificativa','Justificativa clínica para prosseguir com GLIM')}
      <h3>Fenótipo · perda de peso e baixo IMC</h3>
      {select('glimPopulacao','Referência populacional para o baixo IMC',[['','Não definida'],['geral','Cortes gerais do consenso'],['asia','Cortes do consenso para população asiática']])}
      <p className="note">A perda usa a história acima e exige caráter involuntário. O IMC usa a idade e a referência selecionada. Os critérios são comparados sem arredondar os valores.</p>
      <h3>Fenótipo · massa muscular</h3>
      {select('glimMusculo','Massa muscular reduzida pela avaliação?')}
      <div className="grade">{campo('glimMetodo','Método de avaliação muscular','Ex.: TC, ultrassom, BIA ou exame físico conforme protocolo.')}{campo('glimMedida','Medida, unidade e/ou achado muscular')}{campo('glimReferencia','Referência utilizada para interpretar o achado','Método e referência devem ser adequados à população.')}</div>
      <p className="muted">Exige método, medida/achado e referência para concluir presença ou ausência. Força de preensão isolada não equivale a massa muscular. Não se aplica um corte muscular universal ou gravidade automática.</p>
      <h3>Etiologia · ingestão ou assimilação</h3>
      {select('glimIngestao','Ingestão alimentar em relação à necessidade',[['','Não avaliada'],['normal','Sem redução'],['reduzida','Reduzida · informar percentual e duração']])}
      {f.glimIngestao === 'reduzida' && <div className="grade">{campo('glimIngestaoPct','Ingestão (% da necessidade)')}{campo('glimIngestaoDias','Duração da redução (dias)')}</div>}
      {select('glimAbsorcao','Condição gastrointestinal com redução de assimilação/absorção?')}
      {f.glimAbsorcao === 'sim' && texto('glimAbsorcaoEvidencia','Condição gastrointestinal e evidências de má assimilação')}
      <h3>Etiologia · inflamação / carga da doença</h3>
      {select('glimInflamacao','Inflamação / carga da doença relevante confirmada?')}
      {f.glimInflamacao === 'sim' && texto('glimInflamacaoEvidencia','Condição clínica e evidências de inflamação','Julgamento clínico documentado; não se presume inflamação apenas por estar na UTI nem se usa albumina como critério GLIM.')}
      <div className="glim-result" aria-live="polite"><h3>Síntese GLIM</h3>
        {n.erros.length > 0 ? <p className="erro">Corrija as entradas inválidas antes de interpretar o resultado.</p> : <><p className="glim-conclusion">{n.glim.classificacao}</p><ul className="glim-criteria">{n.glim.criterios.map(c=><li key={c.id}><span>{c.nome}</span><span className={`criterion ${c.estado}`}>{estados[c.estado]}</span></li>)}</ul>
          {n.glim.pendencias.length > 0 && <ul className="nutrition-pending">{n.glim.pendencias.map(p=><li key={p}>{p}</li>)}</ul>}
          <p className="muted">{n.glim.orientacao}</p>
          {n.glim.status === 'criterios_presentes' && check('glimRevisado','Revisei os cinco critérios, suas evidências e a classificação apresentada')}
          {n.glim.revisado && <p className="status-inline">Revisão profissional registrada nesta ficha. Isso não representa assinatura eletrônica.</p>}
        </>}
      </div>
      <p className="muted"><a href={fontes.glim2025.url} target="_blank" rel="noreferrer">Consenso GLIM · atualização de 2025</a>. A gravidade é baseada na perda de peso e/ou IMC. Redução muscular isolada pode preencher o fenótipo, mas sua gravidade fica indeterminada.</p>
      {texto('evidencia','Observações da avaliação nutricional')}
      {(f.risco || f.glimFenotipo || f.glimEtiologia) && <details><summary>Registro da versão anterior · preservado</summary><p className="muted">Risco informado: {f.risco || 'não avaliado'}; fenótipo: {f.glimFenotipo || 'não avaliado'}; etiologia: {f.glimEtiologia || 'não avaliado'}. Esses marcadores antigos não substituem as triagens e os cinco critérios da nova avaliação.</p></details>}
    </div>
    {n.erros.length > 0 && <div className="nutrition-errors" role="alert"><h3>Entradas a corrigir</h3><ul>{Object.entries(n.problemas).map(([k,e])=><li key={k}><a href={`#${uid}-${k}`}>{e}</a></li>)}</ul></div>}
  </div>;
}
