import { z } from 'zod';
export interface AuthConfig {url:string;key:string;googleHabilitado:boolean}
export function lerAuthConfig(env:{url?:string;key?:string;google?:string}):AuthConfig | null {
  const url=env.url?.trim(),key=env.key?.trim();
  if(!url || !key || !key.startsWith('sb_publishable_'))return null;
  try {const u=new URL(url);if(u.protocol!=='https:' || u.username || u.password || u.search || u.hash || u.pathname!=='/')return null;return {url:u.origin,key,googleHabilitado:env.google==='true'};}catch{return null;}
}
const usuarioSchema=z.object({id:z.uuid(),email:z.email().optional(),app_metadata:z.object({provider:z.string().optional(),providers:z.array(z.string()).optional()}).passthrough(),user_metadata:z.record(z.string(),z.unknown()).optional(),identities:z.array(z.object({provider:z.string()}).passthrough()).optional()}).passthrough();
export interface ContaGoogle {id:string;email:string;nome:string}
export function contaValidada(entrada:unknown):ContaGoogle | null {
  const r=usuarioSchema.safeParse(entrada);if(!r.success)return null;
  const u=r.data;
  if(u.app_metadata.provider!=='google' && !u.app_metadata.providers?.includes('google') && !u.identities?.some(i=>i.provider==='google'))return null;
  const nome=u.user_metadata?.full_name;
  return {id:u.id,email:u.email ?? '',nome:typeof nome==='string' && nome.trim().length>0 && nome.length<=100 ? nome.trim() : 'Conta Google'};
}
export function mensagemAuth(code?:string){return code==='provider_disabled' || code==='validation_failed' ? 'O acesso com Google ainda precisa ser ativado pelo responsável pelo aplicativo.' : code==='access_denied' ? 'O acesso foi cancelado. Tente novamente ou continue neste dispositivo.' : 'Não foi possível entrar com Google. Verifique sua conexão e tente novamente.';}
