import { DsMarkdown } from "@/components/ds/DsMarkdown";
import { SheetAids, SheetHints, SheetNote } from "@/components/sheet/Aids";
import { lireEnonce } from "@/lib/feuille-travail";

/** Énoncé d'une évaluation, d'un défi ou d'un entraînement, avec la mise en page et les aides d'une fiche d'exercices. */
export function EnonceTravail({ label, contenu }: { label: string; contenu: string }) {
  const { morceaux, indices, astuce, penseBetes } = lireEnonce(contenu, label);
  return (
    <SheetAids noteOpen>
      {morceaux.map(({ exemple, texte }, rang) => {
        const rendu = <DsMarkdown key={rang} source={texte} inSheet />;
        return exemple ? <div key={rang} className="fiche-exemple">{rendu}</div> : rendu;
      })}
      {penseBetes.map((texte, rang) => <SheetNote key={rang}><DsMarkdown source={texte} inSheet /></SheetNote>)}
      {astuce ? <SheetHints items={[<DsMarkdown key="astuce" source={astuce.texte} inSheet />]} last={astuce.titre} /> : null}
      {indices.length > 0 ? <SheetHints items={indices.map((texte, rang) => <DsMarkdown key={rang} source={texte} inSheet />)} /> : null}
    </SheetAids>
  );
}
