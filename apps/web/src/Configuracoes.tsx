import { versaoCalculo } from '@nutriuti/calc';
import { useTema,SeletorTema } from './Tema';
import type { ContaGoogle } from './auth-config';
interface Props {conta:ContaGoogle | null;googleDisponivel:boolean;onGoogle:()=>void;onSair:()=>void;onCofre:()=>void;cofreAtivo:boolean;bloqueado:boolean;offlinePronto:boolean;online:boolean;erroConta:string;ocupadoConta:boolean}
export default function Configuracoes(p:Props){
 const {preferencias,alterar,erro}=useTema();
 return <div className="settings-layout"><section className="card settings-section"><div><h2>Aparência</h2><p className="muted">Escolha como o NutriUTI aparece neste dispositivo.</p></div><div className="settings-field"><h3>Tema</h3><SeletorTema/></div>
   <label className="campo">Tamanho do texto<select value={preferencias.texto} onChange={e=>alterar({texto:e.target.value as 'padrao'|'ampliado'})}><option value="padrao">Padrão</option><option value="ampliado">Ampliado</option></select></label>
   <label className="campo">Densidade da interface<select value={preferencias.densidade} onChange={e=>alterar({densidade:e.target.value as 'confortavel'|'compacta'})}><option value="confortavel">Confortável</option><option value="compacta">Compacta</option></select></label>
   <label className="check"><input type="checkbox" checked={preferencias.movimento==='reduzido'} onChange={e=>alterar({movimento:e.target.checked?'reduzido':'sistema'})}/><span>Reduzir movimentos e transições</span></label>
   {erro && <p role="status" className="muted">{erro}</p>}
 </section><section className="card settings-section"><div><h2>Conta e acesso</h2><p className="muted">{p.conta ? 'Conta Google conectada.' : 'Você está no modo local deste dispositivo.'}</p></div>
   <div className="account-panel"><span className="account-avatar" aria-hidden="true">{p.conta?.nome.slice(0,1).toLocaleUpperCase('pt-BR') || 'n'}</span><div><strong>{p.conta?.nome || 'Modo local'}</strong>{p.conta?.email && <p>{p.conta.email}</p>}</div></div>
   {!p.conta && <><button className="secondary" disabled={!p.googleDisponivel || p.ocupadoConta} onClick={p.onGoogle}>Conectar conta Google</button>{!p.googleDisponivel && <p className="muted">O acesso Google aguarda ativação neste ambiente. Você pode continuar no modo local.</p>}</>}
   <p className="privacy-note">A conta identifica o acesso. O cofre usa uma senha própria e permanece neste navegador; prontuários não são enviados ao Google ou sincronizados entre dispositivos.</p>
   {p.erroConta && <p className="auth-error" role="alert">{p.erroConta}</p>}
   <button className="secondary" disabled={p.ocupadoConta} onClick={p.onSair}>Sair e voltar ao início</button>
 </section><section className="card settings-section"><h2>Dados e privacidade</h2><div className="settings-row"><span>Cofre local</span><span className="badge">{!p.cofreAtivo ? 'Não ativado' : p.bloqueado ? 'Bloqueado' : 'Desbloqueado'}</span></div><p className="muted">Salve o cofre após registrar alterações e mantenha um backup criptografado. O cálculo rápido permanece apenas na sessão.</p><button className="secondary" onClick={p.onCofre}>Gerenciar cofre e backups</button></section>
 <section className="card settings-section"><h2>Dispositivo e aplicativo</h2><div className="settings-row"><span>Conexão</span><strong>{p.online ? 'Online' : 'Sem conexão'}</strong></div><div className="settings-row"><span>Aplicativo offline</span><strong>{p.offlinePronto ? 'Disponível neste navegador' : 'Disponível na versão instalada'}</strong></div><div className="settings-row"><span>Motor de cálculo</span><strong>{versaoCalculo}</strong></div><p className="muted">Interface adaptável a celular, tablet e notebook. Na versão compilada, use a opção de instalação do navegador quando disponível.</p><p className="privacy-note">Protótipo de apoio à avaliação de adultos. Requer revisão profissional e validação clínica e institucional antes do uso assistencial.</p></section></div>;
}
