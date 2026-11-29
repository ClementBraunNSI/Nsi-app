import { describe, expect, it } from 'vitest';
import { newPasswordProblem } from './password';

describe('nouveau mot de passe', () => {
  it('suit les règles du site : 8 à 72 caractères, deux saisies identiques', () => {
    expect(newPasswordProblem('court', 'court')).toMatch(/au moins 8/);
    expect(newPasswordProblem('x'.repeat(73), 'x'.repeat(73))).toMatch(/72/);
    expect(newPasswordProblem('renard-roux', 'renard-brun')).toBe('Les deux saisies ne correspondent pas.');
    expect(newPasswordProblem('renard-roux', 'renard-roux')).toBeNull();
    expect(newPasswordProblem('x'.repeat(72), 'x'.repeat(72))).toBeNull();
  });
});
