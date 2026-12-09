// Icônes au trait (24 × 24), dessinées pour Plume.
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
export const IconeImprimer = () => (
  <Icone>
    <path d="M7 9V3h10v6" />
    <path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
    <path d="M7 14h10v7H7z" />
  </Icone>
);
export const IconePlan = () => (
  <Icone>
    <path d="M4 6h16M8 12h12M12 18h8" />
    <circle cx="4" cy="12" r="0.6" />
    <circle cx="8" cy="18" r="0.6" />
  </Icone>
);
export const IconeFormule = () => (
  <Icone>
    <path d="M18 5H7l6 7-6 7h11" />
  </Icone>
);
export const IconeSchema = () => (
  <Icone>
    <circle cx="6" cy="6" r="2.5" />
    <circle cx="18" cy="8" r="2.5" />
    <circle cx="9" cy="18" r="2.5" />
    <path d="M8.4 6.6l7.2 1M7 8.3l1.4 7.3M16.4 10l-5.7 6.3" />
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

// Barre de mise en forme
export const IconeGras = () => (
  <Icone>
    <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
  </Icone>
);
export const IconeItalique = () => (
  <Icone>
    <path d="M10 5h8M6 19h8M14 5l-4 14" />
  </Icone>
);
export const IconeBarre = () => (
  <Icone>
    <path d="M4 12h16M16 6.5A4 3 0 0 0 12 5c-2.5 0-4 1.3-4 3 0 1 .5 1.8 1.4 2.4M8 17.5A4 3 0 0 0 12 19c2.5 0 4-1.3 4-3" />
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
export const IconeCases = () => (
  <Icone>
    <rect x="3" y="4" width="6" height="6" rx="1" />
    <path d="M4.5 7l1.2 1.2L8 5.8M13 7h8M13 17h8" />
    <rect x="3" y="14" width="6" height="6" rx="1" />
  </Icone>
);
export const IconeCitation = () => (
  <Icone>
    <path d="M4 7h5v5H6v3M14 7h5v5h-3v3" />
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
export const IconeCode = () => (
  <Icone>
    <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" />
  </Icone>
);
export const IconeBlocCode = () => (
  <Icone>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M10 10l-2.5 2.5L10 15M14 10l2.5 2.5L14 15" />
  </Icone>
);
export const IconeTableau = () => (
  <Icone>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18M3 15h18M10 4v16" />
  </Icone>
);
export const IconeCouper = () => (
  <Icone>
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="18" r="3" />
    <path d="M8.1 16L19 4M15.9 16L5 4" />
  </Icone>
);
export const IconeCopier = () => (
  <Icone>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Icone>
);
export const IconeColler = () => (
  <Icone>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1M9 4h6v3H9z" />
  </Icone>
);
export const IconeSeparateur = () => (
  <Icone>
    <path d="M3 12h18M8 6h8M8 18h8" />
  </Icone>
);
