// Éditeur de Parchemin : la barre d'outils (styles, police, mise en forme, listes, insertions, tableau) et la page.

import type { Editor, JSONContent } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../commun/api';
import { COULEURS_FOND, COULEURS_TEXTE, MenuSimple, Palette, Saisie } from '../commun/composants';
import {
  IconeAligner,
  IconeAnnuler,
  IconeImage,
  IconeLien,
  IconeNumeros,
  IconePlus,
  IconePuces,
  IconeRetablir,
  IconeTableau,
} from '../commun/icons';
import { choisirImage, lireImage } from '../commun/images';
import { extensionsRiches } from '../commun/riche';

const STYLES = [
  { id: 'p', label: 'Paragraphe' },
  { id: 'h1', label: 'Titre 1' },
  { id: 'h2', label: 'Titre 2' },
  { id: 'h3', label: 'Titre 3' },
  { id: 'citation', label: 'Citation' },
  { id: 'code', label: 'Code' },
] as const;

const POLICES = [
  { id: '', label: 'Police du document' },
  { id: 'Georgia, serif', label: 'Avec empattements' },
  { id: 'Verdana, sans-serif', label: 'Très lisible' },
  { id: 'Consolas, Menlo, monospace', label: 'Machine à écrire' },
];
const TAILLES = ['', '9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt', '24pt', '32pt'];

type Props = {
  contenu: JSONContent;
  visible: boolean;
  onChange: (editeur: Editor) => void;
  onPret: (editeur: Editor) => void;
  montrer: (texte: string, erreur?: boolean) => void;
};

async function insererImage(editeur: Editor, fichier: File, montrer: Props['montrer']) {
  try {
    const { src, l } = await lireImage(fichier);
    editeur.chain().focus().setImage({ src, width: Math.min(l, 600) }).run();
  } catch (erreur) {
    montrer(erreur instanceof Error ? erreur.message : String(erreur), true);
  }
}

