import { avaliar, versaoCalculo, numero, periodosAntropometria, estadosGlicemia, grausEdema, avaliarEstimativas, type Form, type OrigemEstimativa } from '@nutriuti/calc';
export const fmt = (x: number, c = 0) => Number.isFinite(x) ? x.toLocaleString('pt-BR', { maximumFractionDigits: c }) : 'não informado';
export const dataFmt = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR');
export const dataHoraFmt = (s:string) => s ? `${dataFmt(s.slice(0,10))} às ${s.slice(11,16)}` : 'não informada';
export function evolucao(f: Form) {
  const r = avaliar(f);
  if (r.erros.length) throw new Error('Corrija os campos antes de gerar o rascunho.');
  const metodo = f.metodo === 'ci' ? 'calorimetria indireta' : f.metodo === 'penn' ? r.pennVersao : `${f.kcalKg} kcal/kg/dia`;
  const origem=(s:OrigemEstimativa)=>`${s.tipo==='peso'?'PESO ESTIMADO APLICADO':'ALTURA ESTIMADA APLICADA'}: ${s.valorAplicado} ${s.tipo==='peso'?'kg':'cm'}; ${s.id} v${s.versao}; aferição ${dataHoraFmt(s.medida.dataHora)}; idade ${s.medida.idadeEstimativa} anos; sexo ${s.medida.sexoEstimativa}.`;
  return [
    `RASCUNHO PARA REVISÃO PROFISSIONAL · ${dataFmt(f.data)} · D${f.dia} de UTI`,
    r.origemPeso && origem(r.origemPeso),
    r.origemAltura && origem(r.origemAltura),
    f.edema==='sim' && `RETENÇÃO HÍDRICA / EDEMA: sim; grau depressível ${grausEdema[f.edemaGrau as keyof typeof grausEdema] || 'não graduado / não se aplica'}. Profundidade aproximada observada, sem desconto automático do peso.`,
    `Peso para energia: ${fmt(r.pesoCalc, 1)} kg (${f.base}); para proteína: ${fmt(r.pesoProt, 1)} kg.`,
    `Gasto ${f.metodo === 'ci' ? 'medido' : 'estimado'}: ${fmt(r.gasto)} kcal/dia (${metodo}). Meta individualizada: ${fmt(r.meta)} kcal/dia (${f.pct}%) e ${fmt(r.metaProt, 1)} g de proteína/dia.`,
    Number.isFinite(r.volume) ? `PLANEJAMENTO: fórmula ${f.formula || 'com composição manual'}; ${fmt(r.volume)} mL/dia em ${f.horas} h (${fmt(r.vazao, 1)} mL/h). Proteína total prevista: ${fmt(r.protPrescrita, 1)} g. Água livre da fórmula: ${fmt(r.agua)} mL (não equivale à necessidade hídrica).` : 'PLANEJAMENTO ENTERAL: incompleto.',
    `Água livre fora da fórmula prevista: ${Number.isFinite(r.acompanhamento.aguaFora) ? `${fmt(r.acompanhamento.aguaFora)} mL/24 h` : 'não informada'}. Quantidade registrada pelo profissional; não é necessidade hídrica calculada.`,
    `Energia não nutricional prevista: ${fmt(r.naoNutri)} kcal/dia.`,
    r.temOferta ? `REALIZADO EM 24 h: ${fmt(r.ofertaKcal)} kcal (${fmt(r.adequacaoKcal, 1)}% da meta) e ${fmt(r.ofertaProt, 1)} g de proteína (${fmt(r.adequacaoProt, 1)}%). Energia não nutricional real: ${fmt(r.naoNutriReal)} kcal. Déficit do dia: ${fmt(r.deficitKcal)} kcal e ${fmt(r.deficitProt, 1)} g.` : 'REALIZADO: balanço em aberto; oferta e déficit não consolidados.',
    Number.isFinite(r.imc) && `IMC descritivo: ${fmt(r.imc, 1)} kg/m²; não define isoladamente estado nutricional.`,
    Number.isFinite(r.perda) && `Variação de peso: ${fmt(r.perda, 1)}% de perda em ${f.mesesPerda} meses; interpretar retenção hídrica.`,
    Number.isFinite(r.tfg) && `TFG estimada CKD-EPI 2021: ${fmt(r.tfg, 1)} mL/min/1,73 m². Limitações no paciente crítico; não usar para diagnosticar LRA.`,
    (f.renalPotassio || f.renalSodio || f.renalColeta) && `ELETRÓLITOS DA AVALIAÇÃO RENAL: potássio ${fmt(r.acompanhamento.renalPotassio,2)} mEq/L; sódio ${fmt(r.acompanhamento.renalSodio,2)} mEq/L; coleta ${dataHoraFmt(f.renalColeta)}.`,
    ...r.acompanhamento.medidas.flatMap(m=>[
      `ANTROPOMETRIA · ${periodosAntropometria[m.periodo]} · ${dataHoraFmt(m.dataHora)}: AJ ${fmt(numero(m.aj),1)} cm; CB ${fmt(numero(m.cb),1)} cm; CP ${fmt(numero(m.cp),1)} cm;${m.ca?` CA ${fmt(numero(m.ca),1)} cm;`:''}${m.me?` meia envergadura ${fmt(numero(m.me),1)} cm;`:''} lado ${m.lado || 'não informado'}; edema ${m.edema==='sim'?'sim':m.edema==='nao'?'não':'não avaliado'}.${m.observacoes?` Observações: ${m.observacoes}`:''}`,
      ...Object.entries(avaliarEstimativas(m,f)).filter(([,v])=>v.metodo).map(([tipo,v])=>`ESTIMATIVA ${tipo.toUpperCase()}: ${fmt(v.valor,1)} ${tipo==='peso'?'kg':'cm'}; ${v.metodo!.id} v${v.metodo!.versao}; idade ${m.idadeEstimativa || 'não informada'}; sexo ${m.sexoEstimativa || 'não informado'}; condições impeditivas ${m.restricoesEstimativa || 'não avaliadas'}; conferência ${m.estimativaConferida || 'pendente'}. ${v.pendencias.join(' ')} Referência: ${v.metodo!.fonte.url}`),
    ]),
    (f.glicemiaValor || f.glicemiaEstado || f.glicemiaColeta) && `DESTRO: ${Number.isFinite(r.acompanhamento.glicemia)?`${fmt(r.acompanhamento.glicemia,1)} mg/dL`:'valor não informado'}; classificação clínica registrada: ${estadosGlicemia[f.glicemiaEstado as keyof typeof estadosGlicemia] || 'não avaliada'}; coleta ${dataHoraFmt(f.glicemiaColeta)}.`,
    ...r.quedas.filter(q => Number.isFinite(q.percentual)).map(q => `${q.nome}: variação basal–atual de ${fmt(q.percentual, 1)}% de queda (${q.faixa}); contexto temporal: ${f.diasRealimentacao || 'não informado'} dia(s).`),
    r.nutricional.iniciado && `TRIAGEM: ${r.nutricional.triagem ? `${r.nutricional.triagem.instrumento} · ${r.nutricional.triagem.pontos === null ? 'sem escore final' : `${r.nutricional.triagem.pontos}/${r.nutricional.triagem.maximo}`} · ${r.nutricional.triagem.classificacao}.` : 'instrumento não selecionado.'}`,
    ...(r.nutricional.triagem?.componentes ?? []).map(c=>`  ${c.nome}: ${c.pontos} ponto(s).`),
    ...(r.nutricional.triagem?.pendencias ?? []).map(p=>`PENDÊNCIA DE TRIAGEM: ${p}`),
    f.triagemFerramenta === 'nrs' && f.nrsEvidencia && `Evidências NRS-2002: ${f.nrsEvidencia}`,
    f.triagemFerramenta === 'nrs' && `NRS-2002, etapa inicial: IMC <20,5 ${f.nrsImc || 'não avaliado'}; perda em três meses ${f.nrsPerda || 'não avaliada'}; ingestão na semana ${f.nrsIngestao || 'não avaliada'}; doença grave ${f.nrsGrave || 'não avaliada'}.`,
    f.triagemFerramenta === 'mnutric' && `mNUTRIC sem IL-6: data da admissão ${f.nutricData || 'não informada'}; idade ${f.nutricIdade || 'não informada'}; APACHE II ${f.nutricApache || 'não informado'}; SOFA original ${f.nutricSofa || 'não informado'}; comorbidades ${f.nutricComorb || 'não informadas'}; dias antes da UTI ${f.nutricDias || 'não informados'}.`,
    r.nutricional.iniciado && `AVALIAÇÃO GLIM (consenso 2025): ${r.glim}.`,
    ...(r.nutricional.iniciado ? r.nutricional.glim.criterios.map(c=>`  ${c.nome}: ${{presente:'presente',ausente:'ausente',nao_avaliado:'não avaliado'}[c.estado]}.`) : []),
    ...(r.nutricional.iniciado ? r.nutricional.glim.pendencias.map(p=>`PENDÊNCIA GLIM: ${p}`) : []),
    f.glimMetodo && `Avaliação muscular: ${f.glimMetodo}; achado ${f.glimMedida || 'não informado'}; referência ${f.glimReferencia || 'não informada'}.`,
    f.glimIngestao && `Ingestão GLIM: ${f.glimIngestao}${f.glimIngestao === 'reduzida' ? `; ${f.glimIngestaoPct || 'percentual não informado'}% por ${f.glimIngestaoDias || 'duração não informada'} dia(s)` : ''}.`,
    f.glimAbsorcaoEvidencia && `Evidências de má assimilação: ${f.glimAbsorcaoEvidencia}`,
    f.glimInflamacaoEvidencia && `Evidências de inflamação: ${f.glimInflamacaoEvidencia}`,
    f.glimSuspeita === 'sim' && `Encaminhamento por suspeita clínica apesar da triagem: ${f.glimJustificativa || 'justificativa pendente'}.`,
    r.nutricional.iniciado && `GLIM: ${r.nutricional.glim.revisado ? 'revisão profissional registrada na ficha' : 'revisão profissional ainda pendente'}; não equivale a assinatura eletrônica.`,
    !r.nutricional.iniciado && (f.risco || f.glimFenotipo || f.glimEtiologia) && `AVALIAÇÃO LEGADA: risco ${f.risco || 'não avaliado'}, fenótipo ${f.glimFenotipo || 'não avaliado'}, etiologia ${f.glimEtiologia || 'não avaliada'}. Reavaliar pelos cinco critérios GLIM.`,
    f.evidencia && `Observações da avaliação nutricional: ${f.evidencia}`,
    f.pausa && `Interrupções: ${f.pausa}`,
    f.conduta && `Conduta registrada pelo profissional: ${f.conduta}`,
    ...r.alertas.map(a => `ATENÇÃO: ${a}`),
    `Motor de cálculo ${versaoCalculo}. Conferir composição dos produtos, contexto clínico e protocolo institucional antes de assinar.`,
  ].filter(Boolean).join('\n');
}
