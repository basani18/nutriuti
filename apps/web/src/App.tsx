import { useEffect, useRef, useState } from 'react';
import { avaliar, vazio, dataLocal, resumoHistorico, versaoCalculo, fontes, referencias, validarFormula, type Paciente, type Registro, type Form, type Formula } from '@nutriuti/calc';
import Avaliacao from './Avaliacao';
import Configuracoes from './Configuracoes';
import type { ContaGoogle } from './auth-config';
import { evolucao, fmt, dataFmt } from './format';
import { novaFicha, temDadosNaFicha } from './ficha';
import { abrirCofre, criarSessao, cifrar, chaveCofre, dadosVazios, escreverCofre, type DadosLocais, type SessaoCofre } from './vault';
const formulaVazia = (): Formula => ({ id:crypto.randomUUID(),nome:'',dens:'',protL:'',agua:'',fonte:'' });
function cofreExistente() { try { return localStorage.getItem(chaveCofre); } catch { return null; } }
type Aba = 'calc' | 'pac' | 'form' | 'base' | 'config';
const abas: [Aba,string,string][] = [['calc','Avaliação','◈'],['pac','Prontuários','▤'],['form','Fórmulas','▦'],['base','Referências','↗'],['config','Configurações','⚙']];
interface AppProps {conta:ContaGoogle | null;googleDisponivel:boolean;onGoogle:()=>void;onSair:()=>void;erroConta:string;ocupadoConta:boolean}
export default function App(props:AppProps) {
  const [aba,setAba] = useState<Aba>('calc');
  const [rapido,setRapido] = useState(vazio), [edicao,setEdicao] = useState(vazio);
  const [dados,setDados] = useState<DadosLocais>(dadosVazios);
  const [ativo,setAtivo] = useState(''), [novo,setNovo] = useState({ registro:'',leito:'' });
  const [nf,setNf] = useState(formulaVazia), [texto,setTexto] = useState(''), [aviso,setAviso] = useState('');
  const [cofre,setCofre] = useState(cofreExistente), [sessao,setSessao] = useState<SessaoCofre | null>(null);
  const [senha,setSenha] = useState(''), [confirmacao,setConfirmacao] = useState('');
  const [ocupado,setOcupado] = useState(false), [alterado,setAlterado] = useState(false);
  const [busca,setBusca] = useState(''), [online,setOnline] = useState(navigator.onLine);
  const [salvoEm,setSalvoEm] = useState('');
  const [edicaoPendente,setEdicaoPendente] = useState(false);
  const [offlinePronto,setOfflinePronto] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const bloqueado = !!cofre && !sessao;
  const atual = dados.pacientes.find(p => p.id === ativo);
  const historico = atual ? resumoHistorico(atual.historico) : null;
  function alterar(d: DadosLocais) { setDados(d); setAlterado(true); }
  function ir(a: Aba) { setAba(a); setTexto(''); setAviso(''); }
  function sairConta() {
    if ((alterado || edicaoPendente || temDadosNaFicha(rapido) || texto) && !window.confirm('Há dados ou rascunhos ainda na sessão. Salve o cofre antes de sair para preservá-los. Sair e descartar o que não foi salvo?')) return;
    setSessao(null);setDados(dadosVazios());setSenha('');setConfirmacao('');setRapido(vazio());setEdicao(vazio());setTexto('');setAlterado(false);setEdicaoPendente(false);
    props.onSair();
  }
  function conectarGoogle(){
    if(alterado || edicaoPendente || temDadosNaFicha(rapido) || texto){setAviso('Registre e salve as alterações, e limpe o cálculo rápido antes de conectar Google. O acesso redireciona para outra página.');return;}
    props.onGoogle();
  }
  function abrir(p: Paciente) {
    if (edicaoPendente && !window.confirm('Há alterações da avaliação ainda não registradas. Descartar esse rascunho para abrir outro registro?')) return;
    setAtivo(p.id); setEdicao({ ...resumoHistorico(p.historico).dias.at(-1)!.registro.f }); setEdicaoPendente(false); setTexto(''); setAviso('');
  }
  function carregarFicha(f: Form, nova = false) {
    if (edicaoPendente && !window.confirm('Descartar as alterações de avaliação ainda não registradas?')) return;
    setEdicao(nova ? novaFicha(f,dataLocal()) : { ...f }); setEdicaoPendente(nova); setTexto('');
    setAviso(nova ? 'Nova ficha: confira a data e o dia de UTI. Oferta realizada, exames e Destro foram limpos; antropometria seriada foi preservada. Revise as metas e o planejamento herdados.' : 'Revisão carregada para consulta. Registrar novamente cria uma revisão adicional para a mesma data.');
  }
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    addEventListener('online',on); addEventListener('offline',on);
    return () => { removeEventListener('online',on); removeEventListener('offline',on); };
  },[]);
  useEffect(() => {
    let montado = true;
    if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.ready.then(() => { if (montado) setOfflinePronto(true); });
    return () => { montado = false; };
  },[]);
  useEffect(() => {
    const sair = (e: BeforeUnloadEvent) => { if (alterado || edicaoPendente || (!sessao && dados.pacientes.length) || temDadosNaFicha(rapido) || texto) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('beforeunload',sair); return () => removeEventListener('beforeunload',sair);
  },[alterado,edicaoPendente,sessao,dados.pacientes.length,rapido,texto]);
  const registrar = (f: Form): Registro => ({ id:crypto.randomUUID(), em:new Date().toISOString(), dia:f.data, versao:versaoCalculo, f:{ ...f } });
  function criar() {
    if (edicaoPendente) return setAviso('Há um rascunho pendente no prontuário ativo. Registre-o antes de abrir outro paciente.');
    if (bloqueado) return setAviso('Desbloqueie o cofre na aba Prontuários antes de salvar.');
    if (avaliar(rapido).erros.length) return setAviso('Corrija as pendências da avaliação antes de salvar.');
    const registro = novo.registro.trim(), leito = novo.leito.trim();
    if (!registro || !leito) return setAviso('Informe um identificador local e o leito.');
    if (dados.pacientes.some(p => p.registro.toLocaleLowerCase('pt-BR') === registro.toLocaleLowerCase('pt-BR'))) return setAviso('Esse identificador já existe. Abra o prontuário correspondente.');
    const p: Paciente = { id:crypto.randomUUID(),registro,leito,historico:[registrar(rapido)] };
    alterar({ ...dados,pacientes:[...dados.pacientes,p] }); setNovo({ registro:'',leito:'' }); setRapido(vazio()); setAba('pac'); abrir(p);
    setAviso('Avaliação adicionada à sessão. Salve o cofre para persistir neste dispositivo.');
  }
  function atualizar() {
    if (!atual || bloqueado) return;
    if (avaliar(edicao).erros.length) return setAviso('Corrija as pendências antes de registrar a avaliação.');
    alterar({ ...dados,pacientes:dados.pacientes.map(p => p.id === ativo ? { ...p,historico:[...p.historico,registrar(edicao)] } : p) });
    setEdicaoPendente(false);
    setAviso('Nova revisão registrada na sessão. As revisões anteriores foram preservadas. Salve o cofre para persistir.');
  }
  function gerar(f: Form) { try { setTexto(evolucao(f)); setAviso('Rascunho gerado. Revise antes de copiar e assinar.'); } catch (e) { setAviso((e as Error).message); } }
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); setAviso('Rascunho copiado. A área de transferência pode ser acessada por outros aplicativos.'); }
    catch { setAviso('Cópia automática indisponível. Selecione e copie o texto abaixo.'); }
  }
  async function persistir(s = sessao) {
    if (edicaoPendente) throw new Error('Registre a revisão pendente da avaliação antes de salvar ou bloquear o cofre.');
    if (!s) throw new Error('Ative ou desbloqueie o cofre primeiro.');
    const cifrado = await cifrar(dados,s);
    escreverCofre(localStorage,cifrado,cofre);
    setCofre(cifrado); setAlterado(false); setSalvoEm(new Date().toLocaleTimeString('pt-BR'));
    return cifrado;
  }
  async function acaoCofre(tipo: 'abrir' | 'criar' | 'salvar' | 'bloquear' | 'backup') {
    if (tipo === 'bloquear' && (rapido.peso || texto) && !window.confirm('Bloquear limpa o cálculo rápido e o texto de evolução ainda abertos. Continuar?')) return;
    setOcupado(true); setAviso('');
    try {
      if (tipo === 'abrir' && cofre) {
        const r = await abrirCofre(cofre,senha); setDados(r.dados); setSessao(r.sessao); setAlterado(false); setSenha(''); setConfirmacao(''); setAviso('Cofre desbloqueado neste dispositivo.');
      } else if (tipo === 'criar') {
        if (senha !== confirmacao) throw new Error('As senhas não coincidem.');
        const s = await criarSessao(senha); await persistir(s); setSessao(s); setSenha(''); setConfirmacao(''); setAviso('Cofre local criado e salvo. Guarde a senha: não há recuperação automática.');
      } else {
        const cifrado = await persistir();
        if (tipo === 'bloquear') { setSessao(null); setDados(dadosVazios()); setEdicao(vazio()); setRapido(vazio()); setNovo({ registro:'',leito:'' }); setNf(formulaVazia()); setTexto(''); setAtivo(''); setBusca(''); setAviso('Cofre salvo e bloqueado.'); }
        else if (tipo === 'backup') {
          const url = URL.createObjectURL(new Blob([cifrado],{ type:'application/json' }));
          const a = document.createElement('a'); a.href=url; a.download=`nutriuti-backup-${dataLocal()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
          setAviso('Backup criptografado exportado. A senha do cofre é necessária para restaurar.');
        } else setAviso('Cofre salvo no dispositivo.');
      }
    } catch(e) { setAviso(e instanceof DOMException && e.name === 'QuotaExceededError' ? 'Armazenamento cheio. Seus dados continuam na sessão; libere espaço antes de sair.' : (e as Error).message || 'Falha ao salvar. Os dados continuam na sessão.'); }
    finally { setOcupado(false); }
  }
  async function importar(file?: File) {
    if (!file) return;
    setOcupado(true);
    try {
      if (cofre || dados.pacientes.length || dados.formulas.length) throw new Error('Para preservar os dados atuais, restaure o backup em um perfil de navegador vazio.');
      if (file.size > 14_000_000) throw new Error('Arquivo muito grande.');
      const bruto = await file.text(); const r = await abrirCofre(bruto,senha);
      escreverCofre(localStorage,bruto,null); setCofre(bruto); setDados(r.dados); setSessao(r.sessao); setAlterado(false); setSenha(''); setConfirmacao(''); setAviso('Backup restaurado e validado.');
    } catch(e) { setAviso((e as Error).message); }
    finally { setOcupado(false); if (arquivo.current) arquivo.current.value = ''; }
  }
  function cadastrarFormula() {
    const f = { ...nf,nome:nf.nome.trim(),fonte:nf.fonte.trim() };
    const erros = validarFormula(f,dados.formulas);
    if (erros.length) return setAviso(erros.join(' '));
    alterar({ ...dados,formulas:[...dados.formulas,f] }); setNf(formulaVazia()); setAviso('Fórmula adicionada ao catálogo da sessão. Salve o cofre para persistir.');
  }
  const saida = (f: Form) => <div className="card output-card"><div><h2>Registro da avaliação</h2><p className="muted">Gere um rascunho com os dados e os pontos que precisam de revisão.</p></div><div className="linha"><button className="secondary" disabled={!!avaliar(f).erros.length} onClick={() => gerar(f)}>Gerar rascunho de evolução</button>{texto && <button className="primary" onClick={copiar}>Copiar texto revisado</button>}</div>{texto && <label className="campo full">Rascunho editável<textarea rows={14} value={texto} maxLength={100000} onChange={e => setTexto(e.target.value)} /></label>}</div>;
  const bloqueio = <div className="empty card"><span className="empty-icon" aria-hidden="true">▣</span><h2>Cofre bloqueado</h2><p>Desbloqueie abaixo para acessar os prontuários e o catálogo salvos neste dispositivo.</p></div>;
  return <div className="app-shell">
    <a href="#conteudo" className="skip-link">Ir para o conteúdo</a>
    <header className="topbar"><a className="brand" href="#" onClick={e => { e.preventDefault(); ir('calc'); }}><span className="brand-symbol" aria-hidden="true">n<span>+</span></span><span>Nutri<span className="brand-light">UTI</span><small>Nutrição em cuidados intensivos</small></span></a><div className="topbar-meta"><span className="local-indicator"><i aria-hidden="true" />{online ? offlinePronto ? 'Offline disponível' : 'Ambiente local' : 'Sem conexão'}</span><button className="account-shortcut" onClick={()=>ir('config')} aria-label="Abrir configurações e conta"><span className="account-avatar" aria-hidden="true">{props.conta?.nome.slice(0,1).toLocaleUpperCase('pt-BR') || 'n'}</span><span>{props.conta ? 'Conta Google' : 'Modo local'}</span></button></div></header>
    <div className="app-content"><nav className="main-nav" aria-label="Navegação principal">{abas.map(([a,t,i]) => <button key={a} aria-current={aba === a ? 'page' : undefined} onClick={() => ir(a)}><span aria-hidden="true">{i}</span>{t}{a === 'pac' && dados.pacientes.length > 0 && <span className="nav-count">{dados.pacientes.length}</span>}</button>)}</nav>
    <main id="conteudo">
      <div className="workspace-toolbar"><h1>{abas.find(([id])=>id===aba)?.[1]}</h1><span className="badge outline">{aba === 'calc' ? 'Cálculo rápido · sessão' : bloqueado ? 'Cofre bloqueado' : sessao ? 'Cofre desbloqueado' : 'Dados em memória'}</span></div>
      <div className="clinical-notice"><span aria-hidden="true">i</span><p><strong>Protótipo para revisão profissional.</strong> Requer validação clínica e institucional antes do uso assistencial. Cálculos e alertas não substituem a avaliação à beira-leito.</p></div>
      {aviso && <div className="toast" role="status"><p>{aviso}</p><button className="icon-button" aria-label="Fechar aviso" onClick={() => setAviso('')}>×</button></div>}
      {aba === 'calc' && <>
        <Avaliacao f={rapido} set={f => { setRapido(f); setTexto(''); }} formulas={dados.formulas} />
        {saida(rapido)}
        <div className="card save-patient"><div><h2>Continuar no prontuário</h2><p className="muted">Use um identificador local. Evite nome completo e documentos pessoais.</p></div><div className="grade"><label className="campo">Identificador do paciente<input autoComplete="off" maxLength={80} value={novo.registro} onChange={e => setNovo({ ...novo,registro:e.target.value })} /></label><label className="campo">Leito<input autoComplete="off" maxLength={40} value={novo.leito} onChange={e => setNovo({ ...novo,leito:e.target.value })} /></label></div><div className="linha"><button className="primary" onClick={criar}>Adicionar ao prontuário</button><button className="secondary" onClick={() => { if (!temDadosNaFicha(rapido) || window.confirm('Limpar o cálculo rápido e o rascunho desta sessão?')) { setRapido(vazio()); setTexto(''); } }}>Limpar cálculo</button></div></div>
      </>}
      {aba === 'pac' && <>
        <section className="card vault"><div className="section-heading"><span className="section-number" aria-hidden="true">▣</span><div><h2>Privacidade neste dispositivo</h2><p>{bloqueado ? 'Cofre criptografado encontrado. Informe sua senha para abrir.' : sessao ? `Cofre aberto · ${alterado ? 'há alterações ainda não salvas' : salvoEm ? `salvo às ${salvoEm}` : 'sem alterações na sessão'}` : 'Ative o cofre para guardar os registros entre sessões.'}</p></div></div>
          {!sessao && <><div className="grade"><label className="campo">Senha do cofre<input type="password" autoComplete={cofre ? 'current-password' : 'new-password'} minLength={12} maxLength={256} value={senha} onChange={e => setSenha(e.target.value)} /><small>Pelo menos 12 caracteres. Não há recuperação de senha.</small></label>{!cofre && <label className="campo">Confirme a senha<input type="password" autoComplete="new-password" maxLength={256} value={confirmacao} onChange={e => setConfirmacao(e.target.value)} /></label>}</div><div className="linha"><button className="primary" disabled={ocupado} onClick={() => void acaoCofre(cofre ? 'abrir' : 'criar')}>{ocupado ? 'Processando…' : cofre ? 'Desbloquear cofre' : 'Ativar e salvar cofre'}</button>{!cofre && !dados.pacientes.length && !dados.formulas.length && <button className="secondary" disabled={ocupado || !senha} onClick={() => arquivo.current?.click()}>Restaurar backup criptografado</button>}</div></>}
          {sessao && <div className="linha"><button className="primary" disabled={ocupado} onClick={() => void acaoCofre('salvar')}>Salvar cofre</button><button className="secondary" disabled={ocupado} onClick={() => void acaoCofre('backup')}>Exportar backup criptografado</button><button className="secondary" disabled={ocupado} onClick={() => void acaoCofre('bloquear')}>Salvar e bloquear</button></div>}
          <input className="hidden" ref={arquivo} type="file" accept=".json,application/json" onChange={e => void importar(e.target.files?.[0])} />
          <p className="privacy-note">Os registros são cifrados localmente com sua senha. Nenhum dado de paciente é enviado a serviços externos. Salve após editar e bloqueie ao se afastar. Limpar dados do navegador pode apagar o cofre; mantenha um backup.</p>
        </section>
        {bloqueado ? bloqueio : <>
          <div className="patient-toolbar"><h2>Prontuários <span className="muted">({dados.pacientes.length})</span></h2><label className="search"><span className="sr-only">Buscar por identificador ou leito</span><input placeholder="Buscar por identificador ou leito" value={busca} onChange={e => setBusca(e.target.value)} /></label></div>
          {!dados.pacientes.length ? <div className="empty card"><span className="empty-icon" aria-hidden="true">▤</span><h2>O primeiro registro começa na avaliação.</h2><p>Preencha um cálculo rápido e adicione-o ao prontuário para acompanhar os próximos dias.</p><button className="primary" onClick={() => ir('calc')}>Iniciar avaliação</button></div> : <div className="patient-list">{dados.pacientes.filter(p => `${p.registro} ${p.leito}`.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR'))).map(p => <button key={p.id} aria-pressed={p.id === ativo} onClick={() => abrir(p)}><span className="patient-avatar" aria-hidden="true">{p.leito.slice(0,2)}</span><span><strong>{p.registro}</strong><small>Leito {p.leito} · {p.historico.length} revisão(ões)</small></span><span aria-hidden="true">→</span></button>)}</div>}
          {atual && historico && <>
            <div className="patient-title"><div><p className="eyebrow">PRONTUÁRIO EM AVALIAÇÃO</p><h2>{atual.registro} <span className="muted">· leito {atual.leito}</span></h2></div><button className="secondary" onClick={() => carregarFicha(resumoHistorico(atual.historico).dias.at(-1)!.registro.f,true)}>Nova avaliação diária</button></div>
            <div className="history-metrics"><div className="card"><span>Déficit energético acumulado</span><strong>{fmt(historico.kcal)} <small>kcal</small></strong></div><div className="card"><span>Déficit proteico acumulado</span><strong>{fmt(historico.prot,1)} <small>g</small></strong></div><div className="card"><span>Balanços considerados</span><strong>{historico.diasFechados} <small>dia(s)</small></strong><p>{historico.diasAbertos} em aberto</p></div></div>
            <p className="muted">Soma de déficits dos dias conferidos; última revisão de cada data. Dias sem avaliação não entram na soma. Excedentes não compensam déficits anteriores.</p>
            <Avaliacao key={atual.id} f={edicao} set={f => { setEdicao(f); setEdicaoPendente(true); setTexto(''); }} formulas={dados.formulas} />
            <div className="linha">{edicaoPendente && <span className="draft-notice">Rascunho alterado · ainda não registrado</span>}<button className="primary" onClick={atualizar}>Registrar revisão de {dataFmt(edicao.data)}</button></div>{saida(edicao)}
            <section className="card"><h2>Evolução diária</h2><div className="table-scroll"><table><thead><tr><th>Data</th><th>Meta energética</th><th>Realizado</th><th>Proteína realizada</th><th>Estado</th></tr></thead><tbody>{[...historico.dias].reverse().map(({ registro:h,resultado:r }) => <tr key={h.id}><td>{dataFmt(h.dia)}</td><td>{fmt(r.meta)} kcal</td><td>{r.temOferta ? `${fmt(r.ofertaKcal)} kcal · ${fmt(r.adequacaoKcal)}%` : 'Em aberto'}</td><td>{r.temOferta ? `${fmt(r.ofertaProt,1)} g · ${fmt(r.adequacaoProt)}%` : 'Em aberto'}</td><td><span className="badge">{r.temOferta ? 'Conferido' : 'Em aberto'}</span></td></tr>)}</tbody></table></div>
              <details><summary>Todas as revisões ({atual.historico.length})</summary>{[...atual.historico].reverse().map(h => <div className="revision" key={h.id}><p>{dataFmt(h.dia)} · gravado em {new Date(h.em).toLocaleString('pt-BR')} · motor {h.versao}</p><button className="text-button" onClick={() => carregarFicha(h.f)}>Consultar revisão</button></div>)}</details>
            </section>
          </>}
        </>}
      </>}
      {aba === 'form' && (bloqueado ? bloqueio : <>
        <div className="catalog-layout"><section className="card"><div className="section-heading"><span className="section-number">+</span><div><h2>Adicionar fórmula</h2><p>Use a composição da apresentação disponível no serviço.</p></div></div><div className="grade">{([['nome','Nome e apresentação'],['dens','Densidade energética (kcal/mL)'],['protL','Proteína (g/L)'],['agua','Água livre (%) · opcional'],['fonte','Rótulo / ficha técnica e data de conferência']] as const).map(([k,t]) => <label className={`campo ${k === 'nome' || k === 'fonte' ? 'full' : ''}`} key={k}>{t}<input value={nf[k]} maxLength={k === 'fonte' ? 300 : 100} inputMode={['dens','protL','agua'].includes(k) ? 'decimal' : 'text'} onChange={e => setNf({ ...nf,[k]:e.target.value })} /></label>)}</div><button className="primary" onClick={cadastrarFormula}>Adicionar ao catálogo</button><p className="privacy-note">As avaliações guardam uma cópia da composição utilizada, preservando os cálculos históricos.</p></section>
        <section className="card"><h2>Catálogo do serviço <span className="muted">({dados.formulas.length})</span></h2>{!dados.formulas.length ? <div className="empty compact"><span className="empty-icon" aria-hidden="true">▦</span><h3>Seu catálogo, sua realidade.</h3><p>Cadastre a primeira fórmula ou informe a composição manualmente na avaliação.</p></div> : dados.formulas.map(f => <article className="formula-item" key={f.id}><h3>{f.nome}</h3><p>{f.dens} kcal/mL · {f.protL} g de proteína/L · água {f.agua || 'não informada'}{f.agua ? '%' : ''}</p><small>{f.fonte}</small></article>)}</section></div>
      </>)}
      {aba === 'base' && <div className="reference-layout"><section className="card"><h2>Biblioteca de referências</h2><p className="muted">Fontes vinculadas aos métodos implementados. Abrir um link externo exige conexão.</p>{Object.values(fontes).map(f => <a className="reference-link" key={f.url} href={f.url} target="_blank" rel="noreferrer"><span>{f.titulo}</span><span aria-hidden="true">↗</span></a>)}</section><div className="stack"><section className="card"><h2>Como interpretar os resultados</h2><p>As faixas de entrada ajudam a detectar erros de digitação e definem os limites deste protótipo; não são faixas terapêuticas.</p><p>As metas são informadas pelo profissional. O cálculo enteral preenche o saldo energético após outras fontes, mas não determina indicação, via, tolerância ou segurança da infusão.</p><p>NRS-2002, mNUTRIC e MUST apresentam pontuações e componentes. GLIM avalia cinco critérios e a gravidade possível, com revisão profissional explícita. A TFG não define a meta proteica.</p></section><section className="card"><h2>Rastreabilidade · motor {versaoCalculo}</h2><ul className="method-list">{Object.values(referencias).map(r => <li key={r.id}><code>{r.id}</code><span>v{r.versao}</span></li>)}</ul></section><section className="card"><h2>Dados e funcionamento offline</h2><p>Cálculos funcionam no dispositivo. Na versão compilada, após a primeira abertura, os arquivos do aplicativo ficam disponíveis offline. O servidor de desenvolvimento exige o computador ligado.</p><p>O cofre usa Web Crypto (AES-GCM e chave derivada da senha). A senha não é salva. Enquanto aberto, os dados ficam disponíveis na sessão; bloqueie ao se afastar. Backups também permanecem criptografados.</p></section></div></div>}
      {aba === 'config' && <Configuracoes conta={props.conta} googleDisponivel={props.googleDisponivel} onGoogle={conectarGoogle} onSair={sairConta} onCofre={()=>ir('pac')} cofreAtivo={!!cofre} bloqueado={bloqueado} offlinePronto={offlinePronto} online={online} erroConta={props.erroConta} ocupadoConta={props.ocupadoConta}/>}
      <footer className="app-footer"><span>NutriUTI <strong>·</strong> Cuidado com contexto.</span><span>Motor {versaoCalculo} · Processamento local</span></footer>
    </main></div>
  </div>;
}
