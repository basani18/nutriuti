import { describe, it, expect } from 'vitest';
import { imc, mifflin, vig, enteral, validar } from '.';

const h = { peso: 70, altura: 170, idade: 50, sexo: 'M' as const };

describe('calc', () => {
  it('imc', () => expect(imc(h)).toBeCloseTo(24.22, 2));
  it('mifflin', () => expect(mifflin(h)).toBeCloseTo(1517.5, 1));
  it('vig', () => expect(vig(250, 70)).toBeCloseTo(2.48, 2));
  it('enteral', () => expect(enteral(1750, 1.5, 22).vazao).toBeCloseTo(53.03, 2));
  it('rejeita vazio', () => expect(validar({ ...h, peso: NaN })).toHaveLength(1));
});
