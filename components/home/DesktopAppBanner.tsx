"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { DesktopDownloads } from "@/components/apps/DesktopDownloads";
import type { DesktopRelease } from "@/lib/desktop-release";

/*
 * Bandeau de l'accueil : l'application de bureau et ses trois installateurs.
 * La liste vient du site (/api/application-bureau). Sans version publiée, le bandeau n'apparaît pas en ligne ;
 * en développement, il s'affiche en aperçu, boutons désactivés.
 */

export function DesktopAppBanner() {
  const [release, setRelease] = useState<DesktopRelease | null | undefined>(undefined);
  const preview = process.env.NODE_ENV !== "production";

  useEffect(() => {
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

      <DesktopDownloads release={release} name="La tanière du code">
        {release ? (
          <a href={release.pageUrl} target="_blank" rel="noreferrer">
            Version {release.version}
            {release.versionName ? (release.versionName.correctif ? `, correctif de « ${release.versionName.nom} »` : ` « ${release.versionName.nom} »`) : ''}, toutes les versions
          </a>
        ) : (
          <>Aperçu en développement : aucune version publiée, le bandeau n&apos;apparaît pas encore en ligne.</>
        )}
      </DesktopDownloads>
    </section>
  );
}
