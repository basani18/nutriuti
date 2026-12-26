import { useEffect,useRef,useState } from 'react';
import App from './App';
import { SeletorTema } from './Tema';
import { authClient,authConfig } from './auth-client';
import { contaValidada,mensagemAuth,type ContaGoogle } from './auth-config';
export function GoogleLogo(){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.04.97-3.38.97-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.41 13.93a6 6 0 0 1 0-3.86V7.48H3.07a10 10 0 0 0 0 9.04l3.34-2.59Z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.79.51 3.83 1.51l2.87-2.87A9.61 9.61 0 0 0 12 2a10 10 0 0 0-8.93 5.48l3.34 2.59C7.2 7.71 9.4 5.95 12 5.95Z"/></svg>;}
export default function Acesso(){
  const [conta,setConta]=useState<ContaGoogle | null>(null),[permitido,setPermitido]=useState(false),[carregando,setCarregando]=useState(!!authClient),[ocupado,setOcupado]=useState(false),[erro,setErro]=useState('');
  const preferirLocal=useRef(false);
  function entrarLocal(){preferirLocal.current=true;setErro('');setConta(null);setPermitido(true);}
  useEffect(()=>{
    if(!authClient)return;
    let ativo=true,sequencia=0;
    async function verificar(){const minha=++sequencia;try{
      const {data:cache,error:erroSessao}=await authClient!.auth.getSession();
      if(erroSessao && ativo)setErro(mensagemAuth(erroSessao.code));
      if(!cache.session || !navigator.onLine){if(ativo && minha===sequencia){setConta(null);setCarregando(false);}return;}
      const {data,error}=await authClient!.auth.getUser();const usuario=!error?contaValidada(data.user):null;
      if(ativo && minha===sequencia){if(!preferirLocal.current){setConta(usuario);if(usuario)setPermitido(true);}setCarregando(false);}
    }catch{if(ativo){setConta(null);setCarregando(false);}}}
    void verificar();
    const {data:listener}=authClient.auth.onAuthStateChange((event)=>{
      if(event==='SIGNED_OUT'){sequencia++;if(ativo)setConta(null);return;}
      if(event==='SIGNED_IN' || event==='TOKEN_REFRESHED')setTimeout(()=>{if(ativo)void verificar();},0);
    });
    return()=>{ativo=false;listener.subscription.unsubscribe();};
  },[]);
  async function google(){
    if(!authClient || !authConfig?.googleHabilitado){setErro('O acesso com Google ainda não foi ativado. Você pode usar o modo local.');return;}
    if(!navigator.onLine){setErro('Conecte-se à internet para entrar com Google ou use o modo local.');return;}
    preferirLocal.current=false;
    setOcupado(true);setErro('');
    try{const {error}=await authClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL('/',window.location.origin).href,scopes:'openid email profile',queryParams:{prompt:'select_account'}}});if(error){setErro(mensagemAuth(error.code));setOcupado(false);}}
    catch{setErro(mensagemAuth());setOcupado(false);}
  }
  async function sair(){
    setOcupado(true);
    try{if(authClient){const {error}=await authClient.auth.signOut({scope:'local'});if(error){setErro('Não foi possível encerrar a conta agora. Verifique a conexão e tente novamente.');return;}}setConta(null);preferirLocal.current=false;setPermitido(false);}
    finally{setOcupado(false);}
  }
  if(permitido)return <App conta={conta} googleDisponivel={!!authConfig?.googleHabilitado} onGoogle={()=>void google()} onSair={()=>void sair()} erroConta={erro} ocupadoConta={ocupado}/>;
  return <div className="login-shell"><header className="login-header"><div className="brand"><span className="brand-symbol" aria-hidden="true">n<span>+</span></span><span>Nutri<span className="brand-light">UTI</span></span></div><span className="badge outline">Uso profissional</span></header>
    <main className="login-main"><section className="login-card" aria-labelledby="entrar-titulo"><div className="login-mark" aria-hidden="true">n<span>+</span></div><h1 id="entrar-titulo">Entrar no NutriUTI</h1><p className="login-subtitle">Acesse sua conta ou continue neste dispositivo.</p>
      {carregando ? <><p className="login-loading" role="status">Verificando sessão…</p><button className="secondary local-button" onClick={entrarLocal}>Usar neste dispositivo</button></> : <>
        <button className="google-button" onClick={()=>void google()} disabled={ocupado || !authConfig?.googleHabilitado}><GoogleLogo/><span>{ocupado ? 'Conectando…' : 'Continuar com Google'}</span></button>
        {!authConfig?.googleHabilitado && <p className="auth-pending">Google aguardando ativação. O modo local está disponível.</p>}
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <div className="login-divider"><span>ou</span></div><button className="primary local-button" onClick={entrarLocal}>Usar neste dispositivo</button>
        <p className="login-local-help">Funciona sem conta e permite uso offline após a primeira abertura da versão instalada.</p>
      </>}
      <div className="login-privacy"><span aria-hidden="true">▣</span><p>Os prontuários ficam no cofre local, com senha própria. Entrar com Google não sincroniza dados clínicos.</p></div>
    </section><section className="login-theme" aria-label="Aparência"><span>Tema</span><SeletorTema/></section></main><footer className="login-footer">Protótipo para revisão profissional · Requer validação clínica e institucional</footer>
  </div>;
}
