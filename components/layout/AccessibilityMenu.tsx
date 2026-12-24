"use client";

import { useEffect } from "react";
import { Check, Focus, Moon, Type, X, Zap, type LucideIcon } from "lucide-react";
import { CONFORT, choisirConfort, useConfort } from "@/lib/racine";
import { EcouterPage } from "./EcouterPage";
import { useFoxEasterEgg } from "./FoxEasterEggProvider";

export type AccessibilityProps = {
  dyslexicMode: boolean;
  darkMode: boolean;
  highContrastMode: boolean;
  onToggle: (className: string, key: string, value: boolean, setter: (value: boolean) => void) => void;
  setDyslexicMode: (value: boolean) => void;
  setDarkMode: (value: boolean) => void;
  setHighContrastMode: (value: boolean) => void;
};

const TAILLES = ["Normal", "Grand", "Très grand"];
const FONDS = ["Crème", "Jaune", "Bleu", "Vert"];

/** Les réglages de lecture : dans la fenêtre « Lecture » sur ordinateur, dans le menu sur téléphone. */
export function AccessibilityOptions({
  dyslexicMode,
  darkMode,
  highContrastMode,
  onToggle,
  setDyslexicMode,
  setDarkMode,
  setHighContrastMode,
}: AccessibilityProps) {
  const { found, total, setShowCollection } = useFoxEasterEgg();
  const taille = useConfort("taille");
  const fond = useConfort("fond");
  const calme = useConfort("calme");

  return (
    <div className="lecture-reglages">
      <Reglage icon={Type} titre="Lire plus facilement" aide="Dyslexie : lettres, mots et lignes espacés" actif={dyslexicMode} onClick={() => onToggle("dyslexic", "dyslexicMode", !dyslexicMode, setDyslexicMode)} />
      <Reglage icon={Zap} titre="Contraste fort" aide="Texte et contours plus marqués" actif={highContrastMode} onClick={() => onToggle("high-contrast", "highContrastMode", !highContrastMode, setHighContrastMode)} />
      <Reglage icon={Moon} titre="Mode sombre" aide="Fond de nuit, moins éblouissant" actif={darkMode} onClick={() => onToggle("dark", "darkMode", !darkMode, setDarkMode)} />
      <Reglage icon={Focus} titre="Rester concentré" aide="Rien ne bouge, les décors s'effacent des cours et l'accueil va à l'essentiel" actif={calme !== ""} onClick={() => choisirConfort("calme", calme ? "" : "calme")} />
      <EcouterPage className="lecture-reglage" />
      <Choix titre="Taille du texte" noms={TAILLES} valeurs={["", ...CONFORT.taille.classes]} choisi={taille} onChoix={(classe) => choisirConfort("taille", classe)} />
      {/* Le fond de couleur n'a d'effet ni la nuit, ni en contraste fort. */}
      {darkMode || highContrastMode ? null : (
        <Choix titre="Couleur du fond" noms={FONDS} valeurs={["", ...CONFORT.fond.classes]} choisi={fond} onChoix={(classe) => choisirConfort("fond", classe)} />
      )}
      <button type="button" onClick={() => setShowCollection((prev) => !prev)} className="lecture-renards">
        Renards trouvés <b>{found.length}/{total}</b>
      </button>
    </div>
  );
}

function Reglage({ icon: Icon, titre, aide, actif, onClick }: { icon: LucideIcon; titre: string; aide: string; actif: boolean; onClick: () => void }) {
  return (
    <button type="button" className="lecture-reglage" onClick={onClick} aria-pressed={actif}>
      <Icon size={18} aria-hidden />
      <span>
        <b>{titre}</b>
        <small>{aide}</small>
      </span>
      {actif ? <Check size={18} aria-hidden /> : null}
    </button>
  );
}

function Choix({ titre, noms, valeurs, choisi, onChoix }: { titre: string; noms: string[]; valeurs: string[]; choisi: string; onChoix: (valeur: string) => void }) {
  return (
    <div role="group" aria-label={titre} className="lecture-choix">
      <span>{titre}</span>
      <div>
        {noms.map((nom, i) => (
          <button key={nom} type="button" aria-pressed={choisi === valeurs[i]} data-valeur={valeurs[i] || undefined} onClick={() => onChoix(valeurs[i])}>
            {nom}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AccessibilityMenu({ onClose, ...options }: AccessibilityProps & { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="lecture-menu" role="dialog" aria-label="Confort de lecture">
      <div className="lecture-tete">
        <b>Confort de lecture</b>
        <button type="button" onClick={onClose} aria-label="Fermer">
          <X size={18} aria-hidden />
        </button>
      </div>
      <AccessibilityOptions {...options} />
    </div>
  );
}
