import { writeFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { lireGoupil } from '../commun/fichier';
import { versDataUrl } from '../commun/images';
import { liste, paragraphe, texteBrut } from '../commun/riche';
import { DEFIS_PRESENTATION } from './defis';
import { octetsPresentation, presentationDepuis } from './document';
import { contraste, doc, identifiant, nouvelleDiapo, texteElement, titreDiapo, type Presentation } from './modele';
import { ecrirePptx, lirePptx } from './pptx';

const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const IMAGE = versDataUrl(PNG, 'image/png');

function exemple(): Presentation {
  const titre = nouvelleDiapo('titre', { titre: 'Les renards de nos villes', sousTitre: 'Lina, 2nde 3' });
  titre.notes = 'Bonjour à tous.\nJe vais parler des renards.';
  const plan = nouvelleDiapo('titre-contenu', { titre: 'Plan', points: ['Habitat', 'Alimentation', 'Cohabitation'] });
  plan.transition = 'fondu';
  plan.elements.push({ id: identifiant('i'), type: 'image', src: IMAGE, x: 900, y: 400, l: 200, h: 200 });
  plan.elements.push({ id: identifiant('f'), type: 'forme', forme: 'ellipse', couleur: '#ea580c', x: 40, y: 600, l: 80, h: 80 });
  plan.fond = '#111827';
  return { theme: 'foret', diapos: [titre, plan] };
}

describe('Lanterne : fichiers', () => {
  it('.pptx : parties attendues par PowerPoint', () => {
    const { octets, avertissements } = ecrirePptx(exemple(), 'Renards');
    expect(avertissements).toEqual([]);
    if (process.env.GOUPIL_ESSAI) writeFileSync(`${process.env.GOUPIL_ESSAI}/essai.pptx`, octets);
    const zip = unzipSync(octets);
    for (const partie of ['[Content_Types].xml', 'ppt/presentation.xml', 'ppt/slides/slide1.xml', 'ppt/slides/slide2.xml', 'ppt/slideMasters/slideMaster1.xml', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/theme/theme1.xml', 'ppt/notesSlides/notesSlide1.xml', 'ppt/notesMasters/notesMaster1.xml', 'ppt/media/image1.png'])
      expect(Object.keys(zip), partie).toContain(partie);
    const types = strFromU8(zip['[Content_Types].xml']);
    expect(types).toContain('/ppt/slides/slide2.xml');
    expect(types).toContain('Extension="png"');
    expect(strFromU8(zip['ppt/slides/slide2.xml'])).toContain('<p:fade/>');
  });

  it('.pptx aller-retour : textes, puces, image, forme, fond, notes, transition', () => {
    const { presentation } = lirePptx(ecrirePptx(exemple(), 'Renards').octets);
    expect(presentation.diapos.length).toBe(2);
    const [a, b] = presentation.diapos;
    expect(a.elements.map(texteElement).filter(Boolean)).toEqual(['Les renards de nos villes', 'Lina, 2nde 3']);
    expect(a.notes).toBe('Bonjour à tous.\nJe vais parler des renards.');
    const corps = b.elements.find((e) => e.type === 'texte' && texteElement(e).includes('Habitat'));
    expect(corps?.type === 'texte' && corps.contenu.content?.[0].type).toBe('bulletList');
    const image = b.elements.find((e) => e.type === 'image');
    expect(image).toMatchObject({ src: IMAGE, x: 900, y: 400, l: 200, h: 200 });
    expect(b.elements.find((e) => e.type === 'forme')).toMatchObject({ forme: 'ellipse', couleur: '#ea580c' });
    expect(b.fond).toBe('#111827');
    expect(b.transition).toBe('fondu');
  });

  it('.goupil : images rangées puis remises', () => {
    const lu = lireGoupil(octetsPresentation(exemple(), 'goupil', 'Renards').octets);
    expect(lu.module).toBe('presentation');
    expect(Object.keys(lu.images)).toEqual(['image1.png']);
    const p = presentationDepuis(lu.contenu, lu.images);
    expect(p.theme).toBe('foret');
    expect(p.diapos[1].elements.find((e) => e.type === 'image')).toMatchObject({ src: IMAGE });
  });

  it('contraste', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contraste('#facc15', '#fffcf8')!).toBeLessThan(2);
  });
});

describe('Lanterne : défis', () => {
  const defi = (id: string) => DEFIS_PRESENTATION.find((d) => d.id === id)!;
  const ecrireTitre = (p: Presentation, i: number, t: string) => {
    const e = p.diapos[i].elements.find((x) => x.type === 'texte' && x.role === 'titre');
    if (e?.type === 'texte') e.contenu = doc(paragraphe(t));
  };

  it('aucun défi n’est réussi au départ, identifiants uniques', () => {
    for (const d of DEFIS_PRESENTATION) expect(d.verifier(d.depart()), d.id).not.toBeNull();
    expect(new Set(DEFIS_PRESENTATION.map((d) => d.id)).size).toBe(DEFIS_PRESENTATION.length);
  });

  it('solutions', () => {
    const t = defi('titre').depart();
    ecrireTitre(t, 0, 'Les renards de nos villes');
    expect(defi('titre').verifier(t)).toMatch(/prénom/);
    const sous = t.diapos[0].elements.find((e) => e.type === 'texte' && e.role === 'sous-titre');
    if (sous?.type === 'texte') sous.contenu = doc(paragraphe('Hugo, 2nde 1'));
    expect(defi('titre').verifier(t)).toBeNull();

    const plan = defi('plan').depart();
    plan.diapos.push(nouvelleDiapo('titre-contenu', { titre: 'Plan', points: ['Habitat', 'Alimentation'] }));
    expect(defi('plan').verifier(plan)).toMatch(/2 points/);
    plan.diapos[1] = nouvelleDiapo('titre-contenu', { titre: 'Plan', points: ['Habitat', 'Alimentation', 'Cohabitation'] });
    expect(defi('plan').verifier(plan)).toBeNull();

    const idee = defi('une-idee').depart();
    idee.diapos[1] = nouvelleDiapo('titre-contenu', { titre: 'Où vit-il ?', points: ['Poubelles, jardins', 'Abris : cabanes, parcs'] });
    idee.diapos.push(nouvelleDiapo('titre-contenu', { titre: 'Comment vit-il ?', points: ['Peu craintif', 'Sort la nuit'] }));
    expect(defi('une-idee').verifier(idee)).toBeNull();

    const notes = defi('notes').depart();
    for (const d of notes.diapos) d.notes = 'Je présente cette partie.';
    expect(defi('notes').verifier(notes)).toBeNull();

    const contrasteDefi = defi('contraste').depart();
    for (const e of contrasteDefi.diapos[0].elements) if (e.type === 'texte') e.couleur = '#14110e';
    expect(defi('contraste').verifier(contrasteDefi)).toBeNull();

    const ordre = defi('ordre').depart();
    ordre.diapos.push(ordre.diapos.splice(1, 1)[0]);
    expect(ordre.diapos.map(titreDiapo)).toEqual(['Introduction', 'Partie 1', 'Partie 2', 'Conclusion']);
    expect(defi('ordre').verifier(ordre)).toBeNull();

    const theme = defi('theme').depart();
    theme.theme = 'nuit';
    expect(defi('theme').verifier(theme)).toMatch(/Fondu/);
    for (const d of theme.diapos) d.transition = 'fondu';
    expect(defi('theme').verifier(theme)).toBeNull();

    const image = defi('image').depart();
    image.diapos[1].elements.push({ id: 'i', type: 'image', src: IMAGE, x: 0, y: 0, l: 10, h: 10 });
    expect(defi('image').verifier(image)).toBeNull();
  });

  it('les textes de départ sont lisibles par le modèle', () => {
    const d = nouvelleDiapo('titre-contenu', { titre: 'Plan', points: ['A', 'B'] });
    expect(texteBrut(d.elements[1].type === 'texte' ? d.elements[1].contenu : doc())).toBe('A\nB');
    expect(liste('bulletList', ['x']).type).toBe('bulletList');
  });
});
