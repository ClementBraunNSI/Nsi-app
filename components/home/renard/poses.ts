/** Les renards des niveaux (dessins de l'illustrateur, scripts/blender/renards_niveaux.py) : largeur et hauteur de leur image. */
export const POSES = { 0: [1400, 493], 1: [1100, 893], 2: [900, 1103], 3: [1300, 674], 4: [1300, 826] } as const;
export type Pose = keyof typeof POSES;
