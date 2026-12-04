// Icônes au trait (24 × 24), dessinées pour Plume, reprises dans Pelage et Terrier.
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

// --- Terrier ------------------------------------------------------------------------------------------------------

export const IconeConception = () => (
  <Icone>
    <path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3z" />
    <path d="M5 3l3 3-2 2-3-3M7 7l4 4" />
  </Icone>
);
export const IconeSimulation = () => (
  <Icone>
    <path d="M7 4l13 8-13 8z" />
  </Icone>
);
export const IconeDocumentation = () => (
  <Icone>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M13.5 6.5l4 4" />
  </Icone>
);
export const IconeCable = () => (
  <Icone>
    <path d="M5 19c4-1 3-7 7-7s3-6 7-7" />
    <circle cx="4" cy="20" r="1.6" />
    <circle cx="20" cy="4" r="1.6" />
  </Icone>
);
export const IconeAide = () => (
  <Icone>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" />
  </Icone>
);
export const IconeTexte = () => (
  <Icone>
    <path d="M5 6V4h14v2M12 4v16M9 20h6" />
  </Icone>
);
export const IconeBloc = () => (
  <Icone>
    <rect x="3" y="5" width="18" height="14" rx="2" />
  </Icone>
);
export const IconeSupprimer = () => (
  <Icone>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Icone>
);
export const IconeRapport = () => (
  <Icone>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </Icone>
);
export const IconeHaut = () => (
  <Icone>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icone>
);
export const IconeBas = () => (
  <Icone>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icone>
);
export const IconePlus = () => (
  <Icone>
    <path d="M12 5v14M5 12h14" />
  </Icone>
);
export const IconeMoins = () => (
  <Icone>
    <path d="M5 12h14" />
  </Icone>
);
export const IconeRetour = () => (
  <Icone>
    <path d="M15 6l-6 6 6 6" />
  </Icone>
);
export const IconeAvance = () => (
  <Icone>
    <path d="M9 6l6 6-6 6" />
  </Icone>
);
export const IconeActualiser = () => (
  <Icone>
    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
  </Icone>
);
export const IconeRecentrer = () => (
  <Icone>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icone>
);
export const IconeTortue = () => (
  <Icone>
    <path d="M4 15c0-4 3.5-7 8-7s8 3 8 7z" />
    <path d="M7 15l-1 3M17 15l1 3M20 13h2" />
  </Icone>
);
export const IconeLievre = () => (
  <Icone>
    <path d="M3 17c2-4 6-6 11-6l3-6 1 6c2 0 3 2 3 4-6 0-12 2-18 2z" />
  </Icone>
);
