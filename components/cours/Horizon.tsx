/** Haut d'une fiche d'exercices : une ligne de collines pâles derrière le titre, et rien d'autre une fois au travail. */
export default function Horizon() {
  return (
    <svg className="fiche-horizon" viewBox="0 0 1600 150" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 58 130 40 290 62 470 44 640 66 860 38 1040 60 1240 34 1420 56 1600 42V150H0Z" />
      <path d="M0 92 210 76 430 96 700 74 980 98 1250 78 1440 94 1600 80V124L1420 134 1180 122 890 140 610 126 330 142 140 128 0 138Z" />
    </svg>
  );
}
