import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import "./ecrans-larges.css";
import ClientLayoutShell from "@/components/layout/ClientLayoutShell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.clementbraun.info"),
  title: {
    default: "La tanière du code par Clément BRAUN",
    template: "%s | La tanière du code",
  },
};

/*
 * Avant le premier affichage. Le thème sombre est posé tout de suite, sans passer par le thème clair.
 * Sur l'accueil et la page Applications, la barre du site reste cachée avec la page (classe `ouverture`) : tout apparaît
 * ensemble quand la page est prête (useOuverture).
 * Si les scripts sont bloqués, la page s'affiche quand même au bout de six secondes (classe `depart`).
 * Compte connecté sur l'accueil : ses données sont demandées tout de suite, pendant que les scripts arrivent (components/home/compte.ts).
 */
const OUVERTURE = `(function(){var c=document.documentElement.classList;try{if(localStorage.getItem("darkMode")==="true")c.add("dark")}catch(e){}
if(location.pathname==="/"||location.pathname==="/applications"){c.add("ouverture");setTimeout(function(){c.remove("ouverture");c.add("depart")},6000)}
if(location.pathname==="/"&&/(^|; )sb-[^=]+-auth-token/.test(document.cookie))window.__accueil=fetch("/api/accueil",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: OUVERTURE }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans`}>
        <a href="#contenu" className="skip-link">Aller au contenu</a>
        <ClientLayoutShell>{children}</ClientLayoutShell>
      </body>
    </html>
  );
}