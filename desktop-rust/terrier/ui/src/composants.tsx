// Petits composants partagés : champ de saisie (adresse IP vérifiée), case à cocher, état d'un serveur, journal.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ipValide, masqueValide } from './sim/adresses';
import type { IdLogiciel, TypeNoeud } from './sim/projet';

export type Verification = 'ip' | 'ip-vide' | 'masque' | 'port' | 'pourcentage' | null;

function valide(valeur: string, verification: Verification): boolean {
  const v = valeur.trim();
  switch (verification) {
    case 'ip':
      return ipValide(v);
    case 'ip-vide':
      return v === '' || ipValide(v);
    case 'masque':
      return masqueValide(v);
    case 'port':
      return /^\d+$/.test(v) && Number(v) > 0 && Number(v) < 65536;
    case 'pourcentage':
      return /^\d+$/.test(v) && Number(v) <= 100;
    default:
      return true;
  }
}

/** Champ texte ; la saisie est gardée telle quelle, une valeur incorrecte est signalée (comme Filius, en rouge). */
export function Champ({
  label,
  valeur,
  onChange,
  verification = null,
  desactive,
  placeholder,
  type = 'text',
  aide,
}: {
  label: string;
  valeur: string;
  onChange?: (valeur: string) => void;
  verification?: Verification;
  desactive?: boolean;
  placeholder?: string;
  type?: 'text' | 'password' | 'number';
  aide?: string;
}) {
  const [local, setLocal] = useState(valeur);
  const enCours = useRef(false);
  useEffect(() => {
    if (!enCours.current) setLocal(valeur);
  }, [valeur]);
  const ok = valide(local, verification);
  return (
    <label className="champ">
      {label}
      <input
        type={type}
        value={local}
        disabled={desactive || !onChange}
        placeholder={placeholder}
        className={ok ? '' : 'invalide'}
        spellCheck={false}
        onFocus={() => (enCours.current = true)}
        onBlur={() => {
          enCours.current = false;
          setLocal(valeur);
        }}
        onChange={(e) => {
          setLocal(e.target.value);
          onChange?.(e.target.value);
        }}
      />
      {aide && <span className="aide-champ">{aide}</span>}
    </label>
  );
}

export function Case({ label, coche, onChange, desactive }: { label: ReactNode; coche: boolean; onChange: (coche: boolean) => void; desactive?: boolean }) {
  return (
    <label className="case">
      <input type="checkbox" checked={coche} disabled={desactive} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function EtatService({ marche }: { marche: boolean }) {
  return <span className={`etat-service${marche ? ' marche' : ''}`}>{marche ? 'En marche' : 'Arrêté'}</span>;
}

/** Zone de texte qui défile toute seule vers le bas quand des lignes arrivent. */
export function Journal({ lignes, vide = 'Rien pour l’instant.' }: { lignes: string[]; vide?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lignes.length]);
  return (
    <pre className="journal" ref={ref}>
      {lignes.length ? lignes.join('\n') : vide}
    </pre>
  );
}

/** Image d'un composant ou d'un logiciel (icônes dessinées pour Terrier). */
export const ICONES_NOEUDS: Record<TypeNoeud, string> = {
  ordinateur: '/icones/ordinateur.png',
  portable: '/icones/portable.png',
  switch: '/icones/switch.png',
  domestique: '/icones/domestique.png',
  routeur: '/icones/routeur.png',
  modem: '/icones/modem.png',
};

export const iconeLogiciel = (id: IdLogiciel | 'installation' | 'dhcp' | 'echanges') => `/icones/${id}.png`;
