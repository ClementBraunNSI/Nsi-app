import type { Metadata } from "next";
// Mêmes éléments que les fiches d'exercices : carte, barre des étapes, éditeur, résultat.
import "../cours/fiche-large.css";

export const metadata: Metadata = {
  title: "Enquêtes de la forêt",
  description: "Des enquêtes à résoudre dans la forêt du renard en interrogeant des données : avec des blocs, en Python ou en SQL.",
};

export default function EnquetesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
