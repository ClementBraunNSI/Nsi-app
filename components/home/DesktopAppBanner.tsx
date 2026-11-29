"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download } from "lucide-react";
import { formatSize, type DesktopDownload, type DesktopRelease, type DesktopSystem } from "@/lib/desktop-release";

/*
 * Bandeau de l'accueil : l'application de bureau et ses trois installateurs.
 * La liste vient du site (/api/application-bureau). Sans version publiée, le bandeau n'apparaît pas en ligne ;
 * en développement, il s'affiche en aperçu, boutons désactivés.
 */

const SYSTEMS: { system: DesktopSystem; label: string; hint: string }[] = [
  {
    system: "windows",
    label: "Windows",
    hint: "Windows 10 et 11. Si « Windows a protégé votre ordinateur » s'affiche au premier lancement : « Informations complémentaires », puis « Exécuter quand même ».",
  },
  {
    system: "macos",
    label: "macOS",
    hint: "macOS 11 ou plus récent, puces Apple et Intel. Glisser l'application dans Applications ; au premier lancement, Réglages Système, Confidentialité et sécurité, « Ouvrir quand même ».",
  },
  {
    system: "linux",
    label: "Linux",
    hint: "AppImage : la rendre exécutable (Propriétés, Autoriser l'exécution), puis l'ouvrir.",
  },
];

function detectSystem(): DesktopSystem | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const text = `${nav.userAgentData?.platform ?? ""} ${navigator.platform ?? ""} ${navigator.userAgent}`.toLowerCase();
  if (/android|iphone|ipad|cros/.test(text)) return null;
  if (text.includes("mac")) return "macos";
  if (text.includes("win")) return "windows";
  if (text.includes("linux") || text.includes("x11")) return "linux";
  return null;
}

export function DesktopAppBanner() {
  const [release, setRelease] = useState<DesktopRelease | null | undefined>(undefined);
  const [system, setSystem] = useState<DesktopSystem | null>(null);
  const [focus, setFocus] = useState<DesktopSystem | null>(null);
  const preview = process.env.NODE_ENV !== "production";

  useEffect(() => {
    setSystem(detectSystem());
    const controller = new AbortController();
    fetch("/api/application-bureau", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { release?: DesktopRelease | null } | null) => setRelease(data?.release ?? null))
      .catch(() => {
        if (!controller.signal.aborted) setRelease(null);
      });
    return () => controller.abort();
  }, []);

  if (release === undefined || (release === null && !preview)) return null;

  const find = (target: DesktopSystem, main = true): DesktopDownload | undefined =>
    release?.downloads.find((item) => item.system === target && item.main === main);
  // Conseil affiché : le système survolé, sinon celui de cet ordinateur.
  const shown = SYSTEMS.find((item) => item.system === (focus ?? system));
  const deb = find("linux", false);

  return (
    <section className="home-app mt-16" aria-label="Application de bureau">
      <div className="home-app-top">
        <span className="home-app-logo">
          <Image src="/images/fox_head.svg" alt="" width={72} height={60} />
          <span>Renard</span>
        </span>
        <div className="min-w-0">
          <h2 className="home-app-title">Une application dédiée pour réaliser les exercices</h2>
          <p className="home-app-sub">Python déjà inclus, même identifiant que sur le site, même progression.</p>
        </div>
      </div>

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
              aria-label={`Télécharger pour ${label}`}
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
        {release ? (
          <a href={release.pageUrl} target="_blank" rel="noreferrer">
            Version {release.version}, toutes les versions
          </a>
        ) : (
          <>Aperçu en développement : aucune version publiée, le bandeau n&apos;apparaît pas encore en ligne.</>
        )}
      </p>
    </section>
  );
}
