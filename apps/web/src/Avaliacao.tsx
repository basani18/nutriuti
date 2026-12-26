import { useId, useState } from 'react';
import { avaliar, previstoCampos, realizadoCampos, fontes, estadosGlicemia, grausEdema, type Campo, type Form } from '@nutriuti/calc';
import { fmt } from './format';
import type { Formula } from '@nutriuti/calc';
import Nutricao from './Nutricao';
import Antropometria from './Antropometria';
const etapas = ['Paciente', 'Metas', 'Planejamento', 'Realizado', 'Monitoramento', 'Nutrição'] as const;
export default function Avaliacao({ f, set, formulas }: { f: Form; set: (f: Form) => void; formulas: Formula[] }) {
  const [etapa, setEtapa] = useState(0), [verErros, setVerErros] = useState(false);
  const uid = useId();
  const r = avaliar(f), valido = !r.erros.length, alertasVisiveis = !r.erros.length ? r.alertas : r.acompanhamento.alertas;
  const mudar = (k: Campo, valor: string) => set({ ...f, [k]: valor, glimRevisado:'', ...(k==='peso'?{pesoEstimativa:'',antroConfiavel:''}:{}), ...(k==='altura'?{alturaEstimativa:'',antroConfiavel:''}:{}), ...(k==='edema' && valor!=='sim'?{edemaGrau:''}:{}), ...(k !== 'fechado' ? { fechado: '' } : {}), ...(['dens','protL','agua'].includes(k) ? { formula:'' } : {}) });
  const erro = (k: Campo) => (verErros || f[k] !== '') && r.problemas[k];
  const campo = (k: Campo, label: string, hint?: string, type = 'text') => <label className="campo" key={k} htmlFor={`${uid}-${k}`}>
    <span>{label}</span><input id={`${uid}-${k}`} type={type} inputMode={type === 'date' || type === 'datetime-local' ? undefined : 'decimal'} autoComplete="off" value={f[k]} maxLength={type === 'date' || type === 'datetime-local' ? undefined : 16}
      aria-invalid={!!erro(k)} aria-describedby={hint || erro(k) ? `${uid}-${k}-ajuda` : undefined} onChange={e => mudar(k, e.target.value)} />
    {(hint || erro(k)) && <small id={`${uid}-${k}-ajuda`} className={erro(k) ? 'erro' : ''}>{erro(k) || hint}</small>}
  </label>;
  const escolha = (k: Campo, label: string, opcoes: [string, string][], hint?: string) => <label className="campo" key={k} htmlFor={`${uid}-${k}`}>
    <span>{label}</span><select id={`${uid}-${k}`} value={f[k]} aria-invalid={!!erro(k)} aria-describedby={hint || erro(k) ? `${uid}-${k}-ajuda` : undefined} onChange={e => mudar(k, e.target.value)}>
      {opcoes.map(([v,t]) => <option key={v} value={v}>{t}</option>)}
    </select>{(hint || erro(k)) && <small id={`${uid}-${k}-ajuda`} className={erro(k) ? 'erro' : ''}>{erro(k) || hint}</small>}
  </label>;
  const simNao = (k: Campo, label: string) => escolha(k, label, [['','Não avaliado'],['sim','Sim'],['nao','Não']]);
  const zerarVazios = (keys: readonly Campo[]) => set({ ...f, fechado:'', glimRevisado:'', ...Object.fromEntries(keys.filter(k => !f[k].trim()).map(k => [k,'0'])) });
  const secao = (numero: string, titulo: string, texto: string) => <div className="section-heading"><span className="section-number">{numero}</span><div><h2>{titulo}</h2><p>{texto}</p></div></div>;
  return <div className="avaliacao-layout">
    <section className="assessment">
      <div className="steps" aria-label="Etapas da avaliação">{etapas.map((e,i) => <button key={e} type="button" aria-current={etapa === i ? 'step' : undefined} onClick={() => setEtapa(i)}><span>{i + 1}</span>{e}</button>)}</div>
      <div className="card form-card">
        {etapa === 0 && <>
          {secao('01', 'Contexto do paciente', 'Comece pelos dados que dão contexto ao cálculo.')}
          <div className="grade">
            {campo('data','Data de referência',undefined,'date')}{campo('dia','Dia de UTI *')}
            {campo('idade','Idade (anos) *','Uso exclusivo em adultos, a partir de 18 anos.')}{escolha('sexo','Sexo para as equações',[['','Não informado'],['F','Feminino'],['M','Masculino']])}
            {campo('peso','Peso atual (kg) *')}{campo('altura','Altura (cm)','Obrigatória para IMC, peso de referência e Penn State.')}
            {simNao('edema','Retenção hídrica / edema?')}
            {f.edema==='sim' && escolha('edemaGrau','Grau do edema depressível (mm)',[['','Não graduado / não se aplica'],...Object.entries(grausEdema)],'Profundidade aproximada da depressão à digitopressão. Para edema não depressível, mantenha sem graduação e descreva a avaliação.')}
            {simNao('instavel','Instabilidade hemodinâmica?')}
            {simNao('vm','Ventilação mecânica invasiva?')}
          </div>
          {f.edema==='sim' && <p className="muted">Grau de edema registrado por observação clínica; não desconta kg do peso. <a href={fontes.edema.url} target="_blank" rel="noreferrer">Escala de edema depressível</a>.</p>}
          {(['peso','altura'] as const).map(tipo=>f[tipo==='peso'?'pesoEstimativa':'alturaEstimativa'] && <p className={r.problemas[tipo==='peso'?'pesoEstimativa':'alturaEstimativa']?'erro':'note'} key={tipo}><strong>{tipo==='peso'?'Peso ESTIMADO':'Altura ESTIMADA'}</strong> · {(tipo==='peso'?r.origemPeso:r.origemAltura)?.id || 'origem a revisar'} · {r.problemas[tipo==='peso'?'pesoEstimativa':'alturaEstimativa'] || 'Valor aplicado a partir da antropometria. Alterar o campo manualmente remove esta origem; revise a confiabilidade para GLIM.'}</p>)}
          <div className="note">Avalie perfusão, tolerância gastrointestinal, risco de aspiração e fase da doença com a equipe. O aplicativo calcula quantidades; a decisão de iniciar ou avançar a terapia é profissional.</div>
          <Antropometria f={f} set={set} erro={r.problemas.antropometria}/>
        </>}
        {etapa === 1 && <>
          {secao('02','Metas individualizadas','Registre o método e a meta definidos na avaliação clínica.')}
          <div className="grade">
            {escolha('base','Peso para energia',[['atual','Atual'],['seco','Seco informado'],['ideal','Referência · IMC 25'],['ajustado','Ajustado ESPEN · obesidade']])}
            {f.base === 'seco' && campo('pesoSeco','Peso seco (kg) *')}
            {escolha('metodo','Método energético',[['kcalkg','Estimativa por kcal/kg'],['ci','Calorimetria indireta'],['penn','Penn State · VM invasiva']])}
            {f.metodo === 'ci' && campo('ci','Gasto medido (kcal/dia) *')}
            {f.metodo === 'kcalkg' && campo('kcalKg','Energia (kcal/kg/dia) *')}
            {f.metodo === 'penn' && <>{campo('ve','Volume-minuto (L/min) *')}{campo('tmax','Temperatura máxima de 24 h (°C) *')}</>}
            {campo('pct','Percentual do gasto para hoje (%) *','Aplicado à energia; não reduz automaticamente a meta proteica.')}
            {campo('protKg','Proteína (g/kg/dia) *')}{campo('pesoProt','Peso específico para proteína (kg)','Opcional: vazio utiliza o peso de cálculo energético.')}
          </div>
          <div className="note">Priorize calorimetria. A progressão energética e proteica depende da fase clínica e da tolerância. Não há meta pré-selecionada. <a href={fontes.espen.url} target="_blank" rel="noreferrer">Consultar ESPEN</a>.</div>
          {['ideal','ajustado'].includes(f.base) && <p className="note">Referência = 25 × altura² em metros. Ajustado = referência + 0,33 × (peso atual − referência), apenas com IMC ≥ 30. <a href={fontes.peso.url} target="_blank" rel="noreferrer">Método ESPEN 2019</a>.</p>}
        </>}
        {etapa === 2 && <>
          {secao('03','Planejamento de oferta','Projeção para as próximas 24 horas, separada do que foi administrado.')}
          <label className="campo">Fórmula do catálogo<select value={formulas.find(x => x.nome === f.formula)?.id || ''} onChange={e => {
            const x = formulas.find(y => y.id === e.target.value);
            if (x) set({ ...f, fechado:'', glimRevisado:'', formula: x.nome, dens: x.dens, protL: x.protL, agua: x.agua });
            else mudar('formula','');
          }}><option value="">Composição manual / selecionar fórmula</option>{formulas.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
          <div className="grade">
            {campo('dens','Densidade energética (kcal/mL)')}{campo('protL','Proteína da fórmula (g/L)')}
            {campo('agua','Água livre da fórmula (%)','Opcional: conferir no rótulo.')}{campo('horas','Horas previstas de dieta (h/dia)')}
            {campo('aguaFora','Água livre fora da fórmula (mL/24 h)','Quantidade prevista definida pelo profissional. Vazio significa não informado; use zero quando ausente.')}
          </div>
          <h3>Outras fontes previstas</h3>
          <p className="muted">Reserve a energia e proteína de outras vias e módulos antes de calcular o volume enteral.</p>
          <div className="grade">
            {campo('propofol','Propofol 1% previsto (mL/h)')}{campo('propHoras','Horas previstas de propofol (h/dia)')}
            {campo('glicose','Dextrose IV prevista fora da NP (g/dia)')}
            {campo('complementoKcal','Energia complementar prevista (kcal/dia)','Total de via oral, NP e módulos. Não repetir propofol nem dextrose acima.')}
            {campo('complementoProt','Proteína complementar prevista (g/dia)')}
          </div>
          <button className="secondary small" onClick={() => zerarVazios(previstoCampos)}>Confirmar como zero as fontes previstas vazias</button>
          <div className="note">Propofol: 1,1 kcal/mL para a emulsão referenciada. Dextrose IV: 3,4 kcal/g. Confira a apresentação utilizada. Água livre calculada não é uma prescrição de hidratação.</div>
        </>}
        {etapa === 3 && <>
          {secao('04','Balanço realizado','Use os volumes e nutrientes efetivamente administrados em 24 horas.')}
          <div className="grade">
            {campo('infundido','Volume enteral realizado (mL/24 h)')}{campo('propVolume','Volume real de propofol (mL/24 h)','Não é a velocidade em mL/h.')}
            {campo('glicoseReal','Dextrose IV realizada fora da NP (g/24 h)')}
            {campo('modulo','Proteína de módulo realizada (g/24 h)','Gramas de proteína, não gramas de pó.')}{campo('moduloKcal','Energia de módulo realizada (kcal/24 h)','Utilize o valor energético total do rótulo.')}
            {campo('oralKcal','Energia oral realizada (kcal/24 h)')}{campo('oralProt','Proteína oral realizada (g/24 h)')}
            {campo('pnKcal','Energia parenteral total realizada (kcal/24 h)','Inclua aminoácidos e lipídios no total informado da NP.')}{campo('pnProt','Proteína parenteral realizada (g/24 h)')}
          </div>
          <p className="note">Não repita dextrose da NP no campo de dextrose IV. Não registre o mesmo módulo na oferta oral e no campo de módulo. Vazios permanecem desconhecidos.</p>
          <button className="secondary small" onClick={() => zerarVazios(realizadoCampos.filter(k => k !== 'infundido'))}>Confirmar como zero as fontes realizadas vazias</button>
          <label className="check"><input type="checkbox" checked={f.fechado === 'sim'} onChange={e => mudar('fechado', e.target.checked ? 'sim' : '')} /><span>Conferi todas as fontes e o período completo de 24 horas</span></label>
          <label className="campo">Motivos de interrupção da dieta<textarea rows={3} maxLength={2000} value={f.pausa} onChange={e => mudar('pausa',e.target.value)} placeholder="Ex.: procedimentos, intolerância, perda de acesso…" /></label>
        </>}
        {etapa === 4 && <>
          {secao('05','Monitoramento e avaliação','Registre achados e contexto. Os alertas apoiam a revisão profissional.')}
          <h3>Eletrólitos e realimentação</h3>
          <div className="grade">
            {campo('fosBase','Fósforo basal (mg/dL)')}{campo('fosAtual','Fósforo atual (mg/dL)')}
            {campo('kBase','Potássio basal (mEq/L)')}{campo('kAtual','Potássio atual (mEq/L)')}
            {campo('mgBase','Magnésio basal (mg/dL)')}{campo('mgAtual','Magnésio atual (mg/dL)')}
            {campo('diasRealimentacao','Dias desde reintrodução/aumento calórico','Confirme que a queda ocorreu nesse intervalo.')}
          </div>
          {r.quedas.filter(q => Number.isFinite(q.percentual)).map(q => <p className="lab-result" key={q.nome}>{q.nome}<strong>{fmt(q.percentual,1)}% de queda · {q.faixa}</strong></p>)}
          <p className="note">Quedas laboratoriais não confirmam síndrome isoladamente. Investigue outras causas, repercussão orgânica e tiamina; registre o momento da coleta. <a href={fontes.realimentacao.url} target="_blank" rel="noreferrer">Consenso ASPEN</a>.</p>
          <h3>Função renal</h3><div className="grade">
            {escolha('renal','Contexto renal',[['','Estabilidade não confirmada'],['estavel','Função estável confirmada'],['instavel','Instável / LRA suspeita'],['trs','Terapia renal substitutiva']])}
            {campo('creat','Creatinina (mg/dL)')}
            {campo('renalPotassio','Potássio · função renal (mEq/L)')}
            {campo('renalSodio','Sódio · função renal (mEq/L)')}
            {campo('renalColeta','Data/hora da coleta renal',undefined,'datetime-local')}
          </div>
          <p className="muted">TFG estimada: {valido ? fmt(r.tfg,1) : 'corrija os campos'} mL/min/1,73 m². Não aplicável à LRA ou TRS e limitada no paciente crítico.</p>
          <p className="muted">Os eletrólitos desta seção são registros da avaliação renal. O cálculo de queda na realimentação usa os pares basal–atual da seção acima.</p>
          <h3>Destro · glicemia capilar</h3>
          <div className="grade">
            {campo('glicemiaValor','Destro (mg/dL)')}
            {campo('glicemiaColeta','Data/hora do Destro',undefined,'datetime-local')}
            {escolha('glicemiaEstado','Classificação clínica do Destro',[['','Não avaliado'],...Object.entries(estadosGlicemia)],'Escolha registrada pelo profissional; não equivale à meta glicêmica da UTI.')}
          </div>
          {r.acompanhamento.alertas.map(a=><p key={a} className="note erro" role="alert">{a}</p>)}
          <p className="note">Glicemia &lt;70 mg/dL exige atenção imediata da equipe; &lt;54 mg/dL corresponde à hipoglicemia nível 2. Interprete a leitura no contexto clínico e siga o protocolo institucional. <a href={fontes.diabetes.url} target="_blank" rel="noreferrer">ADA 2026</a>.</p>
          <p className="note">As triagens NRS-2002, mNUTRIC, MUST e a avaliação dos cinco critérios GLIM estão na etapa Nutrição.</p>
          <label className="campo">Conduta e plano de acompanhamento<textarea rows={4} maxLength={4000} value={f.conduta} onChange={e => mudar('conduta',e.target.value)} placeholder="Conduta definida pelo profissional e pontos para a próxima avaliação…" /></label>
        </>}
        {etapa === 5 && <Nutricao f={f} set={set}/>}
        <div className="step-footer"><span>* Campos obrigatórios para o resumo</span><div className="linha">{etapa > 0 && <button className="secondary small" onClick={() => setEtapa(etapa - 1)}>Anterior</button>}{etapa < 5 && <button className="primary small" onClick={() => setEtapa(etapa + 1)}>Continuar <span aria-hidden="true">→</span></button>}</div></div>
      </div>
    </section>
    <aside className="summary" aria-label="Resumo da avaliação">
      <div className="card summary-card"><div className="summary-title"><h2>Resumo do dia</h2><span className={`badge ${valido ? 'success' : ''}`}>{valido ? 'Calculado' : 'Em preenchimento'}</span></div>
        {!valido ? <div className="summary-empty"><span className="summary-icon" aria-hidden="true">↗</span><h3>Uma avaliação começa com contexto.</h3><p>Preencha os dados do paciente e as metas para visualizar os resultados.</p><button className="text-button" onClick={() => setVerErros(!verErros)}>{verErros ? 'Ocultar' : 'Ver'} pendências ({r.erros.length})</button>{verErros && <ul className="error-list">{r.erros.map(e => <li key={e}>{e}</li>)}</ul>}</div> : <>
          <div className="summary-metric"><span>Meta energética</span><strong>{fmt(r.meta)} <small>kcal/dia</small></strong><p>{fmt(r.gasto)} kcal {f.metodo === 'ci' ? 'medidas' : 'estimadas'} × {f.pct}%</p></div>
          <div className="summary-metric"><span>Meta proteica</span><strong>{fmt(r.metaProt,1)} <small>g/dia</small></strong><p>{f.protKg} g/kg · peso de {fmt(r.pesoProt,1)} kg</p></div>
          <div className="summary-section"><h3>Planejamento enteral</h3><dl><div><dt>Volume</dt><dd>{fmt(r.volume)} mL/dia</dd></div><div><dt>Velocidade</dt><dd>{fmt(r.vazao,1)} mL/h</dd></div><div><dt>Proteína total prevista</dt><dd>{fmt(r.protPrescrita,1)} g</dd></div><div><dt>Lacuna proteica prevista</dt><dd>{fmt(r.lacunaProt,1)} g</dd></div><div><dt>Água livre da fórmula</dt><dd>{fmt(r.agua)} mL/24 h</dd></div><div><dt>Água livre fora da fórmula</dt><dd>{fmt(r.acompanhamento.aguaFora)} mL/24 h</dd></div><div><dt>Não nutricionais previstas</dt><dd>{fmt(r.naoNutri)} kcal</dd></div></dl></div>
          <div className="summary-section"><div className="summary-title"><h3>Realizado · 24 horas</h3><span className="badge">{r.temOferta ? 'Conferido' : 'Em aberto'}</span></div>{r.temOferta ? <><div className="delivery"><span>Energia</span><strong>{fmt(r.ofertaKcal)} kcal <small>· {fmt(r.adequacaoKcal,1)}%</small></strong></div><div className="delivery"><span>Proteína</span><strong>{fmt(r.ofertaProt,1)} g <small>· {fmt(r.adequacaoProt,1)}%</small></strong></div><p className="muted">Déficit do dia: {fmt(r.deficitKcal)} kcal e {fmt(r.deficitProt,1)} g.</p></> : <p className="muted">Conclua e confira o balanço para calcular oferta, adequação e déficit.</p>}</div>
          <p className="summary-foot">Peso energético {fmt(r.pesoCalc,1)} kg · IMC {fmt(r.imc,1)} kg/m²</p>
        </>}
      </div>
      {alertasVisiveis.length > 0 && <div className="card alerts"><h3>Pontos de atenção <span>{alertasVisiveis.length}</span></h3><ul>{alertasVisiveis.map(a => <li key={a}>{a}</li>)}</ul></div>}
      {valido && r.pendencias.length > 0 && <div className="card pending"><h3>Para completar</h3><ul>{r.pendencias.map(p => <li key={p}>{p}</li>)}</ul></div>}
      {r.nutricional.iniciado && <div className="card nutrition-summary"><h3>Triagem e GLIM</h3>{r.nutricional.erros.length ? <p className="erro">Corrija as entradas da avaliação nutricional.</p> : <>{r.nutricional.triagem && <p><strong>{r.nutricional.triagem.instrumento}: {r.nutricional.triagem.pontos ?? '—'}</strong><br/>{r.nutricional.triagem.classificacao}</p>}<p>{r.nutricional.glim.classificacao}</p><button className="text-button" onClick={()=>setEtapa(5)}>Ver critérios e evidências →</button></>}</div>}
      <p className="privacy-note">Dados deste cálculo ficam apenas nesta sessão até você salvar no prontuário.</p>
    </aside>
  </div>;
}
