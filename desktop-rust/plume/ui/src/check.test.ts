import { describe, expect, it } from 'vitest';
import { verifier } from './check';
import { DEFIS, LECONS, MODELES } from './content';

const echec = (attendu: string, ecrit: string) => {
  const verdict = verifier(attendu, ecrit);
  expect(verdict.ok).toBe(false);
  return verdict.ok ? '' : verdict.message;
};

describe('vérification des défis', () => {
  it('accepte les variantes de syntaxe qui donnent le même rendu', () => {
    expect(verifier('# Titre\n\n*mot* et **gras**\n\n- a\n- b', '#   Titre  \n\n\n_mot_ et __gras__\n\n* a\n* b\n').ok).toBe(true);
    expect(verifier('1. a\n2. b', '1. a\n1. b').ok).toBe(true);
    expect(verifier("C'est l’été", 'C’est l\'été').ok).toBe(true);
  });

  it('signale l’espace oubliée après les #', () => {
    expect(echec('# Mon projet', '#Mon projet')).toContain('mettre une espace après les « # » : « # Mon projet »');
  });

  it('signale un mauvais niveau de titre', () => {
    expect(echec('## Partie', '### Partie')).toContain('il en faut un de niveau 2');
  });

  it('signale une mise en forme manquante ou en trop', () => {
    expect(echec('Une **variable** utile', 'Une variable utile')).toContain('« variable » doit être en gras');
    expect(echec('Une variable utile', 'Une *variable* utile')).toContain('ne doit pas être en italique');
    expect(echec('La fonction `len`', 'La fonction len')).toContain('comme du code');
  });

  it('signale un texte différent', () => {
    expect(echec('Bonjour le monde', 'Bonjour monde')).toContain('« Bonjour le monde »');
  });

  it('vérifie les listes : type, nombre d’éléments, sous-listes, cases', () => {
    expect(echec('1. a\n2. b', '- a\n- b')).toContain('doit être numérotée');
    expect(echec('- a\n- b\n- c', '- a\n- b')).toContain('3 éléments');
    expect(echec('- web\n  - HTML', '- web\n- HTML')).toContain('sous-liste');
    expect(echec('- web\n  - HTML', '- web')).toContain('Il manque une sous-liste');
    expect(echec('- [x] fait', '- [ ] fait')).toContain('doit être cochée');
    expect(echec('- a\n- b', '-a\n-b')).toContain('espace après « - »');
  });

  it('vérifie les blocs de code, liens, images et tableaux', () => {
    expect(echec('```python\nprint(1)\n```', '```\nprint(1)\n```')).toContain('indiquer son langage');
    expect(echec('[site](https://a.fr)', '[site](https://b.fr)')).toContain('doit mener à https://a.fr');
    expect(echec('![Un renard](r.png)', '![](r.png)')).toContain('texte');
    expect(echec('| a | b |\n| --- | --- |\n| 1 | 2 |', '| a |\n| --- |\n| 1 |')).toContain('2 colonnes');
  });

  it('signale un bloc manquant ou en trop', () => {
    expect(echec('# Titre\n\nTexte', '# Titre')).toContain('Il manque un paragraphe');
    expect(echec('# Titre', '# Titre\n\nTexte en plus')).toContain('en trop à la fin');
  });

  it('vérifie les formules : contenu, place dans le texte ou centrée', () => {
    expect(verifier('Il y a $2^{n}$ valeurs.', 'Il y a $2^n$ valeurs.').ok).toBe(true);
    expect(verifier('$$\nx^2 + 1\n$$', '$$ x^2+1 $$').ok).toBe(true);
    expect(echec('Il y a $2^n$ valeurs.', 'Il y a $2_n$ valeurs.')).toContain('exposants');
    expect(echec('Il y a $2^n$ valeurs.', 'Il y a 2^n valeurs.')).toContain('[formule]');
    expect(echec('$$\nx^2\n$$', '$x^2$')).toContain('centrée');
    expect(echec('Avant\n\n$$\nx^2\n$$', 'Avant\n\nx^2')).toContain('formule centrée');
  });

  it('vérifie les schémas ligne par ligne, sans tenir compte des espaces', () => {
    const graphe = '```mermaid\ngraph LR\n  A --- B\n  B --- C\n```';
    expect(verifier(graphe, '```mermaid\ngraph LR\nB---C\nA --- B;\n```').ok).toBe(true);
    expect(echec(graphe, '```mermaid\ngraph TD\n  A --- B\n  B --- C\n```')).toContain('« graph LR »');
    expect(echec(graphe, '```mermaid\ngraph LR\n  A --- B\n```')).toContain('« B --- C »');
    expect(echec(graphe, '```mermaid\ngraph LR\n  A --- B\n  B --- C\n  C --- A\n```')).toContain('« C --- A »');
  });

  it('chaque défi est réussi par sa cible et pas par son texte de départ', () => {
    for (const defi of DEFIS) {
      expect(verifier(defi.cible, defi.cible).ok, defi.id).toBe(true);
      expect(verifier(defi.cible, defi.depart).ok, defi.id).toBe(false);
    }
  });

  it('les identifiants du contenu sont uniques', () => {
    for (const liste of [DEFIS, LECONS, MODELES]) {
      const ids = liste.map((element) => element.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
