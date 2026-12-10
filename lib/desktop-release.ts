/**
 * Installateurs des applications de bureau, publiés par les workflows GitHub (application-bureau.yml pour
 * La tanière du code, plume.yml pour Plume, pelage.yml pour Pelage, terrier.yml pour Terrier, goupil.yml pour Goupil) dans une « Release » `<préfixe><version>` avec des noms de fichiers fixes.
 *
 * Le serveur du site lit la liste des releases (toutes les dix minutes au plus) : le navigateur de l'élève ne contacte
 * GitHub qu'au moment où il télécharge un fichier.
 */

import nomsDeVersion from '../desktop-rust/src-tauri/noms-de-version.json';

export const DESKTOP_REPOSITORY = 'ClementBraunNSI/Nsi-app';

/**
 * Nom d'une mise à jour de « La tanière du code » : une espèce de renard par mise à jour de contenu (x.Y.0), gardé
 * par ses correctifs (x.y.Z). Liste dans desktop-rust/src-tauri/noms-de-version.json, lue aussi par l'application
 * et par le workflow de publication.
 */
export function desktopVersionName(app: DesktopAppId, version: string): { nom: string; correctif: boolean } | null {
  if (app !== 'taniere') return null;
  const [majeur, mineur, correctif] = version.split('.');
  const nom = (nomsDeVersion.noms as Record<string, string>)[`${majeur}.${mineur}`];
  return nom ? { nom, correctif: Boolean(correctif) && correctif !== '0' } : null;
}

/** Préfixe des releases de chaque application et début des noms de ses fichiers. */
export const DESKTOP_APPS = {
  taniere: { tagPrefix: 'bureau-v', filePrefix: 'taniere-du-code' },
  plume: { tagPrefix: 'plume-v', filePrefix: 'plume' },
  pelage: { tagPrefix: 'pelage-v', filePrefix: 'pelage' },
  terrier: { tagPrefix: 'terrier-v', filePrefix: 'terrier' },
  goupil: { tagPrefix: 'goupil-v', filePrefix: 'goupil' },
} as const;

export type DesktopAppId = keyof typeof DESKTOP_APPS;

export type DesktopSystem = 'windows' | 'macos' | 'linux';

export type DesktopDownload = {
  system: DesktopSystem;
  /** Fichier principal du système (le .deb de Linux est un second choix). */
  main: boolean;
  label: string;
  detail: string;
  file: string;
  url: string;
  size: number;
};

export type DesktopRelease = {
  version: string;
  /** Nom de la mise à jour (« Fennec »), pour « La tanière du code » seulement. */
  versionName: { nom: string; correctif: boolean } | null;
  pageUrl: string;
  publishedAt: string | null;
  downloads: DesktopDownload[];
};

type GitHubAsset = { name: string; size: number; browser_download_url: string };
type GitHubRelease = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  html_url: string;
  published_at: string | null;
  assets: GitHubAsset[];
};

/** Fichiers publiés pour chaque application, après son préfixe (`plume-windows-x64-setup.exe`). */
const FILES: { suffix: string; system: DesktopSystem; main: boolean; label: string; detail: string }[] = [
  { suffix: 'windows-x64-setup.exe', system: 'windows', main: true, label: 'Windows', detail: 'Windows 10 et 11' },
  { suffix: 'macos-universal.dmg', system: 'macos', main: true, label: 'macOS', detail: 'macOS 11 ou plus récent, puces Apple et Intel' },
  { suffix: 'linux-x86_64.AppImage', system: 'linux', main: true, label: 'Linux', detail: 'AppImage, toutes distributions' },
  { suffix: 'linux-amd64.deb', system: 'linux', main: false, label: 'Paquet .deb', detail: 'Debian, Ubuntu' },
];

const DOWNLOAD_PREFIX = `https://github.com/${DESKTOP_REPOSITORY}/releases/download/`;

