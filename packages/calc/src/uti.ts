import { entre, numero, mifflin, vig, type Sexo } from './core';
import { avaliarNutricional, nutriVazio, type CampoNutri } from './nutrition';
import { acompanhamentoVazio, avaliarAcompanhamento, type CampoAcompanhamento } from './acompanhamento';
import { conferirOrigemEstimativa } from './estimativas';
export const campos = ['peso','altura','idade','pesoSeco','dia','ci','kcalKg','ve','tmax','pct','protKg','pesoProt',
  'propofol','propHoras','glicose','complementoKcal','complementoProt','dens','protL','agua','horas',
  'infundido','modulo','moduloKcal','propVolume','glicoseReal','oralKcal','oralProt','pnKcal','pnProt',
  'fosBase','fosAtual','kBase','kAtual','mgBase','mgAtual','diasRealimentacao','creat','pesoHabitual','mesesPerda'] as const;
export type Campo = (typeof campos)[number] | CampoNutri | CampoAcompanhamento | 'sexo' | 'metodo' | 'base' | 'pausa' | 'formula' | 'data' | 'renal' | 'vm' | 'edema' | 'fechado' | 'instavel' | 'risco' | 'glimFenotipo' | 'glimEtiologia' | 'evidencia' | 'conduta';
export type Form = Record<Campo, string>;
export const dataLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const vazio = (): Form => ({
  ...(Object.fromEntries(campos.map((c) => [c, ''])) as Form),
  ...nutriVazio(),
  ...acompanhamentoVazio(),
  sexo: '', metodo: 'kcalkg', base: 'atual', pausa: '', formula: '', data: dataLocal(), renal: '', vm: '', edema: '', fechado: '', instavel: '', risco: '', glimFenotipo: '', glimEtiologia: '', evidencia: '', conduta: '',
});
/** Referência nutricional IMC 25, ESPEN 2019; não é peso predito ventilatório. */
export const pesoIdeal = (altura: number) => 25 * (altura / 100) ** 2;
export const pesoAjustado = (peso: number, altura: number) => pesoIdeal(altura) + 0.33 * (peso - pesoIdeal(altura));
export const pennState = (mif: number, ve: number, tmax: number, idade: number, imc: number) =>
  idade >= 60 && imc >= 30 ? mif * 0.71 + tmax * 85 + ve * 64 - 3085 : mif * 0.96 + ve * 31 + tmax * 167 - 6212;
