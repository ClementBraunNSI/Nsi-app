// Nom des mises à jour de contenu (une espèce de renard par version x.Y.0), lu dans src-tauri/noms-de-version.json,
// le même fichier que le workflow de publication. Un correctif (x.y.Z) garde le nom de la mise à jour qu'il corrige.
import liste from '../../src-tauri/noms-de-version.json';

const NOMS: Record<string, string> = liste.noms;

export type NomDeVersion = { nom: string; correctif: boolean };

export function nomDeVersion(version: string | null | undefined): NomDeVersion | null {
  const [majeur, mineur, correctif] = (version ?? '').split('.');
  const nom = NOMS[`${majeur}.${mineur}`];
  return nom ? { nom, correctif: Boolean(correctif) && correctif !== '0' } : null;
}

/** « version 0.4.0, Fennec » ou « version 0.4.1, correctif de Fennec ». */
export function libelleVersion(version: string | null | undefined): string {
  if (!version) return '';
  const nom = nomDeVersion(version);
  if (!nom) return `version ${version}`;
  return nom.correctif ? `version ${version}, correctif de « ${nom.nom} »` : `version ${version} « ${nom.nom} »`;
}
