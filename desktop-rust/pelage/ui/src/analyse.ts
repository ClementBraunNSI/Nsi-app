// Analyse du code, en français : les erreurs qu'un navigateur corrige en silence (balise jamais fermée, « ; »
// oublié, propriété mal écrite, couleur en français…) sont signalées à l'endroit exact, avec la correction à faire.
// Trois niveaux : « erreur » (le rendu n'est pas celui voulu), « attention » (rendu correct, mais page fragile ou
// difficile d'accès), « conseil » (bonne habitude).
//
// L'analyse ne dépend pas du navigateur (pas de DOMParser) : elle lit le texte elle-même, pour connaître la position
// de chaque balise et tourner dans les tests.
import {
  BALISES,
  BALISES_EN_FRANCAIS,
  BRUTES,
  COULEURS,
  COULEURS_EN_FRANCAIS,
  FERMENT_P,
  FERMETURE_FACULTATIVE,
  GLOBALES,
  MOTS_CLES,
  OBSOLETES,
  PROPRIETES,
  PROPRIETES_COULEUR,
  PROPRIETES_EN_FRANCAIS,
  PROPRIETES_LONGUEUR,
  procheDe,
  PSEUDO_CLASSES,
  PSEUDO_ELEMENTS,
  UNITES,
  VALEURS_EN_FRANCAIS,
  VIDES,
} from './reference';
import { ligneDe } from './projet';

export type Gravite = 'erreur' | 'attention' | 'conseil';
/** `debut` et `fin` : positions dans le texte du fichier. */
export type Probleme = { fichier: string; debut: number; fin: number; gravite: Gravite; message: string };

/** Classes et identifiants de la page : un sélecteur qui n'en vise aucun est signalé. */
export type Contexte = { classes: Set<string>; ids: Set<string> };

type Signaler = (debut: number, fin: number, gravite: Gravite, message: string) => void;

// ---------------------------------------------------------------------------------------------------------------
// HTML : découpage en balises

type Attribut = { nom: string; valeur: string | null; debut: number; vDebut: number; vFin: number };
type Ouvrante = { t: 'ouvrante'; nom: string; debut: number; nomFin: number; fin: number; attrs: Attribut[]; autoFermee: boolean; complete: boolean };
type Fermante = { t: 'fermante'; nom: string; debut: number; nomFin: number; fin: number };
type Brut = { t: 'brut'; nom: string; debut: number; fin: number };
type Jeton = Ouvrante | Fermante | Brut | { t: 'doctype'; debut: number; fin: number };

const ESPACE = /\s/;

