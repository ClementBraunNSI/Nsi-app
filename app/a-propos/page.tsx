import type { Metadata } from 'next';
import Link from '@/components/Lien';
import { ArrowRight, Contrast, EyeOff, KeyRound, Mail } from 'lucide-react';
import { Itineraire } from './Itineraire';
import { Cimes, Lisiere, SousBois } from './Paysage';
import styles from './about.module.css';

export const metadata: Metadata = {
  title: 'Clément Braun, enseignant NSI',
  description:
    'Clément Braun, enseignant certifié de NSI, propose des cours et des exercices de Python et de SQL pour la SNT, la Première et la Terminale.',
  alternates: {
    canonical: '/a-propos',
  },
};

const ABOUT_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: 'https://www.clementbraun.info/a-propos',
  mainEntity: {
    '@type': 'Person',
    name: 'Clément Braun',
    jobTitle: 'Enseignant de NSI',
    url: 'https://www.clementbraun.info',
  },
};

const MAIL = 'clementbraun@ac-lille.fr';

const COLLEGUES = [
  { name: 'Nicolas DELPLACE', role: "Lycée de l'Escaut", desc: "Enseignant d'informatique à Valenciennes." },
  { name: 'Stéphane RAMSTEIN', role: 'Lycée Raymond Queneau', desc: <>Enseignant d'informatique à <span className={styles.insecable}>Villeneuve-d'Ascq.</span></> },
  { name: 'Benoit PAPEGAY', role: 'Université de Lille', desc: 'Enseignant-chercheur et contributeur pédagogique.' },
  { name: 'Mathieu MARCHAND', role: 'Lycée Benjamin Franklin', desc: "Enseignant d'informatique à Auray." },
];

