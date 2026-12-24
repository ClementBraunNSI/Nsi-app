import { describe, expect, it } from 'vitest';
import { CLASSE_ESSAI, ecrireVue, estCompteEssai, etatDefi, etatEvaluation, lireVue, prenomDe, seulementEssai } from '../lib/vue-eleve';

describe('vue élève', () => {
  it("n'ouvre que les élèves de la classe d'essai", () => {
    expect(estCompteEssai({ role: 'student', classe: CLASSE_ESSAI })).toBe(true);
    for (const profil of [{ role: 'student', classe: '1NSI1' }, { role: 'student', classe: null }, { role: 'admin', classe: CLASSE_ESSAI }, { role: 'enseignant', classe: CLASSE_ESSAI }, { classe: CLASSE_ESSAI }, null, undefined]) {
      expect(estCompteEssai(profil)).toBe(false);
    }
  });

  it("met à part ce qui ne vise que la classe d'essai", () => {
    expect(seulementEssai([CLASSE_ESSAI])).toBe(true);
    expect(seulementEssai([CLASSE_ESSAI, '1NSI1'])).toBe(false);
    expect(seulementEssai(['1NSI1'])).toBe(false);
    // Révision ou fiche donnée à des élèves précis : pas de classe, elle compte comme avant.
    expect(seulementEssai([])).toBe(false);
    expect(seulementEssai(null)).toBe(false);
  });

  it('écrit et relit le cookie de la barre, sans faire confiance à son contenu', () => {
    const vue = { ici: 'b', eleves: [{ id: 'a', prenom: 'Edgar' }, { id: 'b', prenom: 'Gérard' }] };
    expect(lireVue(ecrireVue(vue))).toEqual(vue);
    for (const valeur of ['', null, 'abc', '[]', '{}', '["z",["a","Edgar"]]', '["a","Edgar"]']) expect(lireVue(valeur)).toBeNull();
  });

  it('dit où en est chaque élève', () => {
    const copie = { started_at: '2026-12-24T08:00:00Z', finished_at: null, passed: false, locked: false };
    expect(etatDefi(undefined)).toBe('Pas commencé');
    expect(etatDefi({ ...copie, started_at: null })).toBe('Pas commencé');
    expect(etatDefi(copie)).toBe('En cours');
    expect(etatDefi({ ...copie, locked: true })).toBe('Verrouillé');
    expect(etatDefi({ ...copie, finished_at: '2026-12-24T08:20:00Z' })).toBe('Arrêté');
    expect(etatDefi({ ...copie, passed: true })).toBe('Réussi');
    expect(etatEvaluation(undefined)).toBe('Pas commencée');
    expect(etatEvaluation({ status: 'en_cours', locked: true, total: null })).toBe('Verrouillée');
    expect(etatEvaluation({ status: 'rendue', locked: false, total: null })).toBe('Rendue, note à valider');
    expect(etatEvaluation({ status: 'rendue', locked: false, total: '14.25' })).toBe('Notée 14,25/20');
    expect(prenomDe('Edgar Test')).toBe('Edgar');
    expect(prenomDe('  ')).toBe('Élève');
  });
});
