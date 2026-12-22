import type { Metadata } from 'next';
import { expectedDesktopRelease, latestDesktopRelease, latestPublishedVersion, type DesktopAppId } from '@/lib/desktop-release';
import taniereConfig from '@/desktop-rust/src-tauri/tauri.conf.json';
import plumeConfig from '@/desktop-rust/plume/src-tauri/tauri.conf.json';
import pelageConfig from '@/desktop-rust/pelage/src-tauri/tauri.conf.json';
import terrierConfig from '@/desktop-rust/terrier/src-tauri/tauri.conf.json';
import goupilConfig from '@/desktop-rust/goupil/src-tauri/tauri.conf.json';
import { ApplicationsDock } from './ApplicationsDock';
import { Banner } from './Banner';
import styles from './applications.module.css';

export const metadata: Metadata = {
  title: 'Applications',
  description:
    'Les applications de La tanière du code, gratuites pour Windows, macOS et Linux : les exercices de Python avec Python inclus, Plume pour écrire en Markdown, Pelage pour créer des pages web en HTML et CSS, Terrier pour simuler un réseau informatique et Goupil pour apprendre la bureautique, avec des activités guidées.',
  alternates: {
    canonical: '/applications',
  },
};

// Versions publiées relues sur GitHub toutes les dix minutes au plus.
export const revalidate = 300;

type Application = {
  id: DesktopAppId;
  name: string;
  kind: string;
  access: string;
  /** Fichiers de l'icône sans la largeur ni l'extension : scripts/icones-applications.mjs les produit. */
  icon: string;
  /** Version écrite dans le dépôt : sert quand GitHub ne répond pas. */
  version: string;
  description: string;
  points: string[];
  note?: string;
};