export function EditeurTexte({ contenu, visible, onChange, onPret, montrer }: Props) {
  const reference = useRef<Editor | null>(null);
  const editeur = useEditor({
    extensions: extensionsRiches('document', 'Écrire ici… Choisir « Titre 1 » pour le titre du document.'),
    content: contenu,
    editorProps: {
      attributes: { class: 'page-texte', spellcheck: 'true', lang: 'fr' },
      // Ctrl+clic sur un lien : il s'ouvre dans le navigateur de l'ordinateur.
      handleClick: (_vue, _pos, event) => {
        const lien = (event.target as HTMLElement).closest('a');
        if (lien && (event.ctrlKey || event.metaKey)) {
          api.lien(lien.href);
          return true;
        }
        return false;
      },
      // Image collée depuis le presse-papiers.
      handlePaste: (_vue, event) => {
        const fichier = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
        if (!fichier || !reference.current) return false;
        void insererImage(reference.current, fichier, montrer);
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(editor),
  });
  reference.current = editeur;
  // L'éditeur rendu par useEditor (en développement, React en crée un premier, aussitôt détruit).
  const pretRef = useRef(onPret);
  pretRef.current = onPret;
  useEffect(() => {
    if (editeur) pretRef.current(editeur);
  }, [editeur]);

  return (
    <div className="editeur-texte" hidden={!visible}>
      {editeur ? <BarreTexte editeur={editeur} montrer={montrer} /> : null}
      <div className="bureau-texte">
        <EditorContent editor={editeur} className="feuille-texte" />
      </div>
    </div>
  );
}

function BarreTexte({ editeur, montrer }: { editeur: Editor; montrer: Props['montrer'] }) {
  const etat = useEditorState({
    editor: editeur,
    selector: ({ editor: e }) => ({
      style: e.isActive('heading', { level: 1 })
        ? 'h1'
        : e.isActive('heading', { level: 2 })
          ? 'h2'
          : e.isActive('heading', { level: 3 })
            ? 'h3'
            : e.isActive('blockquote')
              ? 'citation'
              : e.isActive('codeBlock')
                ? 'code'
                : 'p',
      gras: e.isActive('bold'),
      italique: e.isActive('italic'),
      souligne: e.isActive('underline'),
      barre: e.isActive('strike'),
      couleur: (e.getAttributes('textStyle').color as string | undefined) ?? null,
      surligne: (e.getAttributes('highlight').color as string | undefined) ?? null,
      police: (e.getAttributes('textStyle').fontFamily as string | undefined) ?? '',
      taille: (e.getAttributes('textStyle').fontSize as string | undefined) ?? '',
      align: (['center', 'right', 'justify'].find((a) => e.isActive({ textAlign: a })) ?? 'left') as string,
      puces: e.isActive('bulletList'),
      numeros: e.isActive('orderedList'),
      lien: e.isActive('link'),
      tableau: e.isActive('table'),
      peutAnnuler: e.can().undo(),
      peutRetablir: e.can().redo(),
      peutFusionner: e.can().mergeCells(),
      peutSeparer: e.can().splitCell(),
    }),
  });
  const [palette, setPalette] = useState<'texte' | 'fond' | null>(null);
  const [menu, setMenu] = useState<'inserer' | null>(null);
  const [lien, setLien] = useState(false);

  // Ctrl+K : lien.
  useEffect(() => {
    const touche = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && editeur.isFocused) {
        event.preventDefault();
        setLien(true);
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [editeur]);

  const ch = () => editeur.chain().focus();
  const choisirStyle = (id: string) => {
    const c = ch();
    if (id === 'p') c.setParagraph().run();
    else if (id === 'h1' || id === 'h2' || id === 'h3') c.setHeading({ level: Number(id[1]) as 1 | 2 | 3 }).run();
    else if (id === 'citation') (editeur.isActive('blockquote') ? c : c.setParagraph().setBlockquote()).run();
    else if (id === 'code') c.setCodeBlock().run();
  };

  return (
    <div className="outils" role="toolbar" aria-label="Mise en forme du texte" onMouseDown={(event) => (event.target as HTMLElement).closest('button') && event.preventDefault()}>
      <div className="outils-groupe">
        <button type="button" onClick={() => ch().undo().run()} disabled={!etat.peutAnnuler} title="Annuler (Ctrl+Z)" aria-label="Annuler">
          <IconeAnnuler />
        </button>
        <button type="button" onClick={() => ch().redo().run()} disabled={!etat.peutRetablir} title="Rétablir (Ctrl+Y)" aria-label="Rétablir">
          <IconeRetablir />
        </button>
      </div>
      <div className="outils-groupe">
        <select value={etat.style} onChange={(event) => choisirStyle(event.target.value)} title="Style du paragraphe" aria-label="Style du paragraphe" className="choix-style">
          {STYLES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={etat.police}
          onChange={(event) => (event.target.value ? ch().setFontFamily(event.target.value).run() : ch().unsetFontFamily().run())}
          title="Police"
          aria-label="Police"
        >
          {POLICES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <select
          value={etat.taille}
          onChange={(event) => (event.target.value ? ch().setFontSize(event.target.value).run() : ch().unsetFontSize().run())}
          title="Taille du texte"
          aria-label="Taille du texte"
          className="choix-taille"
        >
          {TAILLES.map((t) => (
            <option key={t} value={t}>
              {t ? t.replace('pt', ' pt') : 'Taille'}
            </option>
          ))}
        </select>
      </div>
      <div className="outils-groupe">
        <button type="button" className={etat.gras ? 'actif' : undefined} onClick={() => ch().toggleBold().run()} title="Gras (Ctrl+B)" aria-label="Gras">
          <span className="icone-texte">G</span>
        </button>
        <button type="button" className={etat.italique ? 'actif' : undefined} onClick={() => ch().toggleItalic().run()} title="Italique (Ctrl+I)" aria-label="Italique">
          <span className="icone-texte" style={{ fontStyle: 'italic' }}>
            I
          </span>
        </button>
        <button type="button" className={etat.souligne ? 'actif' : undefined} onClick={() => ch().toggleUnderline().run()} title="Souligné (Ctrl+U)" aria-label="Souligné">
          <span className="icone-texte" style={{ textDecoration: 'underline' }}>
            S
          </span>
        </button>
        <button type="button" className={etat.barre ? 'actif' : undefined} onClick={() => ch().toggleStrike().run()} title="Barré" aria-label="Barré">
          <span className="icone-texte" style={{ textDecoration: 'line-through' }}>
            ab
          </span>
        </button>
        <div className="ancre-palette">
          <button type="button" onClick={() => setPalette(palette === 'texte' ? null : 'texte')} title="Couleur du texte" aria-label="Couleur du texte">
            <span className="icone-texte" style={{ borderBottom: `3px solid ${etat.couleur ?? 'currentColor'}` }}>
              A
            </span>
          </button>
          {palette === 'texte' ? (
            <Palette
              couleurs={COULEURS_TEXTE}
              aucune="Couleur du document"
              choisir={(c) => {
                if (c) ch().setColor(c).run();
                else ch().unsetColor().run();
                setPalette(null);
              }}
              fermer={() => setPalette(null)}
            />
          ) : null}
        </div>
        <div className="ancre-palette">
          <button type="button" onClick={() => setPalette(palette === 'fond' ? null : 'fond')} title="Surligner" aria-label="Surligner">
            <span className="surligneur" style={{ background: etat.surligne ?? '#fef08a' }}>
              ab
            </span>
          </button>
          {palette === 'fond' ? (
            <Palette
              couleurs={COULEURS_FOND}
              aucune="Sans surlignage"
              choisir={(c) => {
                if (c) ch().setHighlight({ color: c }).run();
                else ch().unsetHighlight().run();
                setPalette(null);
              }}
              fermer={() => setPalette(null)}
            />
          ) : null}
        </div>
      </div>
      <div className="outils-groupe">
        {(['left', 'center', 'right'] as const).map((a) => (
          <button
            type="button"
            key={a}
            className={etat.align === a ? 'actif' : undefined}
            onClick={() => ch().setTextAlign(a).run()}
            title={a === 'left' ? 'Aligner à gauche' : a === 'center' ? 'Centrer' : 'Aligner à droite'}
            aria-label={a === 'left' ? 'Aligner à gauche' : a === 'center' ? 'Centrer' : 'Aligner à droite'}
          >
            <IconeAligner cote={a === 'left' ? 'gauche' : a === 'center' ? 'centre' : 'droite'} />
          </button>
        ))}
        <button type="button" className={etat.align === 'justify' ? 'actif' : undefined} onClick={() => ch().setTextAlign('justify').run()} title="Justifier" aria-label="Justifier">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
        </button>
      </div>
      <div className="outils-groupe">
        <button type="button" className={etat.puces ? 'actif' : undefined} onClick={() => ch().toggleBulletList().run()} title="Liste à puces" aria-label="Liste à puces">
          <IconePuces />
        </button>
        <button type="button" className={etat.numeros ? 'actif' : undefined} onClick={() => ch().toggleOrderedList().run()} title="Liste numérotée" aria-label="Liste numérotée">
          <IconeNumeros />
        </button>
        <button type="button" onClick={() => ch().liftListItem('listItem').run()} disabled={!etat.puces && !etat.numeros} title="Diminuer le retrait (Maj+Tab)" aria-label="Diminuer le retrait">
          <span className="icone-texte petite">⇤</span>
        </button>
        <button type="button" onClick={() => ch().sinkListItem('listItem').run()} disabled={!etat.puces && !etat.numeros} title="Augmenter le retrait : sous-liste (Tab)" aria-label="Augmenter le retrait">
          <span className="icone-texte petite">⇥</span>
        </button>
      </div>
      <div className="outils-groupe">
        <div className="ancre-palette">
          <button type="button" className={etat.lien ? 'actif' : undefined} onClick={() => setLien(true)} title="Lien (Ctrl+K)" aria-label="Lien">
            <IconeLien />
          </button>
          {lien ? (
            <Saisie
              titre="Adresse du lien"
              valeur={(editeur.getAttributes('link').href as string | undefined) ?? ''}
              aide="Sélectionner d’abord le texte du lien. Ctrl+clic sur un lien l’ouvre dans le navigateur."
              valider={(href) => {
                setLien(false);
                if (!href) return;
                const adresse = /^(https?:|mailto:)/i.test(href) ? href : /@/.test(href) && !/\//.test(href) ? `mailto:${href}` : `https://${href}`;
                if (editeur.state.selection.empty && !editeur.isActive('link')) ch().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href: adresse } }] }).run();
                else ch().extendMarkRange('link').setLink({ href: adresse }).run();
              }}
              retirer={etat.lien ? () => (setLien(false), ch().extendMarkRange('link').unsetLink().run()) : undefined}
              fermer={() => setLien(false)}
            />
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => void choisirImage().then((f) => f && insererImage(editeur, f, montrer))}
          title="Insérer une image (ou la coller avec Ctrl+V)"
          aria-label="Insérer une image"
        >
          <IconeImage />
        </button>
        <button type="button" onClick={() => ch().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insérer un tableau" aria-label="Insérer un tableau">
          <IconeTableau />
        </button>
        <div className="ancre-menu">
          <button type="button" className={menu === 'inserer' ? 'actif' : undefined} onClick={() => setMenu(menu ? null : 'inserer')} title="Insérer">
            <IconePlus /> Insérer
          </button>
          {menu === 'inserer' ? (
            <MenuSimple fermer={() => setMenu(null)} gauche>
              <button type="button" onClick={() => ch().insererSommaire().run()}>
                <strong>Sommaire</strong>
                <span>Liste des titres, mise à jour toute seule</span>
              </button>
              <button type="button" onClick={() => ch().insererSautDePage().run()}>
                <strong>Saut de page</strong>
                <span>La suite commence sur une nouvelle page (Ctrl+Entrée)</span>
              </button>
              <button type="button" onClick={() => ch().setHorizontalRule().run()}>
                <strong>Ligne de séparation</strong>
                <span>Un trait entre deux parties</span>
              </button>
              <button type="button" onClick={() => ch().insertContent(new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })).run()}>
                <strong>Date du jour</strong>
                <span>{new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </button>
            </MenuSimple>
          ) : null}
        </div>
      </div>
      {etat.tableau ? (
        <div className="outils-groupe outils-tableau" aria-label="Tableau">
          <span className="discret petit">Tableau</span>
          <button type="button" onClick={() => ch().addRowAfter().run()} title="Ajouter une ligne en dessous">
            + ligne
          </button>
          <button type="button" onClick={() => ch().addColumnAfter().run()} title="Ajouter une colonne à droite">
            + colonne
          </button>
          <button type="button" onClick={() => ch().deleteRow().run()} title="Supprimer la ligne">
            − ligne
          </button>
          <button type="button" onClick={() => ch().deleteColumn().run()} title="Supprimer la colonne">
            − colonne
          </button>
          <button type="button" onClick={() => ch().mergeCells().run()} disabled={!etat.peutFusionner} title="Fusionner les cases choisies">
            Fusionner
          </button>
          <button type="button" onClick={() => ch().splitCell().run()} disabled={!etat.peutSeparer} title="Séparer la case fusionnée">
            Séparer
          </button>
          <button type="button" onClick={() => ch().toggleHeaderRow().run()} title="Première ligne en titres de colonnes">
            En-tête
          </button>
          <button type="button" className="danger" onClick={() => ch().deleteTable().run()} title="Supprimer le tableau">
            Supprimer
          </button>
        </div>
      ) : null}
    </div>
  );
}