export const ckdEpi = (cr: number, idade: number, sexo: Sexo) => {
  const k = sexo === 'F' ? 0.7 : 0.9, a = sexo === 'F' ? -0.241 : -0.302;
  return 142 * Math.min(cr / k, 1) ** a * Math.max(cr / k, 1) ** -1.2 * 0.9938 ** idade * (sexo === 'F' ? 1.012 : 1);
};
export const quedaPercentual = (base: number, atual: number) => base > 0 && atual >= 0 ? (base - atual) / base * 100 : NaN;
/** Variação laboratorial, sem diagnóstico de síndrome. 20% pertence à faixa moderada. */
export const realimentacao = (base: number, atual: number) => {
  const q = quedaPercentual(base, atual);
  return !Number.isFinite(q) ? 'não avaliada' : q > 30 ? 'acentuada' : q >= 20 ? 'moderada' : q >= 10 ? 'leve' : 'sem queda relevante';
};
export const perdaPeso = (habitual: number, atual: number) => quedaPercentual(habitual, atual);
export const adequacao = (oferta: number, meta: number) => Number.isFinite(oferta) && meta > 0 ? oferta / meta * 100 : NaN;
export const realizadoCampos = ['infundido','modulo','moduloKcal','propVolume','glicoseReal','oralKcal','oralProt','pnKcal','pnProt'] as const;
export const previstoCampos = ['propofol','propHoras','glicose','complementoKcal','complementoProt'] as const;
export function avaliar(f: Form) {
  f = { ...nutriVazio(), ...acompanhamentoVazio(), ...f };
  const erros: string[] = [], alertas: string[] = [], pendencias: string[] = [];
  const problemas: Partial<Record<Campo, string>> = {};
  const erro = (k: Campo, msg: string) => { if (!problemas[k]) { problemas[k] = msg; erros.push(msg); } };
  const ler = (k: Campo, label: string, min: number, max: number, obrigatorio = false, inteiro = false) => {
    if (!f[k].trim() && !obrigatorio) return NaN;
    const x = numero(f[k]);
    if (!entre(x, min, max) || (inteiro && !Number.isInteger(x))) erro(k, `${label}: informe ${inteiro ? 'um inteiro ' : ''}entre ${min.toLocaleString('pt-BR')} e ${max.toLocaleString('pt-BR')}.`);
    return entre(x, min, max) && (!inteiro || Number.isInteger(x)) ? x : NaN;
  };
  const opcao = (k: Campo, permitidos: string[], obrigatorio = false) => {
    if ((obrigatorio || f[k]) && !permitidos.includes(f[k])) erro(k, `Confira a seleção de ${k}.`);
  };
  opcao('metodo', ['ci','kcalkg','penn'], true); opcao('base', ['atual','seco','ideal','ajustado'], true);
  opcao('sexo', ['M','F']); opcao('renal', ['estavel','instavel','trs']); opcao('fechado', ['sim']);
  for (const k of ['vm','edema','instavel','risco','glimFenotipo','glimEtiologia'] as const) opcao(k, ['sim','nao']);
  const data = new Date(`${f.data}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.data) || !Number.isFinite(data.getTime()) || dataLocal(data) !== f.data || f.data > dataLocal()) erro('data', 'Informe uma data válida, até hoje.');
  const peso = ler('peso', 'Peso atual (kg)', 25, 350, true);
  const idade = ler('idade', 'Idade (anos, apenas adultos)', 18, 120, true, true);
  const altura = ler('altura', 'Altura (cm)', 120, 230, ['ideal','ajustado'].includes(f.base) || f.metodo === 'penn');
  const dia = ler('dia', 'Dia de UTI', 1, 3650, true, true);
  const imc = peso / (altura / 100) ** 2;
  const seco = ler('pesoSeco', 'Peso seco (kg)', 25, 350, f.base === 'seco');
  const pesoCalc = f.base === 'seco' ? seco : f.base === 'ideal' ? pesoIdeal(altura) : f.base === 'ajustado' ? pesoAjustado(peso, altura) : peso;
  if (f.base === 'ajustado' && imc < 30) erro('base', 'Peso ajustado ESPEN disponível apenas com IMC ≥ 30.');
  if (f.edema === 'sim' && f.base === 'atual') alertas.push('Retenção hídrica informada: o peso atual pode distorcer as estimativas. Reavalie o peso de cálculo.');
  if (imc >= 30 && f.base === 'atual') alertas.push('IMC ≥ 30: individualize os pesos usados para energia e proteína; priorize calorimetria.');
  let gasto = NaN;
  if (f.metodo === 'ci') gasto = ler('ci', 'Calorimetria (kcal/dia)', 300, 8000, true);
  if (f.metodo === 'kcalkg') gasto = ler('kcalKg', 'Energia (kcal/kg/dia)', 5, 50, true) * pesoCalc;
  if (f.metodo === 'penn') {
    if (!['M','F'].includes(f.sexo)) erro('sexo', 'Penn State exige sexo para a equação de Mifflin.');
    if (f.vm !== 'sim') erro('vm', 'Penn State exige ventilação mecânica invasiva confirmada.');
    const ve = ler('ve', 'Volume-minuto (L/min)', 2, 40, true), t = ler('tmax', 'Temperatura máxima (°C)', 32, 43, true);
    gasto = pennState(mifflin({ peso, altura, idade, sexo: f.sexo as Sexo }), ve, t, idade, imc);
    if (Number.isFinite(gasto) && gasto <= 0) erro('metodo', 'A equação produziu gasto não positivo; revise os dados e o método.');
  }
  const percentual = ler('pct', 'Percentual da meta energética', 10, 100, true);
  const meta = gasto * percentual / 100;
  const pesoProteina = ler('pesoProt', 'Peso específico para proteína (kg)', 25, 350);
  const pesoProt = f.pesoProt ? pesoProteina : pesoCalc;
  const metaProt = ler('protKg', 'Proteína (g/kg/dia)', 0.2, 3, true) * pesoProt;
  if (dia <= 7 && f.metodo !== 'ci' && percentual > 70) alertas.push('Primeira semana com gasto estimado: a ESPEN favorece oferta hipocalórica. Revise o percentual e a fase clínica.');
  if (f.instavel === 'sim') alertas.push('Instabilidade hemodinâmica informada: avaliar segurança e via da terapia com a equipe antes de avançar a oferta. O cálculo não libera infusão.');
  const prop = ler('propofol', 'Propofol previsto (mL/h)', 0, 100);
  const propHoras = ler('propHoras', 'Horas previstas de propofol', 0, 24, prop > 0);
  const glicose = ler('glicose', 'Dextrose IV prevista (g/dia)', 0, 1000);
  const complementoKcal = ler('complementoKcal', 'Energia complementar prevista (kcal/dia)', 0, 8000);
  const complementoProt = ler('complementoProt', 'Proteína complementar prevista (g/dia)', 0, 500);
  if (complementoProt > 0 && complementoKcal === 0) erro('complementoKcal', 'Confira a energia complementar prevista: há proteína informada com zero kcal.');
  const naoNutri = (prop === 0 ? 0 : prop * propHoras * 1.1) + glicose * 3.4;
  const reservado = naoNutri + complementoKcal;
  if (!Number.isFinite(reservado) || !Number.isFinite(complementoProt)) pendencias.push('Planejamento: informe as fontes complementares previstas; use zero quando ausentes.');
  if (reservado > meta) alertas.push('Fontes complementares previstas superam a meta energética. O volume enteral calculado é zero; revise o plano e a proteína.');
  const dens = ler('dens', 'Densidade energética (kcal/mL)', 0.1, 3);
  const protL = ler('protL', 'Proteína da fórmula (g/L)', 0, 300);
  const horas = ler('horas', 'Horas previstas de dieta', 1, 24);
  const agua = ler('agua', 'Água livre da fórmula (%)', 0, 100);
  const temDieta = [dens, protL, horas].every(Number.isFinite);
  if (!temDieta) pendencias.push('Planejamento enteral: informe densidade, proteína e horas de infusão.');
  const volume = temDieta && Number.isFinite(reservado) && Number.isFinite(complementoProt) ? Math.max(0, meta - reservado) / dens : NaN;
  const protPrescrita = volume * protL / 1000 + complementoProt;
  const completo = f.fechado === 'sim';
  const infundido = ler('infundido', 'Volume enteral realizado (mL/24 h)', 0, 10000, completo);
  const modulo = ler('modulo', 'Proteína de módulo realizada (g/24 h)', 0, 300, completo);
  const moduloKcal = ler('moduloKcal', 'Energia de módulo realizada (kcal/24 h)', 0, 2000, completo);
  const propVolume = ler('propVolume', 'Volume real de propofol (mL/24 h)', 0, 2400, completo);
  const glicoseReal = ler('glicoseReal', 'Dextrose IV realizada (g/24 h)', 0, 1000, completo);
  const oralKcal = ler('oralKcal', 'Energia oral realizada (kcal/24 h)', 0, 8000, completo);
  const oralProt = ler('oralProt', 'Proteína oral realizada (g/24 h)', 0, 500, completo);
  const pnKcal = ler('pnKcal', 'Energia parenteral total realizada (kcal/24 h)', 0, 8000, completo);
  const pnProt = ler('pnProt', 'Proteína parenteral realizada (g/24 h)', 0, 500, completo);
  const enteralInformada = infundido === 0 || [dens, protL].every(Number.isFinite);
  if (completo && infundido > 0 && !enteralInformada) erro('dens', 'Volume enteral realizado exige densidade energética e proteína da fórmula.');
  if (completo && modulo > 0 && moduloKcal === 0) erro('moduloKcal', 'Confira a energia do módulo no rótulo; proteína informada com zero kcal.');
  if (completo && oralProt > 0 && oralKcal === 0) erro('oralKcal', 'Confira a energia oral: há proteína informada com zero kcal.');
  if (completo && pnProt > 0 && pnKcal === 0) erro('pnKcal', 'Confira a energia parenteral total: há aminoácidos informados com zero kcal.');
  const fontesReais = [infundido, modulo, moduloKcal, propVolume, glicoseReal, oralKcal, oralProt, pnKcal, pnProt].every(Number.isFinite);
  const temOferta = completo && fontesReais && enteralInformada;
  if (!completo) pendencias.push('Balanço realizado em aberto: campos vazios não representam zero.');
  const naoNutriReal = propVolume * 1.1 + glicoseReal * 3.4;
  const ofertaKcal = temOferta ? (infundido === 0 ? 0 : infundido * dens) + moduloKcal + naoNutriReal + oralKcal + pnKcal : NaN;
  const ofertaProt = temOferta ? (infundido === 0 ? 0 : infundido * protL / 1000) + modulo + oralProt + pnProt : NaN;
  if (temOferta && ofertaKcal > meta) alertas.push('Oferta energética realizada acima da meta registrada. Revise todas as fontes e a meta do dia.');
  if (Number.isFinite(protPrescrita) && protPrescrita < metaProt) alertas.push('O plano enteral e os complementos previstos não atingem a meta proteica. Reavalie a composição sem elevar energia automaticamente.');
  const vigReal = vig(glicoseReal, peso);
  if (vigReal > 5) alertas.push('Dextrose IV fora da NP acima de 5 mg/kg/min. Revise a oferta total de glicose com a equipe.');
  const eletr = [
    { nome: 'Fósforo', base: 'fosBase', atual: 'fosAtual', max: 20, unidade: 'mg/dL' },
    { nome: 'Potássio', base: 'kBase', atual: 'kAtual', max: 10, unidade: 'mEq/L' },
    { nome: 'Magnésio', base: 'mgBase', atual: 'mgAtual', max: 10, unidade: 'mg/dL' },
  ] as const;
  const quedas = eletr.map((e) => {
    const b = ler(e.base, `${e.nome} basal (${e.unidade})`, 0.1, e.max, !!f[e.atual]);
    const a = ler(e.atual, `${e.nome} atual (${e.unidade})`, 0.1, e.max, !!f[e.base]);
    return { nome: e.nome, percentual: quedaPercentual(b, a), faixa: realimentacao(b, a) };
  });
  const diasRealimentacao = ler('diasRealimentacao', 'Dias desde reintrodução/aumento de calorias', 0, 365);
  if (quedas.some((q) => q.percentual >= 10)) alertas.push(diasRealimentacao <= 5
    ? 'Queda de eletrólitos ≥ 10% em até cinco dias da reintrodução/aumento de calorias: avaliar possível realimentação, outras causas, tiamina e repercussão clínica. A variação isolada não confirma síndrome.'
    : 'Queda de eletrólitos ≥ 10%: investigar causas e contexto temporal. Sem janela de até cinco dias confirmada, não aplicar classificação ASPEN de realimentação.');
  const cr = ler('creat', 'Creatinina (mg/dL)', 0.1, 25);
  if (f.renal === 'estavel' && f.creat && !['M','F'].includes(f.sexo)) erro('sexo', 'CKD-EPI exige sexo para a equação.');
  const tfg = f.renal === 'estavel' && ['M','F'].includes(f.sexo) ? ckdEpi(cr, idade, f.sexo as Sexo) : NaN;
  if (f.creat || f.renal) alertas.push('CKD-EPI tem limitações em pacientes críticos; não usar para diagnosticar LRA ou definir proteína. Estimativa suprimida se função instável, TRS ou estabilidade não confirmada.');
  const habitual = ler('pesoHabitual', 'Peso habitual (kg)', 25, 350, !!f.mesesPerda);
  ler('mesesPerda', 'Intervalo da perda de peso (meses)', 0.1, 120, !!f.pesoHabitual);
  const perda = perdaPeso(habitual, peso);
  const nutricional = avaliarNutricional(f);
  for (const [k,msg] of Object.entries(nutricional.problemas)) erro(k as Campo,msg!);
  const acompanhamento = avaliarAcompanhamento(f);
  for (const [k,msg] of Object.entries(acompanhamento.problemas)) erro(k as Campo,msg!);
  alertas.push(...acompanhamento.alertas);
  const origemPeso=conferirOrigemEstimativa(f.pesoEstimativa,'peso',f.peso,acompanhamento.medidas,f);
  const origemAltura=conferirOrigemEstimativa(f.alturaEstimativa,'altura',f.altura,acompanhamento.medidas,f);
  if(origemPeso.erro)erro('pesoEstimativa',origemPeso.erro);
  if(origemAltura.erro)erro('alturaEstimativa',origemAltura.erro);
  const glim = nutricional.iniciado ? nutricional.glim.classificacao : 'Realize e registre triagem validada e avaliação GLIM estruturada. Não exclui desnutrição; registros legados exigem reavaliação.';
  return {
    erros, problemas, alertas, pendencias, origemPeso:origemPeso.origem, origemAltura:origemAltura.origem, imc, pesoCalc, pesoProt, gasto, meta, metaProt, naoNutri, reservado,
    volume, vazao: volume / horas, protPrescrita, lacunaProt: Math.max(0, metaProt - protPrescrita),
    agua: volume * agua / 100, ofertaKcal, ofertaProt, naoNutriReal, tfg, temOferta: temOferta && !erros.length,
    adequacaoKcal: adequacao(ofertaKcal, meta), adequacaoProt: adequacao(ofertaProt, metaProt),
    deficitKcal: Math.max(0, meta - ofertaKcal), deficitProt: Math.max(0, metaProt - ofertaProt), vigReal, quedas, perda, glim, nutricional, acompanhamento,
    pennVersao: idade >= 60 && imc >= 30 ? 'Penn State 2010' : 'Penn State 2003b',
  };
}
export type Resultado = ReturnType<typeof avaliar>;
