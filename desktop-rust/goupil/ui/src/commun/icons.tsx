// Icônes au trait (24 × 24), dessinées pour Plume, reprises dans Pelage puis Goupil.
import type { ReactNode } from 'react';

function Icone({ children, size = 18 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const IconeNouveau = () => (
  <Icone>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M12 12v6M9 15h6" />
  </Icone>
);
export const IconeOuvrir = () => (
  <Icone>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </Icone>
);
export const IconeEnregistrer = () => (
  <Icone>
    <path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    <path d="M7 3v5h8V3M7 21v-7h10v7" />
  </Icone>
);
export const IconeExporter = () => (
  <Icone>
    <path d="M12 3v12M7 10l5 5 5-5" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </Icone>
);
export const IconeGuide = () => (
  <Icone>
    <path d="M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
  </Icone>
);
export const IconeDefis = () => (
  <Icone>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" />
  </Icone>
);
export const IconeModeles = () => (
  <Icone>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M9 21V9" />
  </Icone>
);
export const IconeLune = () => (
  <Icone>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </Icone>
);
export const IconeSoleil = () => (
  <Icone>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icone>
);
export const IconeFermer = () => (
  <Icone>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icone>
);
export const IconeCoche = () => (
  <Icone size={16}>
    <path d="M5 12l5 5L20 7" />
  </Icone>
);

export const IconeNavigateur = () => (
  <Icone>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 9h18M6.5 6.5h.01M9 6.5h.01" />
  </Icone>
);
export const IconeOrdinateur = () => (
  <Icone size={16}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </Icone>
);
export const IconeTablette = () => (
  <Icone size={16}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M11 18h2" />
  </Icone>
);
export const IconeTelephone = () => (
  <Icone size={16}>
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 18h2" />
  </Icone>
);
export const IconeProblemes = () => (
  <Icone size={15}>
    <path d="M12 3l9.5 17h-19z" />
    <path d="M12 10v4M12 17h.01" />
  </Icone>
);
export const IconeLien = () => (
  <Icone>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
  </Icone>
);
export const IconeImage = () => (
  <Icone>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </Icone>
);
export const IconeTableau = () => (
  <Icone>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18M3 15h18M10 4v16" />
  </Icone>
);
export const IconePuces = () => (
  <Icone>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" fill="currentColor" />
    <circle cx="4.5" cy="12" r="1" fill="currentColor" />
    <circle cx="4.5" cy="18" r="1" fill="currentColor" />
  </Icone>
);
export const IconeNumeros = () => (
  <Icone>
    <path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M4 9h3M4 14.5c.5-.6 1.2-.9 1.8-.6.8.4.7 1.3 0 1.9L4 18h3" />
  </Icone>
);
export const IconeCommentaire = () => (
  <Icone>
    <path d="M4 5h16v11H9l-5 4z" />
  </Icone>
);

// --- Goupil -------------------------------------------------------------------------------------------------------
export const IconeAccueil = () => (
  <Icone>
    <path d="M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5" />
  </Icone>
);
export const IconeImprimer = () => (
  <Icone>
    <path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" />
    <path d="M6 14h12v7H6z" />
  </Icone>
);
export const IconeAnnuler = () => (
  <Icone>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
  </Icone>
);
export const IconeRetablir = () => (
  <Icone>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9a5 5 0 0 0 0 10h3" />
  </Icone>
);
export const IconeAligner = ({ cote }: { cote: 'gauche' | 'centre' | 'droite' }) => (
  <Icone>
    {cote === 'gauche' ? <path d="M4 6h16M4 10h10M4 14h16M4 18h10" /> : cote === 'centre' ? <path d="M4 6h16M7 10h10M4 14h16M7 18h10" /> : <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />}
  </Icone>
);
export const IconeTriCroissant = () => (
  <Icone>
    <path d="M7 4v16M3 16l4 4 4-4" />
    <path d="M14 4h3l-3 6h3M14 14h4v6h-4z" />
  </Icone>
);
export const IconeTriDecroissant = () => (
  <Icone>
    <path d="M7 4v16M3 16l4 4 4-4" />
    <path d="M14 14h3l-3 6h3M14 4h4v6h-4z" />
  </Icone>
);
export const IconeFiltre = () => (
  <Icone>
    <path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" />
  </Icone>
);
export const IconeMfc = () => (
  <Icone>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M3 15h18M9 3v18" />
    <path d="M12 12h6v3h-6z" fill="currentColor" stroke="none" />
  </Icone>
);
export const IconeGraphique = () => (
  <Icone>
    <path d="M4 20V4M4 20h16" />
    <path d="M8 16v-5M12 16V8M16 16v-8" />
  </Icone>
);
export const IconeSomme = () => (
  <Icone>
    <path d="M18 5H6l6 7-6 7h12" />
  </Icone>
);
export const IconePlus = () => (
  <Icone>
    <path d="M12 5v14M5 12h14" />
  </Icone>
);
export const IconeBordure = () => (
  <Icone>
    <rect x="4" y="4" width="16" height="16" />
    <path d="M12 4v16M4 12h16" strokeDasharray="2 2" />
  </Icone>
);
export const IconeIndice = () => (
  <Icone>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
  </Icone>
);
export const IconeRecommencer = () => (
  <Icone>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Icone>
);