function decouperHtml(source: string, signaler: Signaler): Jeton[] {
  const n = source.length;
  const sortie: Jeton[] = [];
  let i = 0;
  while (i < n) {
    const chevron = source.indexOf('<', i);
    if (chevron < 0) break;
    i = chevron;
    if (source.startsWith('<!--', i)) {
      const fin = source.indexOf('-->', i + 4);
      if (fin < 0) {
        signaler(i, i + 4, 'erreur', 'Ce commentaire n’est jamais fermé : il manque « --> », et tout ce qui suit est caché.');
        break;
      }
      i = fin + 3;
      continue;
    }
    if (source[i + 1] === '!' || source[i + 1] === '?') {
      const fin = source.indexOf('>', i);
      const bout = fin < 0 ? n : fin + 1;
      if (/^<!doctype/i.test(source.slice(i, i + 9))) sortie.push({ t: 'doctype', debut: i, fin: bout });
      i = bout;
      continue;
    }
    const fermante = source[i + 1] === '/';
    const nomDebut = i + (fermante ? 2 : 1);
    const nomTrouve = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(source.slice(nomDebut, nomDebut + 60));
    if (!nomTrouve) {
      if (/^<\/?\s+[a-zA-Z]/.test(source.slice(i, i + 24))) {
        signaler(i, i + 2, 'erreur', 'Pas d’espace entre « < » et le nom de la balise : le navigateur affiche ce « < » comme du texte.');
      }
      i += 1;
      continue;
    }
    const nom = nomTrouve[0].toLowerCase();
    const nomFin = nomDebut + nomTrouve[0].length;

    if (fermante) {
      let j = nomFin;
      while (j < n && source[j] !== '>' && source[j] !== '<') j += 1;
      if (source[j] !== '>') signaler(i, nomFin, 'erreur', `Il manque « > » à la fin de </${nom}>.`);
      else if (source.slice(nomFin, j).trim()) {
        signaler(i, j + 1, 'attention', `Une balise fermante ne prend pas d’attributs : écrire seulement </${nom}>.`);
      }
      const fin = source[j] === '>' ? j + 1 : j;
      sortie.push({ t: 'fermante', nom, debut: i, nomFin, fin });
      i = fin;
      continue;
    }

    const attrs: Attribut[] = [];
    let autoFermee = false;
    let complete = false;
    let j = nomFin;
    while (j < n) {
      while (j < n && ESPACE.test(source[j])) j += 1;
      if (j >= n) break;
      const c = source[j];
      if (c === '>') {
        complete = true;
        j += 1;
        break;
      }
      if (source.startsWith('/>', j)) {
        autoFermee = true;
        complete = true;
        j += 2;
        break;
      }
      if (c === '<') break;
      if (c === '/') {
        j += 1;
        continue;
      }
      if (c === '"' || c === "'") {
        signaler(j, j + 1, 'erreur', `Guillemet inattendu dans <${nom}> : il manque sans doute le nom de l’attribut et « = » avant la valeur.`);
        const autre = source.indexOf(c, j + 1);
        j = autre < 0 ? n : autre + 1;
        continue;
      }
      const debutAttribut = j;
      while (j < n && !/[\s=>/<"']/.test(source[j])) j += 1;
      const nomAttribut = source.slice(debutAttribut, j).toLowerCase();
      let k = j;
      while (k < n && ESPACE.test(source[k])) k += 1;
      let valeur: string | null = null;
      let vDebut = j;
      let vFin = j;
      if (source[k] === '=') {
        k += 1;
        while (k < n && ESPACE.test(source[k])) k += 1;
        const guillemet = source[k];
        if (guillemet === '"' || guillemet === "'") {
          const ferme = source.indexOf(guillemet, k + 1);
          vDebut = k + 1;
          if (ferme < 0) {
            signaler(k, k + 1, 'erreur', `Le guillemet ouvert pour ${nomAttribut} n’est jamais fermé.`);
            valeur = source.slice(k + 1);
            vFin = n;
            k = n;
          } else {
            valeur = source.slice(k + 1, ferme);
            vFin = ferme;
            k = ferme + 1;
            const chevronDedans = valeur.indexOf('>');
            if (chevronDedans >= 0 && nomAttribut !== 'srcdoc' && (valeur.includes('\n') || valeur.includes('</'))) {
              // Guillemet fermant oublié : la balise s'arrête, pour l'auteur, au premier « > ».
              signaler(
                vDebut - 1,
                vDebut + chevronDedans,
                'erreur',
                `Il manque sans doute le guillemet fermant après ${nomAttribut}="${valeur.slice(0, chevronDedans)} : la valeur déborde sur la suite du code.`,
              );
              attrs.push({ nom: nomAttribut, valeur: valeur.slice(0, chevronDedans), debut: debutAttribut, vDebut, vFin: vDebut + chevronDedans });
              j = vDebut + chevronDedans + 1;
              complete = true;
              break;
            }
          }
        } else {
          vDebut = k;
          while (k < n && !/[\s>]/.test(source[k])) k += 1;
          valeur = source.slice(vDebut, k);
          vFin = k;
          if (!valeur) signaler(debutAttribut, k, 'erreur', `L’attribut ${nomAttribut} n’a pas de valeur après « = ».`);
        }
        j = k;
      }
      attrs.push({ nom: nomAttribut, valeur, debut: debutAttribut, vDebut, vFin });
    }
    if (!complete) signaler(i, nomFin, 'erreur', `Il manque « > » pour fermer la balise <${nom}>.`);
    sortie.push({ t: 'ouvrante', nom, debut: i, nomFin, fin: j, attrs, autoFermee, complete });
    i = j;

    if (BRUTES.has(nom) && complete && !autoFermee) {
      const reste = source.slice(i);
      const fin = reste.search(new RegExp(`</${nom}[\\s>/]`, 'i'));
      const bout = fin < 0 ? n : i + fin;
      sortie.push({ t: 'brut', nom, debut: i, fin: bout });
      i = bout;
    }
  }
  return sortie;
}

// ---------------------------------------------------------------------------------------------------------------
// HTML : imbrication et attributs

type Ouverte = { nom: string; jeton: Ouvrante };

const TITRES = /^h[1-6]$/;

function suggestionBalise(nom: string): string {
  const francais = BALISES_EN_FRANCAIS[nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
  if (francais) return ` Les balises s’écrivent en anglais : ${francais}.`;
  const proche = procheDe(nom, BALISES);
  return proche ? ` Peut-être <${proche}> ?` : '';
}

/** Résultat de l'analyse d'une page : problèmes, et ce que le CSS peut viser. */
export type AnalyseHtml = { problemes: Probleme[]; contexte: Contexte; titre: boolean };

export function analyserHtml(source: string, fichier: string, avecCss = true): AnalyseHtml {
  const problemes: Probleme[] = [];
  const signaler: Signaler = (debut, fin, gravite, message) => problemes.push({ fichier, debut, fin: Math.max(fin, debut + 1), gravite, message });
  const jetons = decouperHtml(source, signaler);
  const ligne = (jeton: { debut: number }) => ligneDe(source, jeton.debut);
  const contexte: Contexte = { classes: new Set(), ids: new Set() };
  const pile: Ouverte[] = [];
  const blocsCss: { debut: number; fin: number; declarations: boolean }[] = [];
  let pFermesParLeNavigateur = 0;
  let javascriptSignale = false;

  const signalerJavascript = (debut: number, fin: number, quoi: string) => {
    if (javascriptSignale) return;
    javascriptSignale = true;
    signaler(debut, fin, 'conseil', `Pelage n’exécute pas le JavaScript : ${quoi} est ignoré dans l’aperçu.`);
  };

  /** Retire de la pile la balise à l'indice `k` et celles ouvertes après elle. */
  const fermerJusqua = (k: number) => {
    pile.length = k;
  };

  /** Cherche `noms` dans la pile, du haut vers le bas, sans dépasser une balise de `limites`. */
  const chercher = (noms: string[], limites: string[]): number => {
    for (let k = pile.length - 1; k >= 0; k -= 1) {
      if (noms.includes(pile[k].nom)) return k;
      if (limites.includes(pile[k].nom)) return -1;
    }
    return -1;
  };

  const fermetureSousEntendue = (k: number, avant: Ouvrante) => {
    const ouverte = pile[k];
    signaler(
      ouverte.jeton.debut,
      ouverte.jeton.nomFin,
      'conseil',
      `La balise <${ouverte.nom}> (ligne ${ligne(ouverte.jeton)}) n’est pas fermée : ajouter </${ouverte.nom}> avant <${avant.nom}> (ligne ${ligne(avant)}).`,
    );
    fermerJusqua(k);
  };

  const ids = new Map<string, number>();
  for (const jeton of jetons) {
    if (jeton.t === 'brut') {
      if (jeton.nom === 'style' && avecCss) blocsCss.push({ debut: jeton.debut, fin: jeton.fin, declarations: false });
      continue;
    }
    if (jeton.t === 'doctype') continue;
    const { nom } = jeton;

    // SVG et MathML ont leurs propres balises (<circle>, <path>…).
    const dansSvg = pile.some((ouverte) => ouverte.nom === 'svg' || ouverte.nom === 'math');
    if (jeton.t === 'ouvrante') {
      if (!BALISES.has(nom) && !nom.includes('-') && !dansSvg) {
        signaler(jeton.debut, jeton.nomFin, 'erreur', `La balise <${nom}> n’existe pas en HTML.${suggestionBalise(nom)}`);
      } else if (OBSOLETES[nom]) {
        signaler(jeton.debut, jeton.nomFin, 'attention', `La balise <${nom}> est obsolète : la mise en forme se fait en CSS (${OBSOLETES[nom]}).`);
      }
      if (nom === 'script') signalerJavascript(jeton.debut, jeton.nomFin, 'ce script');

      const vus = new Set<string>();
      for (const attribut of jeton.attrs) {
        const fin = attribut.valeur === null ? attribut.debut + attribut.nom.length : attribut.vFin + 1;
        if (vus.has(attribut.nom)) signaler(attribut.debut, fin, 'attention', `L’attribut ${attribut.nom} est écrit deux fois : seul le premier compte.`);
        vus.add(attribut.nom);
        const valeur = attribut.valeur ?? '';
        if (/^on[a-z]+$/.test(attribut.nom)) signalerJavascript(attribut.debut, fin, `l’attribut ${attribut.nom}`);
        if (attribut.nom === 'class') {
          for (const classe of valeur.split(/[\s,]+/).filter(Boolean)) contexte.classes.add(classe.replace(/^\./, ''));
          if (valeur.includes(',')) signaler(attribut.vDebut, attribut.vFin, 'attention', `Les classes se séparent par des espaces, sans virgule : class="${valeur.replace(/\s*,\s*/g, ' ')}".`);
          else if (/(^|\s)\./.test(valeur)) {
            signaler(attribut.vDebut, attribut.vFin, 'erreur', `Dans class, le nom s’écrit sans point : class="${valeur.replace(/(^|\s)\./g, '$1')}". Le point sert seulement dans le sélecteur CSS.`);
          }
        }
        if (attribut.nom === 'id') {
          const id = valeur.trim();
          contexte.ids.add(id.replace(/^#/, ''));
          if (/\s/.test(id)) signaler(attribut.vDebut, attribut.vFin, 'erreur', 'Un identifiant (id) ne contient pas d’espace : utiliser un tiret, par exemple id="mon-titre".');
          else if (id.startsWith('#')) signaler(attribut.vDebut, attribut.vFin, 'erreur', `Dans id, le nom s’écrit sans « # » : id="${id.slice(1)}". Le « # » sert dans le sélecteur CSS et dans les liens.`);
          else if (ids.has(id)) signaler(attribut.vDebut, attribut.vFin, 'attention', `L’identifiant « ${id} » est déjà utilisé ligne ${ids.get(id)} : un id doit être unique dans la page (pour plusieurs balises, utiliser une classe).`);
          else if (id) ids.set(id, ligneDe(source, attribut.vDebut));
        }
        if (attribut.nom === 'style' && avecCss && attribut.valeur !== null) blocsCss.push({ debut: attribut.vDebut, fin: attribut.vFin, declarations: true });
        if ((attribut.nom === 'src' || attribut.nom === 'href') && valeur) {
          if (/^[a-z]:[\\/]|^file:/i.test(valeur)) {
            signaler(attribut.vDebut, attribut.vFin, 'attention', 'Ce chemin désigne un fichier de cet ordinateur seulement : écrire un chemin depuis le dossier de la page, par exemple images/photo.png.');
          } else if (valeur.includes('\\')) {
            signaler(attribut.vDebut, attribut.vFin, 'attention', `Dans un chemin, utiliser « / » et non « \\ » : ${valeur.replace(/\\/g, '/')}.`);
          } else if (/^www\./i.test(valeur)) {
            signaler(attribut.vDebut, attribut.vFin, 'erreur', `Une adresse Internet commence par https:// : « https://${valeur} ». Sans cela, le navigateur cherche un fichier « ${valeur} » dans le dossier de la page.`);
          }
        }
      }
      if (nom === 'img') {
        if (!vus.has('src')) signaler(jeton.debut, jeton.nomFin, 'erreur', 'Il manque l’attribut src, le chemin de l’image : <img src="images/photo.png" alt="…">.');
        if (!vus.has('alt')) signaler(jeton.debut, jeton.nomFin, 'attention', 'Il manque l’attribut alt : il décrit l’image aux personnes qui ne la voient pas (alt="…").');
      }
      if (nom === 'a' && !vus.has('href')) signaler(jeton.debut, jeton.nomFin, 'conseil', 'Ce lien n’a pas d’adresse : ajouter href="…".');
      if (nom === 'link' && !vus.has('rel') && /\.css$/i.test(jeton.attrs.find((a) => a.nom === 'href')?.valeur ?? '')) {
        signaler(jeton.debut, jeton.nomFin, 'erreur', 'Pour relier une feuille de style, ajouter rel="stylesheet" : <link rel="stylesheet" href="style.css">.');
      }

      // Fermetures que le navigateur fait de lui-même.
      if (FERMENT_P.has(nom)) {
        const k = chercher(['p'], ['table', 'td', 'th', 'caption', 'button', 'html', 'template', 'svg']);
        if (k >= 0) {
          if (nom === 'p') fermetureSousEntendue(k, jeton);
          else {
            const p = pile[k].jeton;
            signaler(
              jeton.debut,
              jeton.nomFin,
              'attention',
              `Un paragraphe <p> (ligne ${ligne(p)}) ne peut pas contenir <${nom}> : le navigateur ferme le paragraphe juste avant. Fermer </p> avant <${nom}>, ou utiliser <div> à la place de <p>.`,
            );
            fermerJusqua(k);
            pFermesParLeNavigateur += 1;
          }
        }
      }
      if (nom === 'li') {
        const k = chercher(['li'], ['ul', 'ol', 'menu']);
        if (k >= 0) fermetureSousEntendue(k, jeton);
      }
      if (nom === 'td' || nom === 'th') {
        const k = chercher(['td', 'th'], ['tr', 'table']);
        if (k >= 0) fermetureSousEntendue(k, jeton);
      }
      if (nom === 'tr') {
        const k = chercher(['tr'], ['table', 'thead', 'tbody', 'tfoot']);
        if (k >= 0) fermetureSousEntendue(k, jeton);
      }
      if (nom === 'dt' || nom === 'dd') {
        const k = chercher(['dt', 'dd'], ['dl']);
        if (k >= 0) fermetureSousEntendue(k, jeton);
      }
      if (nom === 'option') {
        const k = chercher(['option'], ['select', 'datalist', 'optgroup']);
        if (k >= 0) fermetureSousEntendue(k, jeton);
      }

      if (VIDES.has(nom)) continue;
      if (jeton.autoFermee) {
        if (dansSvg || nom === 'svg' || nom === 'math') continue;
        signaler(jeton.debut, jeton.fin, 'attention', `En HTML, « /> » ne ferme pas <${nom}> : écrire <${nom}></${nom}>. Seules les balises vides comme <br> ou <img> s’écrivent sans balise fermante.`);
      }
      if (jeton.complete) pile.push({ nom, jeton });
      continue;
    }

    // Balise fermante
    if (VIDES.has(nom)) {
      signaler(jeton.debut, jeton.fin, 'erreur', `<${nom}> n’a pas de balise fermante : retirer </${nom}>.`);
      continue;
    }
    let k = -1;
    for (let m = pile.length - 1; m >= 0; m -= 1) {
      if (pile[m].nom === nom) {
        k = m;
        break;
      }
    }
    if (k < 0) {
      const dessus = pile[pile.length - 1];
      if (nom === 'p' && pFermesParLeNavigateur > 0) {
        pFermesParLeNavigateur -= 1;
      } else if (dessus && TITRES.test(nom) && TITRES.test(dessus.nom)) {
        signaler(jeton.debut, jeton.fin, 'erreur', `Le titre <${dessus.nom}> (ligne ${ligne(dessus.jeton)}) se ferme avec </${dessus.nom}>, pas </${nom}>.`);
        pile.pop();
      } else if (!BALISES.has(nom) && !nom.includes('-') && !dansSvg) {
        signaler(jeton.debut, jeton.fin, 'erreur', `La balise </${nom}> n’existe pas en HTML.${suggestionBalise(nom)}`);
      } else {
        signaler(
          jeton.debut,
          jeton.fin,
          'erreur',
          `</${nom}> ne ferme aucune balise ouverte : <${nom}> manque plus haut, ou cette balise fermante est en trop.` +
            (dessus ? ` La dernière balise ouverte est <${dessus.nom}> (ligne ${ligne(dessus.jeton)}).` : ''),
        );
      }
      continue;
    }
    for (let m = pile.length - 1; m > k; m -= 1) {
      const ouverte = pile[m];
      if (ouverte.jeton.autoFermee) continue;
      if (FERMETURE_FACULTATIVE.has(ouverte.nom)) {
        signaler(ouverte.jeton.debut, ouverte.jeton.nomFin, 'conseil', `La balise <${ouverte.nom}> (ligne ${ligne(ouverte.jeton)}) n’est pas fermée : ajouter </${ouverte.nom}>.`);
      } else if (nom === 'body' || nom === 'html') {
        signaler(ouverte.jeton.debut, ouverte.jeton.nomFin, 'erreur', `La balise <${ouverte.nom}> (ligne ${ligne(ouverte.jeton)}) n’est jamais fermée : ajouter </${ouverte.nom}> avant </${nom}>.`);
      } else {
        signaler(
          ouverte.jeton.debut,
          ouverte.jeton.nomFin,
          'erreur',
          `La balise <${ouverte.nom}> (ligne ${ligne(ouverte.jeton)}) doit être fermée avant </${nom}> (ligne ${ligne(jeton)}) : les balises se ferment dans l’ordre inverse de leur ouverture.`,
        );
      }
    }
    fermerJusqua(k);
  }

  for (const ouverte of pile) {
    if (['html', 'head', 'body'].includes(ouverte.nom) || ouverte.jeton.autoFermee) continue;
    const { jeton } = ouverte;
    if (BRUTES.has(ouverte.nom)) {
      signaler(jeton.debut, jeton.nomFin, 'erreur', `La balise <${ouverte.nom}> n’est jamais fermée : tout ce qui la suit est lu comme son contenu. Ajouter </${ouverte.nom}>.`);
    } else {
      signaler(
        jeton.debut,
        jeton.nomFin,
        FERMETURE_FACULTATIVE.has(ouverte.nom) ? 'conseil' : 'erreur',
        `La balise <${ouverte.nom}> (ligne ${ligne(jeton)}) n’est jamais fermée : ajouter </${ouverte.nom}>.`,
      );
    }
  }

  // Page complète (et non simple extrait) : les éléments que toute page doit avoir.
  const ouvrantes = jetons.filter((jeton): jeton is Ouvrante => jeton.t === 'ouvrante');
  const pageComplete = jetons.some((jeton) => jeton.t === 'doctype') || ouvrantes.some((jeton) => ['html', 'head', 'body'].includes(jeton.nom));
  const titre = ouvrantes.some((jeton) => jeton.nom === 'title');
  if (pageComplete) {
    const debutLigne = Math.max(1, source.indexOf('\n') < 0 ? source.length : source.indexOf('\n'));
    if (!jetons.some((jeton) => jeton.t === 'doctype')) {
      signaler(0, debutLigne, 'conseil', 'Commencer la page par <!DOCTYPE html> : sans lui, le navigateur imite les très anciens navigateurs et la mise en page peut changer.');
    }
    const html = ouvrantes.find((jeton) => jeton.nom === 'html');
    if (html && !html.attrs.some((attribut) => attribut.nom === 'lang')) {
      signaler(html.debut, html.nomFin, 'conseil', 'Indiquer la langue de la page : <html lang="fr">. La lecture à voix haute et la traduction en dépendent.');
    }
    const head = ouvrantes.find((jeton) => jeton.nom === 'head');
    const place = head ? { debut: head.debut, fin: head.nomFin } : html ? { debut: html.debut, fin: html.nomFin } : { debut: 0, fin: debutLigne };
    if (!ouvrantes.some((jeton) => jeton.nom === 'meta' && jeton.attrs.some((attribut) => attribut.nom === 'charset'))) {
      signaler(place.debut, place.fin, 'conseil', 'Ajouter <meta charset="utf-8"> dans <head> : sans lui, les accents peuvent mal s’afficher dans le navigateur.');
    }
    if (!titre) signaler(place.debut, place.fin, 'conseil', 'La page n’a pas de titre : ajouter <title>…</title> dans <head>. Il s’affiche dans l’onglet du navigateur.');
  }

  // CSS écrit dans la page : balises <style> et attributs style="…".
  for (const bloc of blocsCss) {
    const css = source.slice(bloc.debut, bloc.fin);
    for (const probleme of analyserCss(css, fichier, contexte, bloc.declarations)) {
      problemes.push({ ...probleme, debut: probleme.debut + bloc.debut, fin: probleme.fin + bloc.debut });
    }
  }

  return { problemes: trier(problemes), contexte, titre };
}

// ---------------------------------------------------------------------------------------------------------------
// CSS

/** Commentaires et contenu des chaînes remplacés par des espaces : accolades et « ; » s'y lisent sans piège. */
function masquerCss(css: string, signaler: Signaler): string {
  let sortie = '';
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const fin = css.indexOf('*/', i + 2);
      if (fin < 0) {
        signaler(i, i + 2, 'erreur', 'Ce commentaire n’est jamais fermé : il manque « */ », et tout ce qui suit est ignoré.');
        sortie += ' '.repeat(css.length - i);
        break;
      }
      sortie += css.slice(i, fin + 2).replace(/[^\n]/g, ' ');
      i = fin + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c && css[j] !== '\n') j += css[j] === '\\' ? 2 : 1;
      if (css[j] !== c) signaler(i, j, 'erreur', `Le guillemet ${c} ouvert ici n’est jamais fermé.`);
      const fin = Math.min(j + 1, css.length);
      sortie += c + ' '.repeat(Math.max(0, fin - i - 2)) + (css[j] === c ? c : css.slice(fin - 1, fin).replace(/[^\n]/, ' '));
      i = fin;
      continue;
    }
    sortie += c;
    i += 1;
  }
  return sortie;
}

const REGLES_IMBRIQUEES = new Set(['media', 'supports', 'container', 'layer', 'document', 'scope', 'starting-style']);
const REGLES_DECLARATIONS = new Set(['font-face', 'page', 'property', 'counter-style', 'font-palette-values', 'view-transition']);
const REGLES_SIMPLES = new Set(['import', 'charset', 'namespace', 'layer']);
const REGLES_IMAGES = new Set(['keyframes', '-webkit-keyframes']);
const AROBASES = new Set([...REGLES_IMBRIQUEES, ...REGLES_DECLARATIONS, ...REGLES_SIMPLES, ...REGLES_IMAGES]);

const NOMBRE = /^[-+]?(?:\d+\.?\d*|\.\d+)$/;
const DIMENSION = /^[-+]?(?:\d+\.?\d*|\.\d+)([a-zA-Z%]+)$/;
const CODE_COULEUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FONCTION_COULEUR = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/i;

/** Mots d'une valeur, hors parenthèses (`1px solid rgb(0, 0, 0)` donne trois mots). */
function mots(valeur: string): { mot: string; position: number }[] {
  const sortie: { mot: string; position: number }[] = [];
  let profondeur = 0;
  let debut = -1;
  for (let i = 0; i <= valeur.length; i += 1) {
    const c = valeur[i];
    const separe = c === undefined || (profondeur === 0 && (/\s/.test(c) || c === ','));
    if (c === '(') profondeur += 1;
    if (c === ')') profondeur = Math.max(0, profondeur - 1);
    if (separe) {
      if (debut >= 0) sortie.push({ mot: valeur.slice(debut, i), position: debut });
      debut = -1;
    } else if (debut < 0) debut = i;
  }
  return sortie;
}

function estCouleur(mot: string): boolean {
  const m = mot.toLowerCase();
  return COULEURS.has(m) || GLOBALES.has(m) || CODE_COULEUR.test(m) || FONCTION_COULEUR.test(m);
}

export function analyserCss(css: string, fichier: string, contexte: Contexte | null, declarationsSeules = false): Probleme[] {
  const problemes: Probleme[] = [];
  const signaler: Signaler = (debut, fin, gravite, message) => problemes.push({ fichier, debut, fin: Math.max(fin, debut + 1), gravite, message });
  const m = masquerCss(css, signaler);
  const n = m.length;
  let i = 0;

  const passerEspaces = () => {
    while (i < n && /\s/.test(m[i])) i += 1;
  };
  const debutTexte = (debut: number, fin: number) => {
    let d = debut;
    while (d < fin && /\s/.test(m[d])) d += 1;
    return d;
  };
  const finTexte = (debut: number, fin: number) => {
    let f = fin;
    while (f > debut && /\s/.test(m[f - 1])) f -= 1;
    return f;
  };
  const resume = (texte: string) => {
    const propre = texte.replace(/\s+/g, ' ').trim();
    return propre.length > 40 ? `${propre.slice(0, 38)}…` : propre;
  };

  // --- Valeurs
  const verifierValeur = (propriete: string, debut: number, fin: number) => {
    const brute = css.slice(debut, fin);
    const valeur = brute.replace(/\s*!\s*important\s*$/i, '');
    const v = valeur.trim().toLowerCase();
    const decalage = debut + (valeur.length - valeur.trimStart().length);
    for (const code of valeur.matchAll(/#([0-9a-zA-Z]*)/g)) {
      if (/url\(/i.test(valeur.slice(0, code.index))) break;
      if (!CODE_COULEUR.test(code[0])) {
        signaler(
          debut + code.index!,
          debut + code.index! + code[0].length,
          'erreur',
          `« ${code[0]} » n’est pas un code couleur : après « # », 3 ou 6 caractères parmi les chiffres et les lettres de a à f (par exemple #ff8800).`,
        );
        return;
      }
    }
    if (!v || GLOBALES.has(v) || /\b(?:var|calc|env|attr|min|max|clamp)\(/i.test(v)) return;
    if (propriete !== 'font-family') {
      const sansParentheses = valeur.replace(/\([^)]*\)/g, (bloc) => ' '.repeat(bloc.length));
      const virgule = /(?:^|\s)(\d+,\d+[a-z%]*)(?=\s|$)/i.exec(sansParentheses);
      if (virgule) {
        const position = debut + virgule.index + virgule[0].length - virgule[1].length;
        signaler(position, position + virgule[1].length, 'erreur', `En CSS, un nombre décimal s’écrit avec un point : « ${virgule[1].replace(',', '.')} ».`);
        return;
      }
    }
    const liste = mots(valeur.trim());

    if (PROPRIETES_COULEUR.has(propriete) && liste.length === 1 && !estCouleur(v)) {
      const francais = COULEURS_EN_FRANCAIS[v];
      const proche = procheDe(v, COULEURS);
      signaler(
        decalage,
        decalage + valeur.trim().length,
        'erreur',
        francais
          ? `« ${v} » n’est pas une couleur CSS : les noms de couleurs s’écrivent en anglais (« ${francais} »).`
          : `« ${v} » n’est pas une couleur CSS.${proche ? ` Peut-être « ${proche} » ?` : ''} Écrire un nom anglais (red), un code (#ff0000) ou rgb(255, 0, 0).`,
      );
      return;
    }

    if (PROPRIETES_LONGUEUR.has(propriete)) {
      for (let k = 0; k < liste.length; k += 1) {
        const { mot, position } = liste[k];
        const debutMot = decalage + position;
        const finMot = debutMot + mot.length;
        if (NOMBRE.test(mot) && Number(mot) !== 0) {
          const suivant = liste[k + 1]?.mot.toLowerCase();
          if (suivant && UNITES.has(suivant)) {
            signaler(debutMot, decalage + liste[k + 1].position + suivant.length, 'erreur', `Pas d’espace entre le nombre et l’unité : « ${mot}${suivant} ».`);
          } else {
            signaler(debutMot, finMot, 'erreur', `« ${mot} » : il manque l’unité, par exemple « ${mot}px ». Sans unité, la déclaration est ignorée.`);
          }
          return;
        }
        const dimension = DIMENSION.exec(mot);
        if (dimension && !UNITES.has(dimension[1].toLowerCase())) {
          const proche = procheDe(dimension[1].toLowerCase(), UNITES);
          signaler(debutMot, finMot, 'erreur', `« ${dimension[1]} » n’est pas une unité CSS.${proche ? ` Peut-être « ${mot.slice(0, mot.length - dimension[1].length)}${proche} » ?` : ' Unités courantes : px, em, rem, %.'}`);
          return;
        }
      }
    }

    const possibles = MOTS_CLES[propriete];
    if (possibles && liste.length === 1 && !possibles.includes(v)) {
      if (propriete === 'font-weight' && NOMBRE.test(v) && Number(v) >= 1 && Number(v) <= 1000) return;
      const francais = VALEURS_EN_FRANCAIS[v];
      const proche = procheDe(v, possibles);
      signaler(
        decalage,
        decalage + valeur.trim().length,
        'erreur',
        francais
          ? `« ${v} » n’est pas une valeur de ${propriete} : les valeurs s’écrivent en anglais (« ${francais} »).`
          : `« ${v} » n’est pas une valeur de ${propriete}.${proche ? ` Peut-être « ${proche} » ?` : ` Valeurs possibles : ${possibles.slice(0, 6).join(', ')}${possibles.length > 6 ? '…' : '.'}`}`,
      );
    }
  };

  // --- Une déclaration « propriété: valeur », entre `debut` et `fin` (sans le « ; »)
  const declaration = (debut: number, fin: number, vues: Map<string, number>, libre: boolean) => {
    const d = debutTexte(debut, fin);
    const f = finTexte(d, fin);
    if (d >= f) return;
    const texte = m.slice(d, f);
    const deuxPoints = texte.indexOf(':');
    if (deuxPoints < 0) {
      if (texte.includes('=')) signaler(d, f, 'erreur', 'Entre la propriété et sa valeur, écrire « : » et non « = ».');
      else if (/^[a-zA-Z-]+$/.test(texte)) {
        signaler(
          d,
          f,
          'erreur',
          PROPRIETES.has(texte.toLowerCase())
            ? `La propriété « ${texte} » n’a pas de valeur : écrire ${texte}: valeur;`
            : `« ${texte} » n’est pas une déclaration CSS : écrire propriété: valeur; (par exemple color: red;).`,
        );
      } else if (/^[a-zA-Z-]+\s+\S/.test(texte)) {
        const nom = /^[a-zA-Z-]+/.exec(texte)![0];
        signaler(d, f, 'erreur', `Il manque « : » entre la propriété et sa valeur : « ${nom}: ${texte.slice(nom.length).trim()} ».`);
      } else signaler(d, f, 'erreur', `« ${resume(texte)} » n’est pas une déclaration CSS : écrire propriété: valeur;`);
      return;
    }

    // « ; » oublié : la ligne suivante commence par une autre propriété.
    const valeurDebut = d + deuxPoints + 1;
    const oubli = /\n[ \t]*(-?[a-zA-Z][\w-]*)[ \t]*:(?!:)/.exec(m.slice(valeurDebut, f));
    if (oubli && !/[({[]/.test(m.slice(valeurDebut, valeurDebut + oubli.index).replace(/\([^)]*\)/g, ''))) {
      const finLigne = finTexte(valeurDebut, valeurDebut + oubli.index);
      const nom = m.slice(d, d + deuxPoints).trim();
      signaler(
        Math.max(d, finLigne - 1),
        finLigne,
        'erreur',
        `Il manque « ; » à la fin de cette ligne : sans lui, « ${nom} » et « ${oubli[1]} » se mélangent et aucune des deux ne s’applique.`,
      );
      declaration(d, valeurDebut + oubli.index, vues, libre);
      declaration(valeurDebut + oubli.index + 1, fin, vues, libre);
      return;
    }

    const nomBrut = m.slice(d, d + deuxPoints).trim();
    const propriete = nomBrut.toLowerCase();
    const nomDebut = d;
    const nomFin = d + nomBrut.length;
    if (!propriete) {
      signaler(d, d + 1, 'erreur', 'Il manque le nom de la propriété avant « : ».');
      return;
    }
    if (/\s/.test(propriete)) {
      signaler(nomDebut, nomFin, 'erreur', `Le nom d’une propriété s’écrit sans espace : « ${propriete.replace(/\s+/g, '-')} ».`);
      return;
    }
    if (!libre && !propriete.startsWith('-') && !PROPRIETES.has(propriete)) {
      const francais = PROPRIETES_EN_FRANCAIS[propriete.normalize('NFD').replace(/[̀-ͯ]/g, '')];
      const proche = procheDe(propriete, PROPRIETES);
      signaler(
        nomDebut,
        nomFin,
        'erreur',
        francais
          ? `« ${nomBrut} » n’est pas une propriété CSS : les propriétés s’écrivent en anglais (« ${francais} »).`
          : `La propriété « ${nomBrut} » n’existe pas.${proche ? ` Peut-être « ${proche} » ?` : ''}`,
      );
      return;
    }
    if (vues.has(propriete)) {
      signaler(nomDebut, nomFin, 'conseil', `« ${propriete} » est déjà donnée ligne ${vues.get(propriete)} dans cette règle : seule la dernière valeur compte.`);
    }
    vues.set(propriete, ligneDe(css, nomDebut));
    if (!css.slice(valeurDebut, f).replace(/!\s*important/i, '').trim()) {
      signaler(nomDebut, f, 'erreur', `« ${propriete} » n’a pas de valeur après « : ».`);
      return;
    }
    if (!libre && !propriete.startsWith('-')) verifierValeur(propriete, valeurDebut, f);
  };

  // --- Sélecteurs
  const verifierSelecteur = (debut: number, fin: number, images: boolean) => {
    const d = debutTexte(debut, fin);
    const f = finTexte(d, fin);
    const texte = css.slice(d, f);
    if (!texte) {
      signaler(fin, fin + 1, 'erreur', 'Il manque le sélecteur avant « { » : à quelles balises s’applique cette règle ?');
      return;
    }
    if (images) return;
    if (/<\/?[a-zA-Z]/.test(texte)) {
      signaler(d, f, 'erreur', `Dans un sélecteur, le nom de la balise s’écrit sans chevrons : « ${texte.replace(/[<>/]/g, '').trim()} ».`);
      return;
    }
    // Les crochets [attribut] et le contenu des parenthèses ne sont pas lus comme des balises.
    const simple = texte.replace(/\[[^\]]*\]/g, (bloc) => ' '.repeat(bloc.length)).replace(/\(([^()]*)\)/g, (bloc) => `(${' '.repeat(bloc.length - 2)})`);
    for (const morceau of simple.matchAll(/(::?|[.#])?(-?[_a-zA-ZÀ-ɏ][\wÀ-ɏ-]*)/g)) {
      const [tout, prefixe = '', nom] = morceau;
      const position = d + morceau.index!;
      const fin = position + tout.length;
      const avant = simple[morceau.index! - 1];
      if (!prefixe && avant && /[\w-]/.test(avant)) continue;
      if (prefixe === '') {
        const balise = nom.toLowerCase();
        if (BALISES.has(balise) || balise.includes('-')) continue;
        if (contexte?.classes.has(nom)) {
          signaler(position, fin, 'erreur', `« ${nom} » n’est pas une balise : pour viser les balises class="${nom}", écrire « .${nom} », avec un point.`);
        } else if (contexte?.ids.has(nom)) {
          signaler(position, fin, 'erreur', `« ${nom} » n’est pas une balise : pour viser la balise id="${nom}", écrire « #${nom} ».`);
        } else {
          signaler(position, fin, 'erreur', `« ${nom} » n’est pas une balise HTML : ce sélecteur ne désigne rien.${suggestionBalise(balise)}`);
        }
      } else if (prefixe === '.' && contexte && !contexte.classes.has(nom)) {
        const proche = procheDe(nom, contexte.classes);
        signaler(position, fin, 'attention', `Aucune balise de la page n’a la classe « ${nom} » (class="${nom}").${proche ? ` Peut-être « .${proche} » ?` : ''}`);
      } else if (prefixe === '#' && contexte && !contexte.ids.has(nom)) {
        const proche = procheDe(nom, contexte.ids);
        signaler(position, fin, 'attention', `Aucune balise de la page n’a l’identifiant « ${nom} » (id="${nom}").${proche ? ` Peut-être « #${proche} » ?` : ''}`);
      } else if (prefixe.startsWith(':')) {
        const pseudo = nom.toLowerCase();
        const connu = prefixe === '::' ? PSEUDO_ELEMENTS.has(pseudo) : PSEUDO_CLASSES.has(pseudo);
        if (!connu && !pseudo.startsWith('-')) {
          const proche = procheDe(pseudo, prefixe === '::' ? PSEUDO_ELEMENTS : PSEUDO_CLASSES);
          signaler(position, fin, 'erreur', `« ${prefixe}${nom} » n’existe pas en CSS.${proche ? ` Peut-être « ${prefixe}${proche} » ?` : ''}`);
        }
      }
    }
  };

  // --- Bloc de déclarations, après « { » : jusqu'à la « } » correspondante.
  const declarations = (accolade: number, selecteur: string, libre: boolean, images: boolean) => {
    const vues = new Map<string, number>();
    let debut = i;
    let profondeur = 0;
    while (i < n) {
      const c = m[i];
      if (c === '(') profondeur += 1;
      else if (c === ')') profondeur = Math.max(0, profondeur - 1);
      else if (c === ';' && profondeur === 0) {
        declaration(debut, i, vues, libre);
        debut = i + 1;
      } else if (c === '}') {
        declaration(debut, i, vues, libre);
        i += 1;
        return;
      } else if (c === '{') {
        // Une nouvelle règle commence : la « } » de la précédente a été oubliée.
        let debutSelecteur = debut;
        const avant = m.slice(debut, i);
        const saut = avant.lastIndexOf('\n');
        if (saut >= 0 && avant.slice(0, saut).trim()) {
          declaration(debut, debut + saut, vues, libre);
          debutSelecteur = debut + saut + 1;
        }
        const nouveau = css.slice(debutSelecteur, i);
        signaler(accolade, accolade + 1, 'erreur', `Il manque « } » pour fermer la règle « ${resume(selecteur)} » avant « ${resume(nouveau)} ».`);
        verifierSelecteur(debutSelecteur, i, images);
        const nouvelleAccolade = i;
        i += 1;
        declarations(nouvelleAccolade, nouveau, libre, images);
        return;
      }
      i += 1;
    }
    declaration(debut, n, vues, libre);
    signaler(accolade, accolade + 1, 'erreur', `L’accolade « { » de la règle « ${resume(selecteur)} » n’est jamais fermée : ajouter « } » à la fin de la règle.`);
  };

  // --- Suite de règles (feuille entière, ou intérieur d'un @media)
  const regles = (profondeur: number, images: boolean, accolade: number) => {
    while (true) {
      passerEspaces();
      if (i >= n) {
        if (profondeur > 0) signaler(accolade, accolade + 1, 'erreur', 'Cette accolade « { » n’est jamais fermée : ajouter « } ».');
        return;
      }
      if (m[i] === '}') {
        if (profondeur === 0) signaler(i, i + 1, 'erreur', 'Accolade « } » en trop : elle ne ferme aucune règle.');
        i += 1;
        if (profondeur > 0) return;
        continue;
      }
      if (m[i] === '@') {
        const debut = i;
        const nomTrouve = /^@([\w-]*)/.exec(m.slice(i, i + 40))!;
        const nom = nomTrouve[1].toLowerCase();
        let j = i + nomTrouve[0].length;
        while (j < n && m[j] !== ';' && m[j] !== '{' && m[j] !== '}') j += 1;
        if (!AROBASES.has(nom)) {
          const proche = procheDe(nom, AROBASES);
          signaler(debut, debut + nomTrouve[0].length, 'erreur', `« @${nom} » n’existe pas en CSS.${proche ? ` Peut-être « @${proche} » ?` : ''}`);
        }
        if (j >= n || m[j] !== '{') {
          i = j < n && m[j] === ';' ? j + 1 : j;
          continue;
        }
        i = j + 1;
        if (REGLES_DECLARATIONS.has(nom)) declarations(j, `@${nom}`, true, false);
        else regles(profondeur + 1, REGLES_IMAGES.has(nom), j);
        continue;
      }
      const debut = i;
      let j = i;
      while (j < n && m[j] !== '{' && m[j] !== '}') j += 1;
      let debutSelecteur = debut;
      const avant = m.slice(debut, j);
      const pointVirgule = avant.lastIndexOf(';');
      if (pointVirgule >= 0 || j >= n || m[j] === '}') {
        const bout = pointVirgule >= 0 ? debut + pointVirgule + 1 : j;
        const texte = m.slice(debut, bout).trim();
        if (/^[a-zA-Z-]+\s*:/.test(texte)) {
          signaler(debut, finTexte(debut, bout), 'erreur', 'Cette déclaration est en dehors de toute règle : l’écrire entre les accolades d’un sélecteur, par exemple body { … }.');
        } else if (texte) {
          signaler(debut, finTexte(debut, bout), 'erreur', `Il manque « { » après le sélecteur « ${resume(texte)} ».`);
        }
        if (pointVirgule < 0) {
          i = j;
          continue;
        }
        debutSelecteur = bout;
      }
      verifierSelecteur(debutSelecteur, j, images);
      i = j + 1;
      declarations(j, css.slice(debutSelecteur, j), false, images);
    }
  };

  if (declarationsSeules) {
    // Attribut style="…" : des déclarations, sans sélecteur ni accolades.
    const vues = new Map<string, number>();
    let debut = 0;
    let profondeur = 0;
    for (let k = 0; k <= n; k += 1) {
      const c = m[k];
      if (c === '(') profondeur += 1;
      else if (c === ')') profondeur = Math.max(0, profondeur - 1);
      else if (c === undefined || (c === ';' && profondeur === 0)) {
        declaration(debut, k, vues, false);
        debut = k + 1;
      }
    }
  } else regles(0, false, -1);

  return trier(problemes);
}

// ---------------------------------------------------------------------------------------------------------------

const ORDRE: Record<Gravite, number> = { erreur: 0, attention: 1, conseil: 2 };

function trier(problemes: Probleme[]): Probleme[] {
  return problemes.sort((a, b) => a.debut - b.debut || ORDRE[a.gravite] - ORDRE[b.gravite]);
}

/** Toute la page : le HTML, son CSS intégré et ses feuilles de style reliées. */
export function analyserPage(nomPage: string, html: string, feuilles: { rel: string; css: string }[]): Probleme[] {
  const page = analyserHtml(html, nomPage);
  const sortie = [...page.problemes];
  for (const feuille of feuilles) sortie.push(...analyserCss(feuille.css, feuille.rel, page.contexte));
  return sortie;
}
