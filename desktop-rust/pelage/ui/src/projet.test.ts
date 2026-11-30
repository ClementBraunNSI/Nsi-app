import { describe, expect, it } from 'vitest';
import { cheminLocal, feuillesLiees, ligneDe, nomsDesFeuilles, pageApercu, pageUnique, titrePage } from './projet';

describe('feuilles de style reliées', () => {
  it('trouve les feuilles du dossier, dans l’ordre, sans doublon', () => {
    const html = `<head>
<link rel="stylesheet" href="style.css">
<link href='./css/theme.css' rel="Stylesheet">
<link rel="icon" href="renard.png">
<link rel="stylesheet" href="https://example.org/a.css">
<!-- <link rel="stylesheet" href="ancien.css"> -->
<link rel="stylesheet" href="style.css?v=2">
<link rel="stylesheet" href="../commun.css">
<link rel="stylesheet" href="mon%20style.css">
</head>`;
    expect(nomsDesFeuilles(html)).toEqual(['style.css', 'css/theme.css', 'mon style.css']);
    expect(feuillesLiees(html)).toHaveLength(4);
  });

  it('ne garde que les chemins du dossier de la page', () => {
    expect(cheminLocal('images/a.png')).toBe('images/a.png');
    expect(cheminLocal('./a.css#x')).toBe('a.css');
    expect(cheminLocal('css\\a.css')).toBe('css/a.css');
    for (const refuse of ['https://a.org/a.css', '/a.css', '../a.css', 'C:/a.css', 'mailto:a@b.fr', '#haut', '']) {
      expect(cheminLocal(refuse)).toBeNull();
    }
  });
});

describe('page de l’aperçu', () => {
  const feuilles = new Map([['style.css', 'h1 { color: red; }\n/* </style> */']]);

  it('remplace le lien par la feuille, sans laisser la feuille fermer la balise <style>', () => {
    const page = pageApercu('<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>a</h1></body></html>', feuilles, null);
    expect(page).toContain('<style>\nh1 { color: red; }\n/* <\\/style> */\n</style>');
    expect(page).not.toContain('<link');
    expect(page.match(/<\/style>/g)).toHaveLength(1);
  });

  it('place la sécurité et l’adresse de base avant tout le contenu, juste après le doctype', () => {
    const page = pageApercu('<!DOCTYPE html>\n<html>\n<head>\n<title>a</title></head></html>', new Map(), 'asset://localhost/dossier/');
    expect(page).toBe(
      `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="script-src 'none'"><base href="asset://localhost/dossier/">\n<html>\n<head>\n<title>a</title></head></html>`,
    );
    expect(pageApercu('<script>alert(1)</script><p>a</p>', new Map(), null)).toMatch(/^<meta[^>]+script-src 'none'[^>]+><script>/);
    expect(pageApercu('<!-- <head> --><p>a</p>', new Map(), null)).toMatch(/^<meta/);
  });

  it('laisse les liens vers des feuilles inconnues', () => {
    const html = '<link rel="stylesheet" href="https://example.org/a.css"><link rel="stylesheet" href="autre.css">';
    expect(pageApercu(html, feuilles, null)).toContain(html);
  });

  it('page en un seul fichier : nom de la feuille en commentaire', () => {
    expect(pageUnique('<head><link rel="stylesheet" href="style.css"></head>', new Map([['style.css', 'p {}']]))).toBe('<head><style>\n/* style.css */\np {}\n</style></head>');
  });
});

describe('outils', () => {
  it('lit le titre de la page', () => {
    expect(titrePage('<head><title>\n  Mon   site </title></head>')).toBe('Mon site');
    expect(titrePage('<head><!-- <title>a</title> --></head>')).toBeNull();
    expect(titrePage('<title></title>')).toBeNull();
  });

  it('compte les lignes', () => {
    expect(ligneDe('a\nb\nc', 0)).toBe(1);
    expect(ligneDe('a\nb\nc', 2)).toBe(2);
    expect(ligneDe('a\nb\nc', 4)).toBe(3);
  });
});
