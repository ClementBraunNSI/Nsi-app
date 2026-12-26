'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { useArrivee, useOuverture, usePaysage } from '@/components/home/ouverture';
import { SceneAccueil } from '@/components/home/renard/SceneAccueil';
import { decorDe } from '@/lib/seasons';
import accueil from '@/app/accueil.module.css';
import { insecable } from './insecable';
import styles from './applications.module.css';

/** L'entrée de la tanière suit le paysage : sous la neige, en automne, ou verte. */
const ENTREES = { noel: 'neige', hiver: 'neige', automne: 'automne', lisiere: 'lisiere' } as const;

/**
 * La page « Applications » : le paysage de l'accueil, avec le renard devant sa tanière, puis la tanière vue en coupe
 * (ApplicationsDock). Le paysage, le renard et l'ouverture d'un seul coup sont ceux de l'accueil.
 */
export function PageTaniere({ children }: { children: ReactNode }) {
  useArrivee('applications');
  const { saison, nuit, calme } = usePaysage();
  const [sceneReady, setSceneReady] = useState(false);
  const onPret = useCallback(() => setSceneReady(true), []);
  const { page, arrivee } = useOuverture(sceneReady);

  return (
    <div ref={page} className={`${accueil.page} ${styles.page}`} data-decor={saison ? decorDe(saison) : undefined} data-arrivee={arrivee || undefined}>
      <section className={accueil.hero}>
        <SceneAccueil saison={saison} nuit={nuit} calme={calme} onPret={onPret} arrivee={arrivee}>
          {saison ? (
            // eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille
            <img className={styles.entree} src={`/images/applications/taniere/entree-${ENTREES[decorDe(saison)]}-${nuit ? 'nuit' : 'jour'}.webp`} width={1240} height={462} alt="" />
          ) : null}
        </SceneAccueil>
        <div className={accueil.bande}>
          <div className={accueil.mots}>
            <h1>
              Les applications
              <br />
              de la <em>tanière.</em>
            </h1>
            <p className={accueil.accroche}>{insecable('Des logiciels gratuits à installer sur Windows, macOS ou Linux, faits pour la classe et construits avec le site.')}</p>
          </div>
        </div>
      </section>
      <div className={styles.dessous}>
        <svg className={styles.herbe} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H1440V26L1391 40 1340 28 1262 46 1201 31 1108 38 1050 24 961 44 902 35 811 48 742 30 668 41 590 27 501 45 432 33 351 42 268 25 190 44 118 31 52 43 0 30Z" />
          <path d="M0 0H1440V14L1391 26 1340 15 1262 31 1201 17 1108 23 1050 11 961 29 902 21 811 33 742 16 668 26 590 13 501 30 432 19 351 27 268 12 190 29 118 17 52 28 0 16Z" />
        </svg>
        {children}
      </div>
    </div>
  );
}