/** Dernière release publiée de l'application, avec les fichiers attendus seulement. */
export function pickDesktopRelease(releases: unknown, app: DesktopAppId = 'taniere'): DesktopRelease | null {
  if (!Array.isArray(releases)) return null;
  const { tagPrefix, filePrefix } = DESKTOP_APPS[app];
  const release = (releases as GitHubRelease[]).find(
    (item) => item && !item.draft && !item.prerelease && typeof item.tag_name === 'string' && item.tag_name.startsWith(tagPrefix),
  );
  if (!release || !Array.isArray(release.assets)) return null;
  const downloads = FILES.flatMap(({ suffix, ...expected }): DesktopDownload[] => {
    const file = `${filePrefix}-${suffix}`;
    const asset = release.assets.find((item) => item?.name === file);
    // Seuls les fichiers de ce dépôt sont proposés au téléchargement.
    if (!asset || typeof asset.browser_download_url !== 'string' || !asset.browser_download_url.startsWith(DOWNLOAD_PREFIX)) return [];
    return [{ ...expected, file, url: asset.browser_download_url, size: Number(asset.size) || 0 }];
  });
  if (!downloads.some((item) => item.main)) return null;
  const version = release.tag_name.slice(tagPrefix.length);
  return {
    version,
    versionName: desktopVersionName(app, version),
    pageUrl: release.html_url,
    publishedAt: release.published_at,
    downloads,
  };
}

/**
 * Release d'une version connue sans passer par l'API de GitHub (limitée à 60 demandes par heure et par adresse) :
 * mêmes noms de fichiers, tailles inconnues.
 */
export function expectedDesktopRelease(app: DesktopAppId, version: string): DesktopRelease {
  const { tagPrefix, filePrefix } = DESKTOP_APPS[app];
  const tag = `${tagPrefix}${version}`;
  return {
    version,
    versionName: desktopVersionName(app, version),
    pageUrl: `https://github.com/${DESKTOP_REPOSITORY}/releases/tag/${tag}`,
    publishedAt: null,
    downloads: FILES.map(({ suffix, ...expected }) => ({
      ...expected,
      file: `${filePrefix}-${suffix}`,
      url: `${DOWNLOAD_PREFIX}${tag}/${filePrefix}-${suffix}`,
      size: 0,
    })),
  };
}

/**
 * Étiquette du cache des releases : /api/applications/actualiser la vide dès qu'un workflow publie une version,
 * pour que le site propose tout de suite la dernière. Sinon, la liste est relue toutes les cinq minutes au plus.
 */
export const RELEASES_CACHE_TAG = 'releases-bureau';
const RELEASES_REVALIDATE = 300;

/**
 * Dernière version publiée d'une application d'après le flux des releases de GitHub (page publique, sans la limite
 * de 60 demandes par heure de l'API). Secours quand l'API ne répond pas : la version proposée existe alors vraiment.
 */
export async function latestPublishedVersion(app: DesktopAppId): Promise<string | null> {
  const { tagPrefix } = DESKTOP_APPS[app];
  try {
    const response = await fetch(`https://github.com/${DESKTOP_REPOSITORY}/releases.atom`, {
      headers: { 'User-Agent': 'taniere-du-code-site' },
      next: { revalidate: RELEASES_REVALIDATE, tags: [RELEASES_CACHE_TAG] },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return versionFromFeed(await response.text(), tagPrefix);
  } catch {
    return null;
  }
}

/** Première version (la plus récente) d'un préfixe de tag dans le flux Atom des releases. */
export function versionFromFeed(feed: string, tagPrefix: string): string | null {
  const escaped = tagPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`/releases/tag/${escaped}(\\d+\\.\\d+\\.\\d+)`).exec(feed);
  return match ? match[1] : null;
}

export async function latestDesktopRelease(app: DesktopAppId = 'taniere'): Promise<DesktopRelease | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${DESKTOP_REPOSITORY}/releases?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'taniere-du-code-site' },
      next: { revalidate: RELEASES_REVALIDATE, tags: [RELEASES_CACHE_TAG] },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return pickDesktopRelease(await response.json(), app);
  } catch {
    return null;
  }
}

/** « 19 Mo » : taille arrondie pour le bouton. */
export function formatSize(bytes: number): string {
  if (!bytes) return '';
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes < 10 ? megabytes.toFixed(1).replace('.', ',') : Math.round(megabytes)} Mo`;
}
