"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { ChevronDown, Download } from "lucide-react";
import { formatSize, type DesktopDownload, type DesktopRelease, type DesktopSystem } from "@/lib/desktop-release";

/*
 * Bandeau de l'accueil : un clic déplie les installateurs de l'application de bureau.
 * La liste vient du site (/api/application-bureau). Sans version publiée, le bandeau n'apparaît pas en ligne ;
 * en développement, il s'affiche en aperçu, boutons désactivés.
 */

const SYSTEMS: { system: DesktopSystem; label: string; detail: string; hint: string }[] = [
  {
    system: "windows",
    label: "Windows",
    detail: "Windows 10 et 11",
    hint: "Si Windows affiche « Windows a protégé votre ordinateur » au premier lancement : cliquer sur « Informations complémentaires », puis « Exécuter quand même ».",
  },
  {
    system: "macos",
    label: "macOS",
    detail: "Puces Apple et Intel",
    hint: "Glisser l'application dans Applications. Au premier lancement, ouvrir Réglages Système, Confidentialité et sécurité, puis « Ouvrir quand même ».",
  },
  {
    system: "linux",
    label: "Linux",
    detail: "AppImage, toutes distributions",
    hint: "Rendre le fichier exécutable (Propriétés, Autoriser l'exécution), puis l'ouvrir.",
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
  const [open, setOpen] = useState(false);
  const [system, setSystem] = useState<DesktopSystem | null>(null);
  const panelId = useId();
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
  const ordered = [...SYSTEMS].sort((a, b) => Number(b.system === system) - Number(a.system === system));
  const deb = find("linux", false);

  return (
    <section className="mt-16" aria-label="Application de bureau">
      <button type="button" className="home-app" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)}>
        <span className="home-app-pic">
          <Image src="/images/chapitres/2/chap_introduction-a-python.png" alt="" width={112} height={112} />
        </span>
        <span className="home-app-txt">
          <span className="home-eyebrow">Application de bureau · Windows, macOS, Linux</span>
          <b>La tanière du code, sur l&apos;ordinateur</b>
          <span className="home-ex-p">
            Les exercices des fiches dans une application, avec Python déjà inclus. Même identifiant que sur le site, même progression.
          </span>
        </span>
        <span className="home-app-toggle">
          <Download size={16} aria-hidden /> {open ? "Masquer" : "Télécharger"}
          <ChevronDown size={16} aria-hidden className={open ? "rotate-180 transition-transform" : "transition-transform"} />
        </span>
      </button>

      {open ? (
        <div id={panelId} className="home-app-panel">
          <div className="home-app-grid">
            {ordered.map(({ system: target, label, detail, hint }) => {
              const file = find(target);
              const mine = target === system;
              return (
                <div key={target} className={`home-app-card${mine ? " is-mine" : ""}`}>
                  <div className="home-app-head">
                    <b>{label}</b>
                    {mine ? <span className="home-app-tag">Cet ordinateur</span> : null}
                  </div>
                  <span className="home-app-detail">{detail}</span>
                  {file ? (
                    <a className="home-app-btn" href={file.url} download>
                      <Download size={16} aria-hidden /> Télécharger
                      {file.size ? <small>{formatSize(file.size)}</small> : null}
                    </a>
                  ) : (
                    <span className="home-app-btn is-off" aria-disabled="true">
                      <Download size={16} aria-hidden /> Pas encore publié
                    </span>
                  )}
                  <span className="home-app-hint">
                    {hint}
                    {target === "linux" && deb ? (
                      <>
                        {" "}
                        Sur Debian ou Ubuntu : <a href={deb.url} download>paquet .deb</a>.
                      </>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="home-app-foot">
            {release ? (
              <>
                Version {release.version}. Les évaluations et les défis surveillés restent sur le site.{" "}
                <a href={release.pageUrl} target="_blank" rel="noreferrer">
                  Toutes les versions et leurs empreintes SHA-256
                </a>
              </>
            ) : (
              <>Aperçu en développement : aucune version publiée. En ligne, le bandeau n&apos;apparaît qu&apos;une fois la première version publiée.</>
            )}
          </p>
        </div>
      ) : null}
    </section>
  );
}
