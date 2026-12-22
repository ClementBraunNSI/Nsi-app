"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import { formatSize, type DesktopDownload, type DesktopRelease, type DesktopSystem } from "@/lib/desktop-release";

/*
 * Boutons de téléchargement d'une application de bureau (bandeau de l'accueil, page Applications) : un par système,
 * celui de cet ordinateur mis en avant, et sous les boutons le conseil pour le premier lancement.
 * Sans release, les boutons restent affichés, désactivés.
 */

const SYSTEMS: { system: DesktopSystem; label: string; hint: string }[] = [
  {
    system: "windows",
    label: "Windows",
    hint: "Windows 10 et 11. Si « Windows a protégé votre ordinateur » s'affiche au premier lancement : « Informations complémentaires », puis « Exécuter quand même ».",
  },
  {
    system: "macos",
    label: "macOS",
    hint: "macOS 11 ou plus récent, puces Apple et Intel. Glisser l'application dans Applications ; au premier lancement, Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».",
  },
  {
    system: "linux",
    label: "Linux",
    hint: "AppImage : la rendre exécutable (Propriétés, Autoriser l'exécution), puis l'ouvrir.",
  },
];

export function detectSystem(): DesktopSystem | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const text = `${nav.userAgentData?.platform ?? ""} ${navigator.platform ?? ""} ${navigator.userAgent}`.toLowerCase();
  if (/android|iphone|ipad|cros/.test(text)) return null;
  if (text.includes("mac")) return "macos";
  if (text.includes("win")) return "windows";
  if (text.includes("linux") || text.includes("x11")) return "linux";
  return null;
}

type Props = {
  release: DesktopRelease | null;
  /** Nom de l'application, pour les lecteurs d'écran. */
  name: string;
  /** Fin de la ligne de conseils (version, lien vers toutes les versions). */
  children?: ReactNode;
};

export function DesktopDownloads({ release, name, children }: Props) {
  const [system, setSystem] = useState<DesktopSystem | null>(null);
  const [focus, setFocus] = useState<DesktopSystem | null>(null);

  useEffect(() => {
    setSystem(detectSystem());
  }, []);

  const find = (target: DesktopSystem, main = true): DesktopDownload | undefined =>
    release?.downloads.find((item) => item.system === target && item.main === main);
  // Conseil affiché : le système survolé, sinon celui de cet ordinateur.
  const shown = SYSTEMS.find((item) => item.system === (focus ?? system));
  const deb = find("linux", false);

  return (
    <>
      <div className="home-app-buttons">
        {SYSTEMS.map(({ system: target, label }) => {
          const file = find(target);
          const mine = target === system;
          const content = (
            <span className="home-app-in">
              <Download size={16} aria-hidden /> {label}
              {file?.size ? <small>{formatSize(file.size)}</small> : null}
            </span>
          );
          return file ? (
            <a
              key={target}
              className={`home-app-btn${mine ? " is-mine" : ""}`}
              href={file.url}
              download
              onMouseEnter={() => setFocus(target)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(target)}
              onBlur={() => setFocus(null)}
              aria-label={`Télécharger ${name} pour ${label}`}
            >
              {content}
            </a>
          ) : (
            <span key={target} className="home-app-btn is-off" aria-disabled="true" title="Pas encore publié">
              {content}
            </span>
          );
        })}
      </div>

      <p className="home-app-foot">
        {shown ? (
          <>
            {shown.hint}
            {shown.system === "linux" && deb ? (
              <>
                {" "}Debian, Ubuntu : <a href={deb.url} download>paquet .deb</a>.
              </>
            ) : null}{" "}
          </>
        ) : null}
        {children}
      </p>
    </>
  );
}
