import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { chavePreferencias,lerPreferencias,temaEfetivo,type Preferencias } from './preferences';
interface TemaContexto { preferencias:Preferencias; alterar:(p:Partial<Preferencias>)=>void; erro:string }
const Contexto=createContext<TemaContexto | null>(null);
function iniciais(){try{return lerPreferencias(localStorage.getItem(chavePreferencias));}catch{return lerPreferencias(null);}}
export function TemaProvider({children}:{children:ReactNode}) {
  const [preferencias,setPreferencias]=useState(iniciais),[erro,setErro]=useState('');
  useEffect(()=>{
    const media=window.matchMedia('(prefers-color-scheme: dark)');
    const aplicar=()=>{document.documentElement.dataset.tema=temaEfetivo(preferencias.tema,media.matches);document.documentElement.style.colorScheme=temaEfetivo(preferencias.tema,media.matches)==='escuro'?'dark':'light';document.documentElement.dataset.texto=preferencias.texto;document.documentElement.dataset.densidade=preferencias.densidade;document.documentElement.dataset.movimento=preferencias.movimento;};
    aplicar();media.addEventListener('change',aplicar);return()=>media.removeEventListener('change',aplicar);
  },[preferencias]);
  function alterar(p:Partial<Preferencias>){const nova={...preferencias,...p};setPreferencias(nova);try{localStorage.setItem(chavePreferencias,JSON.stringify(nova));setErro('');}catch{setErro('As preferências valem nesta sessão. O armazenamento do navegador está indisponível.');}}
  return <Contexto.Provider value={{preferencias,alterar,erro}}>{children}</Contexto.Provider>;
}
export function useTema(){const valor=useContext(Contexto);if(!valor)throw new Error('TemaProvider ausente.');return valor;}
export function SeletorTema(){const {preferencias,alterar}=useTema();return <div className="theme-picker" role="group" aria-label="Tema do aplicativo">{([['claro','☀','Claro'],['escuro','☾','Escuro'],['sistema','▣','Sistema']] as const).map(([id,icone,label])=><button key={id} className="theme-choice" aria-pressed={preferencias.tema===id} onClick={()=>alterar({tema:id})}><span aria-hidden="true">{icone}</span><span>{label}</span>{preferencias.tema===id && <span aria-hidden="true">✓</span>}</button>)}</div>;}
