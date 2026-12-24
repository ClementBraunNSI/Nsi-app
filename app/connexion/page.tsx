import type { Metadata } from "next";
import { Connexion } from "./Connexion";
import { Taniere } from "./Taniere";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connexion à La tanière du code avec l'identifiant et le mot de passe donnés en classe.",
};

export default function ConnexionPage() {
  return (
    <Connexion>
      <Taniere />
    </Connexion>
  );
}
