// Nouveau mot de passe (première connexion) : contrôle immédiat avec les règles du site, qui les vérifie de nouveau.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function newPasswordProblem(password: string, confirm: string): string | null {
  if (password.length < PASSWORD_MIN) return `Le mot de passe doit compter au moins ${PASSWORD_MIN} caractères.`;
  if (password.length > PASSWORD_MAX) return `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX} caractères.`;
  if (password !== confirm) return 'Les deux saisies ne correspondent pas.';
  return null;
}
