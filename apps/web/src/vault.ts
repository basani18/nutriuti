import { avaliar, vazio, validarFormula, versaoCalculo, camposNutri, camposAcompanhamento, camposEstimativas, type Form, type Paciente, type Formula } from '@nutriuti/calc';
export interface DadosLocais { versao: 2; pacientes: Paciente[]; formulas: Formula[] }
export const dadosVazios = (): DadosLocais => ({ versao: 2, pacientes: [], formulas: [] });
export const chaveCofre = 'nutriuti.cofre.v1';
export interface Envelope { versao: 1; salt: string; iv: string; dados: string }
export interface SessaoCofre { key: CryptoKey; salt: Uint8Array<ArrayBuffer> }
export function escreverCofre(storage: Pick<Storage,'getItem' | 'setItem'>, novo: string, anterior: string | null) {
  if (storage.getItem(chaveCofre) !== anterior) throw new Error('O cofre foi alterado em outra aba. Preserve seus rascunhos e reabra a versão atual antes de salvar.');
  storage.setItem(chaveCofre,novo);
}
const ITERACOES = 600_000;
const base64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const texto = (x: unknown, max = 500) => typeof x === 'string' && x.length <= max;
const versoesCompativeis = ['2.0.0','2.1.0','2.2.0',versaoCalculo];
function formulario(entrada:unknown, versao:unknown): Form {
  if (!objeto(entrada) || !versoesCompativeis.includes(versao as string)) throw new Error('Histórico incompatível com esta versão.');
  const f=vazio();
  for (const k of Object.keys(f) as (keyof Form)[]) {
    if (versao === '2.0.0' && (camposNutri as readonly string[]).includes(k) && entrada[k] === undefined) f[k]='';
    else if (['2.0.0','2.1.0'].includes(versao as string) && (camposAcompanhamento as readonly string[]).includes(k) && entrada[k] === undefined) f[k]='';
    else if (['2.0.0','2.1.0','2.2.0'].includes(versao as string) && (camposEstimativas as readonly string[]).includes(k) && entrada[k]===undefined)f[k]='';
    else if (!texto(entrada[k],k==='antropometria'?120000:4000)) throw new Error('Campos de avaliação inválidos.');
    else f[k]=entrada[k] as string;
  }
  return f;
}
export function validarDados(x: unknown): DadosLocais {
  if (!objeto(x) || x.versao !== 2 || !Array.isArray(x.pacientes) || !Array.isArray(x.formulas) || x.pacientes.length > 1000 || x.formulas.length > 1000) throw new Error('Formato de dados não suportado.');
  const ids = new Set<string>(), registros = new Set<string>();
  for (const p of x.pacientes) {
    if (!objeto(p) || !texto(p.id,100) || !p.id || !texto(p.registro,80) || !p.registro || !texto(p.leito,40) || !p.leito || !Array.isArray(p.historico) || !p.historico.length || p.historico.length > 10000 || ids.has(p.id as string) || registros.has((p.registro as string).trim().toLocaleLowerCase('pt-BR'))) throw new Error('Prontuário inválido.');
    ids.add(p.id as string); registros.add((p.registro as string).trim().toLocaleLowerCase('pt-BR'));
    const idsRegistros = new Set<string>();
    for (const h of p.historico) {
      if (!objeto(h) || !texto(h.id,100) || !h.id || idsRegistros.has(h.id as string) || !texto(h.dia,10) || !texto(h.em,50) || !Number.isFinite(Date.parse(h.em as string)) || !versoesCompativeis.includes(h.versao as string) || !objeto(h.f)) throw new Error('Histórico incompatível com esta versão.');
      idsRegistros.add(h.id as string);
      const ficha=formulario(h.f,h.versao);
      if (h.dia !== ficha.data || avaliar(ficha).erros.length) throw new Error('Avaliação importada contém campos inválidos.');
    }
  }
  const catalogo: Formula[] = [];
  for (const f of x.formulas) {
    if (!objeto(f) || !['id','nome','dens','protL','agua','fonte'].every(k => texto(f[k],500)) || !f.id || catalogo.some(y => y.id === f.id) || validarFormula(f as unknown as Formula, catalogo).length) throw new Error('Catálogo importado inválido.');
    catalogo.push(f as unknown as Formula);
  }
  // Retorna apenas o esquema conhecido; não espalha propriedades de entradas externas.
  return { versao: 2, pacientes: x.pacientes.map(p => ({ id: p.id, registro: p.registro, leito: p.leito, historico: p.historico.map((h: Record<string, unknown>) => ({ id: h.id, dia: h.dia, em: h.em, versao: h.versao, f: formulario(h.f,h.versao) })) })) as Paciente[], formulas: catalogo.map(f => ({ id:f.id,nome:f.nome,dens:f.dens,protL:f.protL,agua:f.agua,fonte:f.fonte })) };
}
export function lerEnvelope(s: string): Envelope {
  if (s.length > 14_000_000) throw new Error('Arquivo excede o limite de 10 MB de dados.');
  const x: unknown = JSON.parse(s);
  if (!objeto(x) || x.versao !== 1 || !texto(x.salt,24) || !texto(x.iv,16) || !texto(x.dados,14_000_000)) throw new Error('Arquivo de cofre inválido.');
  if (bytes(x.salt as string).length !== 16 || bytes(x.iv as string).length !== 12 || bytes(x.dados as string).length < 16) throw new Error('Cofre inválido.');
  return { versao: 1, salt: x.salt as string, iv: x.iv as string, dados: x.dados as string };
}
export async function criarSessao(senha: string, salt = crypto.getRandomValues(new Uint8Array(16))): Promise<SessaoCofre> {
  if (senha.length < 12) throw new Error('Use uma senha com pelo menos 12 caracteres.');
  const material = await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations:ITERACOES, hash:'SHA-256' },material,{ name:'AES-GCM', length:256 },false,['encrypt','decrypt']);
  return { key, salt };
}
export async function cifrar(dados: DadosLocais, sessao: SessaoCofre): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const conteudo = new TextEncoder().encode(JSON.stringify(dados));
  const cifrado = await crypto.subtle.encrypt({ name:'AES-GCM', iv, additionalData: new TextEncoder().encode('nutriuti.cofre.v1') },sessao.key,conteudo);
  return JSON.stringify({ versao:1, salt:base64(sessao.salt), iv:base64(iv), dados:base64(new Uint8Array(cifrado)) } satisfies Envelope);
}
export async function abrirCofre(s: string, senha: string) {
  const e = lerEnvelope(s), sessao = await criarSessao(senha,bytes(e.salt));
  try {
    const plano = await crypto.subtle.decrypt({ name:'AES-GCM', iv:bytes(e.iv), additionalData:new TextEncoder().encode('nutriuti.cofre.v1') },sessao.key,bytes(e.dados));
    const dados = validarDados(JSON.parse(new TextDecoder().decode(plano)));
    return { dados, sessao };
  } catch { throw new Error('Não foi possível abrir: confira a senha, a integridade e a versão do arquivo.'); }
}
