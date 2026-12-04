import type { Metadata } from 'next';
import Image from 'next/image';
import { AppWindow, Check } from 'lucide-react';
import { DesktopDownloads } from '@/components/apps/DesktopDownloads';
import { expectedDesktopRelease, latestDesktopRelease, type DesktopAppId } from '@/lib/desktop-release';
import taniereConfig from '@/desktop-rust/src-tauri/tauri.conf.json';
import plumeConfig from '@/desktop-rust/plume/src-tauri/tauri.conf.json';
import pelageConfig from '@/desktop-rust/pelage/src-tauri/tauri.conf.json';
import terrierConfig from '@/desktop-rust/terrier/src-tauri/tauri.conf.json';
import styles from './applications.module.css';

export const metadata: Metadata = {
  title: 'Applications',
  description:
    'Les applications de La tanière du code, gratuites pour Windows, macOS et Linux : les exercices de Python avec Python inclus, Plume pour écrire en Markdown, Pelage pour créer des pages web en HTML et CSS et Terrier pour simuler un réseau informatique.',
  alternates: {
    canonical: '/applications',
  },
};

// Versions publiées relues sur GitHub toutes les dix minutes au plus.
export const revalidate = 600;

type Application = {
  id: DesktopAppId;
  name: string;
  kind: string;
  access: string;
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
    icon: '/images/applications/taniere-du-code.png',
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
    icon: '/images/applications/plume.png',
    version: plumeConfig.version,
    description:
      "Le texte s'écrit à gauche en Markdown, le rendu s'affiche à droite au fil de la frappe. Pour le README d'un projet, des notes de cours ou un prompt bien construit.",
    points: [
      'Un guide présente chaque notion avec un exemple à essayer.',
      'Des défis : reproduire un rendu donné. La vérification explique le premier écart et la syntaxe à utiliser.',
      "Des modèles pour démarrer le README d'un projet ou un prompt pour une IA.",
      "Export en page web autonome. Les documents restent sur l'ordinateur.",
    ],
  },
  {
    id: 'pelage',
    name: 'Pelage',
    kind: 'Créer une page web',
    access: 'Sans compte',
    icon: '/images/applications/pelage.png',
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
    icon: '/images/applications/terrier.png',
    version: terrierConfig.version,
    description:
      "Un réseau se construit sur le plan avec des ordinateurs, des switchs et des routeurs, puis prend vie en simulation. Dans la lignée de Filius, pour voir les paquets circuler d'une machine à l'autre.",
    points: [
      'Adresses IP, masques, passerelles, DHCP, routage, Wi-Fi et routeur domestique avec NAT.',
      'Sur chaque machine, des logiciels à installer : ligne de commande (ping, traceroute…), serveurs web, DNS, messagerie, pare-feu.',
      'Les échanges de données de chaque carte réseau, couche par couche, comme dans Filius.',
      "Les projets Filius (.fls) s'ouvrent directement. Les réseaux restent sur l'ordinateur.",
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
    APPLICATIONS.map(async (app) => (await latestDesktopRelease(app.id)) ?? expectedDesktopRelease(app.id, app.version)),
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

      <div className={styles.wrap}>
        {/* Pas de <header> : en thème sombre, globals.css donne un fond à tous les header. */}
        <div className={styles.hero}>
          <span className={styles.chip}>
            <AppWindow size={14} aria-hidden /> Applications
          </span>
          <h1 className={styles.title}>
            Les applications de la <em>tanière</em>
          </h1>
          <p className={styles.lead}>
            Des logiciels gratuits à installer sur Windows, macOS ou Linux, faits pour la classe et construits avec le site.
          </p>
        </div>

        <div className={styles.list}>
          {APPLICATIONS.map((app, index) => {
            const release = releases[index];
            const date = publishedOn(release.publishedAt);
            return (
              <article key={app.id} id={app.id} className={styles.app} aria-labelledby={`${app.id}-nom`}>
                <Image src={app.icon} alt="" width={96} height={96} className={styles.icon} />
                <div className="min-w-0">
                  <p className={styles.kind}>{app.kind}</p>
                  <h2 id={`${app.id}-nom`} className={styles.name}>
                    {app.name}
                  </h2>
                  <p className={styles.meta}>
                    <span className={styles.version}>Version {release.version}</span>
                    {date ? <span>publiée le {date}</span> : null}
                    <span className={styles.access}>{app.access}</span>
                  </p>
                  <p className={styles.text}>{app.description}</p>
                  <ul className={styles.points}>
                    {app.points.map((point) => (
                      <li key={point}>
                        <Check size={16} aria-hidden />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {app.note ? <p className={styles.note}>{app.note}</p> : null}
                </div>

                <div className={styles.downloads}>
                  <DesktopDownloads release={release} name={app.name}>
                    <a href={release.pageUrl} target="_blank" rel="noreferrer">
                      Détails de la version {release.version}
                    </a>
                  </DesktopDownloads>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