const APPLICATIONS: Application[] = [
  {
    id: 'taniere',
    name: 'La tanière du code',
    kind: 'Exercices de Python',
    access: 'Avec le compte du site',
    icon: '/images/applications/taniere-du-code',
    version: taniereConfig.version,
    description:
      "Les exercices du site dans une application pensée comme un lanceur de jeu : la prochaine mission dès l'accueil, le parcours par chapitres, une arène pour coder et la collection de badges.",
    points: [
      "Python 3.12 déjà inclus : rien d'autre à installer.",
      "Même identifiant et même progression que sur le site : validations, badges, succès, carnet d'erreurs.",
      "input() fonctionne en direct et l'affichage arrive au fil de l'exécution.",
      "La messagerie avec l'enseignant, et un bouton pour lui envoyer le code en cours.",
    ],
    note: 'Les évaluations et les défis surveillés restent sur le site.',
  },
  {
    id: 'plume',
    name: 'Plume',
    kind: 'Écrire en Markdown',
    access: 'Sans compte',
    icon: '/images/applications/plume',
    version: plumeConfig.version,
    description:
      "Le texte s'écrit à gauche en Markdown, le rendu s'affiche à droite au fil de la frappe. Pour le README d'un projet, des notes de cours ou un prompt bien construit.",
    points: [
      'Un guide présente chaque notion avec un exemple à essayer.',
      'Des défis : reproduire un rendu donné. La vérification explique le premier écart et la syntaxe à utiliser.',
      'Formules mathématiques (notation LaTeX) et schémas (graphes, arbres, organigrammes, échanges entre machines), dessinés au fil de la frappe.',
      "Des modèles pour démarrer le README d'un projet ou un prompt pour une IA, et le plan du document pour s'y retrouver.",
      "Export en page web autonome, impression et PDF. Les documents restent sur l'ordinateur.",
    ],
  },
  {
    id: 'pelage',
    name: 'Pelage',
    kind: 'Créer une page web',
    access: 'Sans compte',
    icon: '/images/applications/pelage',
    version: pelageConfig.version,
    description:
      "Le HTML et le CSS s'écrivent à gauche, la page s'affiche à droite au fil de la frappe. Le HTML donne la structure de la page, le CSS lui donne son pelage.",
    points: [
      'Les erreurs expliquées en français : balise oubliée, « ; » manquant, propriété mal écrite, couleur en français…',
      'Un guide de chaque balise et propriété, avec un exemple à essayer, et des défis : reproduire une page donnée.',
      'Une page et ses feuilles de style dans des onglets, avec un aperçu ordinateur, tablette et téléphone.',
      "Aucun JavaScript n'est exécuté. Les pages restent sur l'ordinateur et s'ouvrent dans tout navigateur.",
    ],
  },
  {
    id: 'terrier',
    name: 'Terrier',
    kind: 'Simuler un réseau',
    access: 'Sans compte',
    icon: '/images/applications/terrier',
    version: terrierConfig.version,
    description:
      "Un réseau se construit sur le plan avec des ordinateurs, des switchs et des routeurs, puis prend vie en simulation. Dans la lignée de Filius, pour voir les paquets circuler d'une machine à l'autre.",
    points: [
      'Adresses IP, masques, passerelles, DHCP, routage RIP et OSPF (coût selon le débit), Wi-Fi et routeur domestique avec NAT.',
      'Dix activités guidées, du SNT à la Terminale : la vérification simule le réseau et explique ce qui ne va pas encore.',
      'Des pannes pendant la simulation : câble coupé, routeur éteint, trames perdues. Le réseau se reconfigure sous les yeux.',
      'Des logiciels à installer sur chaque machine (ligne de commande, serveurs web, DNS, messagerie, pare-feu), et les échanges de données de chaque carte réseau, couche par couche.',
      "Les projets Filius (.fls) s'ouvrent directement. Les réseaux restent sur l'ordinateur.",
    ],
  },
  {
    id: 'goupil',
    name: 'Goupil',
    kind: 'Apprendre la bureautique',
    access: 'Sans compte',
    icon: '/images/applications/goupil',
    version: goupilConfig.version,
    description:
      "Apprendre la bureautique : traitement de texte, classeur de données et présentation en diaporama, avec des défis guidés. Les fichiers Word, Excel et PowerPoint s'ouvrent et s'enregistrent directement, et LibreOffice les lit aussi.",
    points: [
      'Parchemin, le traitement de texte : titres, listes, emphase, sommaire.',
      'Boulier, le classeur : formules et graphiques associés aux données.',
      'Lanterne, la présentation : diaporama avec transitions et mode présentateur.',
      'Un seul format, .goupil, pour les trois modules, et les formats .docx, .xlsx, .pptx, .csv et .md.',
    ],
  },
];

const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

function publishedOn(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : DATE.format(date);
}

export default async function ApplicationsPage() {
  const releases = await Promise.all(
    // Sans réponse de l'API de GitHub : la dernière version publiée d'après le flux des releases, sinon celle du code.
    APPLICATIONS.map(
      async (app) => (await latestDesktopRelease(app.id)) ?? expectedDesktopRelease(app.id, (await latestPublishedVersion(app.id)) ?? app.version),
    ),
  );
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': APPLICATIONS.map((app, index) => ({
      '@type': 'SoftwareApplication',
      name: app.name,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Windows, macOS, Linux',
      softwareVersion: releases[index].version,
      description: app.description,
      url: `https://www.clementbraun.info/applications#${app.id}`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    })),
  };

  return (
    <div className={`${styles.page} font-sans selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Pas de <header> : en thème sombre, globals.css donne un fond à tous les header. */}
      <div className={styles.hero}>
        <Banner />
        <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-8">
          <h1 className={`home-title ${styles.title}`}>
            Les applications <span className="inline-block">de la <span className="text-[var(--accent)]">tanière</span></span>
          </h1>
          <p className={`home-lead ${styles.lead}`}>
            Des logiciels gratuits à installer sur Windows, macOS ou Linux, faits pour la classe et construits avec le site.
          </p>
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-24 sm:px-8">
        <ApplicationsDock
          apps={APPLICATIONS.map((app, index) => ({
            ...app,
            release: releases[index],
            date: publishedOn(releases[index].publishedAt),
          }))}
        />
      </div>
    </div>
  );
}
