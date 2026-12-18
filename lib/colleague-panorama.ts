import { colleaguesAlphabetical, COLLEAGUES, TERRITORY_ORDER, type Colleague, type ColleagueTerritory } from "./colleagues";

/** Taille du panorama (unités du viewBox) : 21/9, le format de l'illustration à venir. */
export const SCENE_W = 2100;
export const SCENE_H = 900;

/** Hauteur du sol le long du sentier, qui monte de la tanière au rocher du bac. */
export const groundAt = (x: number) => 800 - (x - 200) * 0.15;

/**
 * Emplacements des terriers (pied de la butte), dans l'ordre du sentier.
 * Une rangée au-dessus du sentier, une en dessous, en alternance, pour que les noms ne se touchent pas.
 */
export const SLOTS: Record<ColleagueTerritory, Array<[number, number]>> = {
  SNT: [[390, 722], [520, 810], [655, 688], [785, 776]],
  "Première": [[910, 640], [1050, 728], [1190, 596]],
  Terminale: [[1340, 680], [1490, 548]],
  Bac: [[1680, 630], [1830, 500], [1980, 585]],
};

export type ColleaguePin = {
  colleague: Colleague;
  territory: ColleagueTerritory;
  x: number;
  y: number;
};

/** Range chaque collègue dans son territoire, par ordre alphabétique, puis tous dans l'ordre du sentier. */
export function placeColleagues(colleagues: Colleague[] = COLLEAGUES): ColleaguePin[] {
  const sorted = colleaguesAlphabetical(colleagues);
  return TERRITORY_ORDER.flatMap((territory) =>
    sorted
      .filter((colleague) => colleague.territory === territory)
      .map((colleague, index) => {
        const slot = SLOTS[territory][index];
        if (!slot) throw new Error(`Plus de place dans le territoire ${territory} : ajouter un emplacement dans lib/colleague-panorama.ts`);
        return { colleague, territory, x: slot[0], y: slot[1] };
      }),
  );
}
