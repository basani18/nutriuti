import { entre, numero } from './core';
export interface Formula { id: string; nome: string; dens: string; protL: string; agua: string; fonte: string }
export function validarFormula(f: Formula, existentes: Formula[] = []) {
  const erros: string[] = [];
  if (!f.nome.trim() || f.nome.length > 100) erros.push('Informe um nome de até 100 caracteres.');
  if (existentes.some(x => x.id !== f.id && x.nome.trim().toLocaleLowerCase('pt-BR') === f.nome.trim().toLocaleLowerCase('pt-BR'))) erros.push('Já existe uma fórmula com esse nome.');
  if (!entre(numero(f.dens),0.1,3)) erros.push('Densidade: informe de 0,1 a 3 kcal/mL.');
  if (!entre(numero(f.protL),0,300)) erros.push('Proteína: informe de 0 a 300 g/L.');
  if (f.agua && !entre(numero(f.agua),0,100)) erros.push('Água livre: informe de 0 a 100% ou deixe vazia.');
  if (!f.fonte.trim() || f.fonte.length > 300) erros.push('Informe o rótulo ou ficha técnica e a data da conferência.');
  return erros;
}
