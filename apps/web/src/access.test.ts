import {describe,it,expect} from 'vitest';
import {lerAuthConfig,contaValidada,mensagemAuth} from './auth-config';
import {lerPreferencias,preferenciasPadrao,temaEfetivo} from './preferences';
const chavePublica='sb_publishable_chave_publica_ficticia_para_teste';
describe('configuração de autenticação Google',()=>{
 it('sem projeto não simula acesso Google',()=>expect(lerAuthConfig({})).toBeNull());
 it('aceita apenas endpoint HTTPS sem credenciais no URL',()=>{expect(lerAuthConfig({url:'https://nutri-test.supabase.co',key:chavePublica,google:'true'})).toEqual({url:'https://nutri-test.supabase.co',key:chavePublica,googleHabilitado:true});});
 it.each(['http://nutri-test.supabase.co','https://usuario:senha@nutri-test.supabase.co','https://nutri-test.supabase.co/?token=x','https://nutri-test.supabase.co/#token','https://nutri-test.supabase.co/rota'])('recusa configuração incompatível %s',url=>expect(lerAuthConfig({url,key:chavePublica})).toBeNull());
 it.each(['sb_secret_nao_expor','service_role','jwt-legado',''])('recusa chave inadequada ao frontend %s',key=>expect(lerAuthConfig({url:'https://nutri-test.supabase.co',key})).toBeNull());
 it('Google fica pendente até habilitação explícita',()=>expect(lerAuthConfig({url:'https://nutri-test.supabase.co',key:chavePublica})!.googleHabilitado).toBe(false));
});
describe('identidade validada retornada pelo serviço',()=>{
 const u={id:'1b31517a-31b8-4dac-ae6c-218725ae2abf',email:'ficticio@example.com',app_metadata:{provider:'google'},user_metadata:{full_name:'Conta de teste'}};
 it('projeta apenas os campos necessários à interface',()=>expect(contaValidada({...u,access_token:'nao-repassar'})).toEqual({id:u.id,email:u.email,nome:'Conta de teste'}));
 it('não trata user_metadata como autorização do provedor',()=>expect(contaValidada({...u,app_metadata:{provider:'email'},user_metadata:{provider:'google'}})).toBeNull());
 it('valida formato da resposta',()=>{expect(contaValidada({...u,id:'invalido'})).toBeNull();expect(contaValidada({...u,email:'invalido'})).toBeNull();expect(contaValidada(null)).toBeNull();});
 it('nome ausente ou excessivo usa rótulo simples',()=>{expect(contaValidada({...u,user_metadata:{}})!.nome).toBe('Conta Google');expect(contaValidada({...u,user_metadata:{full_name:'a'.repeat(101)}})!.nome).toBe('Conta Google');});
 it('mensagens não repetem erros crus do serviço',()=>expect(mensagemAuth('texto-desconhecido')).not.toContain('texto-desconhecido'));
});
describe('preferências de aparência locais',()=>{
 it('usa tema do sistema por padrão',()=>expect(lerPreferencias(null)).toEqual(preferenciasPadrao));
 it('recupera preferências válidas',()=>expect(lerPreferencias('{"tema":"escuro","texto":"ampliado","densidade":"compacta","movimento":"reduzido"}')).toEqual({tema:'escuro',texto:'ampliado',densidade:'compacta',movimento:'reduzido'}));
 it.each(['invalido','null','[]','{"tema":"inventado"}'])('tolera dados inválidos %s',raw=>expect(lerPreferencias(raw)).toEqual(preferenciasPadrao));
 it('não preserva campos externos à configuração',()=>expect(lerPreferencias('{"tema":"claro","dadosClinicos":"nao-salvar"}')).not.toHaveProperty('dadosClinicos'));
 it.each([['sistema',true,'escuro'],['sistema',false,'claro'],['claro',true,'claro'],['escuro',false,'escuro']] as const)('tema %s e preferência escura %s resolve %s',(t,d,r)=>expect(temaEfetivo(t,d)).toBe(r));
});