export default function AboutPage() {
  return (
    <div className={`${styles.page} font-sans`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_JSON_LD) }} />
      <button
        type="button"
        data-fox-easter-id="apropos"
        aria-label="Secret renard a propos"
        className="fox-secret-spot absolute top-28 right-8 z-20"
      />

      {/* Qui parle, à la lisière de la forêt. Pas de balise <header> : globals.css la colore en thème sombre. */}
      <section className={styles.hero} aria-labelledby="qui">
        <Lisiere />
        <div className={styles.wrap}>
          <div className={styles.heroTexte}>
            <h1 id="qui" className={styles.titre}>
              Clément Braun
            </h1>
            <p className={styles.fonction}>Enseignant de NSI, certifié et TZR</p>
            <p className={styles.intro}>
              Bonjour à tous. Je suis <strong>enseignant certifié de sciences informatiques</strong> dans l'académie de Lille,
              passionné d'informatique, de programmation et des nouvelles technologies.
            </p>
            <p className={styles.intro}>La tanière du code est le site de mes cours, et sa mascotte est un renard.</p>
            <div className={styles.actions}>
              <a href="#contact" className={styles.bouton}>
                <Mail size={18} aria-hidden /> Me contacter
              </a>
              <Link href="/" className={styles.boutonClair}>
                Voir les cours <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Le renard : le cœur de la page */}
      <section className={styles.bois} aria-labelledby="renard">
        <div className={styles.wrap}>
          <div className={styles.boisHaut}>
            <div>
              <h2 id="renard" className={styles.h2}>
                Pourquoi un renard ?
              </h2>
              <p className={styles.boisIntro}>
                Certains se demanderont pourquoi j'ai choisi le renard comme mascotte. C'est un animal intelligent, malin et très
                curieux, et il <strong>fédère</strong> facilement.
              </p>
            </div>
            <SousBois className={styles.sousBois} />
          </div>
          <div className={styles.raisons}>
            <div>
              <h3>Il s'adapte</h3>
              <p>
                Son intelligence et sa capacité d'adaptation sont deux qualités utiles en informatique. Le renard roux vit en France
                métropolitaine du littoral à la montagne, jusqu'à 2 500 mètres d'altitude environ (
                <a href="https://ofb.gouv.fr/doc/le-renard" target="_blank" rel="noopener noreferrer">
                  Office français de la biodiversité
                </a>
                ).
              </p>
            </div>
            <div>
              <h3>Il est attaché à son groupe</h3>
              <p>
                C'est le cas lorsque les ressources sont abondantes. Le choix a donc été une évidence : comme les ressources sont
                nombreuses, chacun peut progresser et réussir, en misant sur l'entraide et la solidarité.
              </p>
            </div>
            <div>
              <h3>Il rappelle notre lien avec la nature</h3>
              <p>
                À travers ce thème, je souhaite rappeler l'importance de la <strong>préservation de la biodiversité</strong>, car les
                sciences numériques aident aussi à comprendre le monde qui nous entoure et à le protéger.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Le parcours, une piste à travers les paysages */}
      <section className={styles.partie} aria-labelledby="itineraire">
        <div className={styles.wrap}>
          <h2 id="itineraire" className={styles.h2}>
            L'itinéraire du renard
          </h2>
          <p className={styles.chapeau}>
            Mon parcours d'enseignant de NSI, entre terrils, métropole et océan. Je suis TZR, titulaire sur zone de remplacement : le
            lycée change presque à chaque rentrée.
          </p>
          <Itineraire />
        </div>
      </section>

      {/* À quoi sert le site, et ce qu'il fait des données */}
      <section className={styles.partie} aria-labelledby="site">
        <div className={`${styles.wrap} ${styles.duo}`}>
          <div>
            <h2 id="site" className={styles.h2}>
              Un site fait d'abord pour mes classes
            </h2>
            <p className={styles.chapeau}>
              Il contient toutes les ressources nécessaires à la réussite des élèves en <strong>seconde, première et terminale</strong>,
              et plus encore.
            </p>
            <p className={styles.chapeau}>
              La SNT s'adresse à tous les élèves de seconde. La NSI est la spécialité de Première et de Terminale.
            </p>
          </div>
          <ul className={styles.liste}>
            <li>
              <EyeOff size={22} aria-hidden />
              <div>
                <h3>Aucun pistage</h3>
                <p>
                  Pas de mesure d'audience, pas de publicité, pas de bouton de réseau social. Les polices, l'éditeur de code et Python
                  sont servis par le site lui-même. Sans connexion à un compte, aucun cookie n'est déposé.{' '}
                  <Link href="/mentions-legales#cookies">Le détail dans les mentions légales</Link>
                </p>
              </div>
            </li>
            <li>
              <KeyRound size={22} aria-hidden />
              <div>
                <h3>Des comptes créés par l'enseignant</h3>
                <p>
                  Il n'y a pas d'inscription libre. Un compte tient en un prénom, une adresse e-mail et un mot de passe. Les données
                  personnelles des classes sont supprimées à la fin de l'année scolaire.
                </p>
              </div>
            </li>
            <li>
              <Contrast size={22} aria-hidden />
              <div>
                <h3>Un affichage réglable</h3>
                <p>Mode sombre, contraste élevé, police adaptée à la dyslexie : les réglages sont dans l'en-tête de chaque page.</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* Les collègues */}
      <section className={styles.partie} aria-labelledby="collegues">
        <div className={`${styles.wrap} ${styles.duo}`}>
          <div>
            <h2 id="collegues" className={styles.h2}>
              Une démarche collaborative
            </h2>
            <p className={styles.chapeau}>
              Je conçois la plateforme et j'en suis l'auteur principal. Ce projet mutualise aussi les travaux de collègues passionnés
              rencontrés au fil de mon parcours.
            </p>
            <p className={styles.citation}>«Tu deviens responsable, pour toujours, de ce que tu as apprivoisé.» 
              <br/><strong>Le renard</strong>, <i> Le Petit Prince</i>
            </p>
          </div>
          <div>
            <ul className={styles.collegues}>
              {COLLEGUES.map((person) => (
                <li key={person.name}>
                  <h3>{person.name}</h3>
                  <p className={styles.lycee}>{person.role}</p>
                  <p>{person.desc}</p>
                </li>
              ))}
            </ul>
            <p className={styles.autres}>
              D'autres enseignants de SNT et de NSI publient leurs propres cours.{' '}
              <Link href="/autres-cours-nsi">
                Voir les autres cours NSI <ArrowRight size={15} aria-hidden />
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Écrire */}
      <section id="contact" className={styles.contact} aria-labelledby="ecrire">
        <Cimes className={styles.cimes} />
        <div className={styles.contactFond}>
          <div className={`${styles.wrap} ${styles.contactLigne}`}>
            <div>
              <h2 id="ecrire" className={styles.h2}>
                Pour m'écrire
              </h2>
              <p>Un élève de mes classes, un parent ou un collègue peut m'écrire à mon adresse professionnelle.</p>
            </div>
            <div className={styles.contactMail}>
              <p className={styles.mail}>{MAIL}</p>
              <a href={`mailto:${MAIL}`} className={styles.boutonBois}>
                <Mail size={18} aria-hidden /> Me contacter par mail
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
