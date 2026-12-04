// Ligne de commande : saisie, historique (flèches haut et bas), Ctrl+C pour interrompre, cls pour effacer.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Terminal } from '../sim/applis/terminal';
import type { PropsLogiciel } from './types';

const ACCUEIL = `Terrier — ligne de commande. Tapez « help » pour la liste des commandes.\n`;

/** Un terminal par machine, gardé pendant toute la simulation (dossier courant, historique, sortie). */
const terminaux = new WeakMap<object, { terminal: Terminal; sortie: string }>();

export function LigneDeCommande({ hote, sim, fermer }: PropsLogiciel) {
  const etat = useMemo(() => {
    let e = terminaux.get(hote);
    if (!e) {
      e = { terminal: new Terminal(hote, sim), sortie: ACCUEIL };
      terminaux.set(hote, e);
    }
    return e;
  }, [hote, sim]);
  const [sortie, setSortie] = useState(etat.sortie);
  const [saisie, setSaisie] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [position, setPosition] = useState<number | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const terminal = etat.terminal;

  const ecrire = (texte: string) => {
    etat.sortie += texte;
    setSortie(etat.sortie);
  };

  useLayoutEffect(() => {
    if (zone.current) zone.current.scrollTop = zone.current.scrollHeight;
  }, [sortie, enCours]);

  useEffect(() => {
    champ.current?.focus();
  }, [enCours]);

  const executer = async () => {
    const ligne = saisie;
    setSaisie('');
    setPosition(null);
    ecrire(`${terminal.invite}${ligne}\n`);
    setEnCours(true);
    const resultat = await terminal.executer(ligne, ecrire);
    setEnCours(false);
    if (resultat === 'cls') {
      etat.sortie = '';
      setSortie('');
    } else if (resultat === 'exit') fermer();
    else if (etat.sortie && !etat.sortie.endsWith('\n')) ecrire('\n');
  };

  const touche = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'c' && e.ctrlKey) {
      e.preventDefault();
      if (enCours) {
        terminal.interrompre();
        ecrire('^C\n');
      } else {
        ecrire(`${terminal.invite}${saisie}^C\n`);
        setSaisie('');
      }
      return;
    }
    if (enCours) return;
    if (e.key === 'Enter') void executer();
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const historique = terminal.historique;
      if (!historique.length) return;
      let p = position ?? historique.length;
      p = e.key === 'ArrowUp' ? Math.max(0, p - 1) : Math.min(historique.length, p + 1);
      setPosition(p);
      setSaisie(historique[p] ?? '');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      etat.sortie = '';
      setSortie('');
    }
  };

  return (
    <div className="terminal" ref={zone} onClick={() => window.getSelection()?.isCollapsed && champ.current?.focus()}>
      <pre>{sortie}</pre>
      <div className="saisie">
        {!enCours && <span>{terminal.invite}</span>}
        <input
          ref={champ}
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={touche}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Commande"
          readOnly={enCours}
        />
      </div>
    </div>
  );
}
