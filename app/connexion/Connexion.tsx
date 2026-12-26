"use client";

import { FormEvent, KeyboardEvent, ReactNode, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/Lien";
import { ArrowBigUpDash, ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { estEnseignant, ouvrirSession } from "@/lib/connexion";
import styles from "./connexion.module.css";

function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || /^\/[\\/\s]/.test(next)) return "/espace";
  return next;
}

/** Étape de la connexion, et champ en cours de saisie : à elles deux, elles disent aux renards quoi faire (connexion.module.css). */
type Etape = "saisie" | "attente" | "refus" | "ouverte";
type Champ = "identifiant" | "secret";

const jamais = () => () => undefined;

export function Connexion({ children }: { children: ReactNode }) {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [etape, setEtape] = useState<Etape>("saisie");
  const [champ, setChamp] = useState<Champ | null>(null);
  // `null` tant que la page n'est pas prête à répondre : le bouton attend, pour que le navigateur n'envoie rien lui-même.
  const search = useSyncExternalStore<string | null>(jamais, () => window.location.search, () => null);

  const pending = etape === "attente" || etape === "ouverte";
  const asked = safeNext(new URLSearchParams(search ?? "").get("next")) !== "/espace";

  const refuse = (message: string) => {
    setError(message);
    setEtape("refus");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setEtape("attente");
    setError(null);
    // Les champs sont lus au moment de l'envoi : un remplissage automatique ne prévient pas toujours la page.
    const email = emailRef.current?.value ?? "";
    const password = passwordRef.current?.value ?? "";
    const refus = await ouvrirSession(email, password);
    if (refus) {
      refuse(refus);
      return;
    }
    // La lumière monte pendant que le rôle est lu : la redirection n'attend pas la fin de l'animation.
    setEtape("ouverte");
    const elevated = await estEnseignant();
    const next = safeNext(new URLSearchParams(window.location.search).get("next"));
    if (elevated && (next === "/espace" || next.startsWith("/espace/"))) {
      router.push("/admin");
      return;
    }
    if (next !== "/espace") {
      router.push(next);
      return;
    }
    router.push(elevated ? "/admin" : "/espace");
  };

  /** Une correction efface le message d'erreur. */
  const handleInput = () => {
    if (etape !== "refus") return;
    setError(null);
    setEtape("saisie");
  };

  const watchCapsLock = (event: KeyboardEvent) => setCapsLock(event.getModifierState("CapsLock"));

  return (
    <div className={styles.page} data-etat={etape === "saisie" ? champ ?? "repos" : etape}>
      {children}

      <div className={styles.contenu}>
        <form onSubmit={handleSubmit} onInput={handleInput} className={styles.carte} aria-labelledby="connexion-titre">
          <h1 id="connexion-titre" className={styles.titre}>
            Bienvenue à la tanière
          </h1>
          <p className={styles.intro}>
            {asked
              ? "Cette page demande un compte. Elle s'ouvrira juste après la connexion."
              : "Identifiant et mot de passe donnés en classe."}
          </p>

          <div className={styles.champ}>
            <label htmlFor="email">Identifiant</label>
            <div className={styles.saisie}>
              <Mail size={18} aria-hidden />
              <input
                ref={emailRef}
                id="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="prenom.nom@exemple.fr"
                onFocus={() => setChamp("identifiant")}
                onBlur={() => setChamp(null)}
                aria-invalid={etape === "refus"}
                aria-describedby={error ? "connexion-erreur" : undefined}
                required
              />
            </div>
          </div>

          <div className={styles.champ}>
            <label htmlFor="password">Mot de passe</label>
            <div className={styles.saisie}>
              <Lock size={18} aria-hidden />
              <input
                ref={passwordRef}
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onFocus={() => setChamp("secret")}
                onBlur={() => {
                  setChamp(null);
                  setCapsLock(false);
                }}
                onKeyDown={watchCapsLock}
                onKeyUp={watchCapsLock}
                aria-invalid={etape === "refus"}
                aria-describedby={error ? "connexion-erreur" : undefined}
                required
              />
              <button
                type="button"
                className={styles.oeil}
                // Le champ garde le curseur, et le téléphone son clavier.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>
            {capsLock ? (
              <p className={styles.majuscules}>
                <ArrowBigUpDash size={16} aria-hidden /> Le clavier est verrouillé en majuscules.
              </p>
            ) : null}
          </div>

          {error ? (
            <p id="connexion-erreur" className={styles.erreur} role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={search === null} aria-disabled={pending} className={styles.envoi}>
            {pending ? <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden /> : null}
            {etape === "ouverte" ? "Connexion réussie" : pending ? "Connexion en cours" : "Se connecter"}
          </button>

          <p className={styles.aide}>Mot de passe oublié : il se réinitialise en classe.</p>

          <Link href="/" className={styles.retour}>
            <ArrowLeft size={16} aria-hidden /> Retour à l&apos;accueil
          </Link>
        </form>
      </div>
    </div>
  );
}
