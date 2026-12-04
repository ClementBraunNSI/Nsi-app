// Messagerie : le serveur (domaine, comptes, journal) et le client (relever, écrire, répondre, comptes).

import { useState } from 'react';
import { Champ, EtatService, Journal } from '../composants';
import { Dialogue } from '../fenetres/Fenetre';
import { IconeSupprimer } from '../icons';
import { analyser, composer, envoyerCourriel, releverCourriels, type CompteClient, type Courriel } from '../sim/applis/clients';
import { ServeurMail, service } from '../sim/applis/serveurs';
import type { PropsLogiciel } from './types';

// --- Serveur ----------------------------------------------------------------------------------------------------

export function LogicielServeurMail({ hote, persister }: PropsLogiciel) {
  const serveur = service(hote, 'serveurMail', (h) => new ServeurMail(h));
  const config = serveur.config;
  if (!config.domaine) config.domaine = 'filius.de';
  const [onglet, setOnglet] = useState<'nouveau' | 'comptes' | 'journal'>('comptes');
  const [compte, setCompte] = useState({ utilisateur: '', nomComplet: '', motDePasse: '' });
  return (
    <div className="logiciel">
      <div className="formulaire" style={{ gridTemplateColumns: '1fr auto' }}>
        <Champ label="Domaine de messagerie" valeur={config.domaine} desactive={serveur.enMarche} onChange={(v) => {
          config.domaine = v.trim();
          persister();
        }} />
        <div className="ligne-boutons" style={{ alignSelf: 'end' }}>
          <button className={serveur.enMarche ? '' : 'primaire'} onClick={() => {
            if (serveur.enMarche) {
              serveur.arreter();
              config.demarre = false;
            } else serveur.demarrer();
            persister();
          }}>
            {serveur.enMarche ? 'Arrêter' : 'Démarrer'}
          </button>
          <EtatService marche={serveur.enMarche} />
        </div>
      </div>
      <div className="onglets-reglages" style={{ marginBottom: 0 }}>
        <button className={onglet === 'nouveau' ? 'actif' : ''} onClick={() => setOnglet('nouveau')}>
          Nouveau compte
        </button>
        <button className={onglet === 'comptes' ? 'actif' : ''} onClick={() => setOnglet('comptes')}>
          Liste des comptes
        </button>
        <button className={onglet === 'journal' ? 'actif' : ''} onClick={() => setOnglet('journal')}>
          Journal
        </button>
      </div>
      {onglet === 'nouveau' && (
        <form
          className="formulaire"
          onSubmit={(e) => {
            e.preventDefault();
            if (!compte.utilisateur.trim()) return;
            if (config.comptes.some((c) => c.utilisateur.toLowerCase() === compte.utilisateur.trim().toLowerCase())) return;
            config.comptes.push({ utilisateur: compte.utilisateur.trim(), nomComplet: compte.nomComplet.trim(), motDePasse: compte.motDePasse, boite: [] });
            setCompte({ utilisateur: '', nomComplet: '', motDePasse: '' });
            setOnglet('comptes');
            persister();
          }}
        >
          <Champ label="Identifiant" valeur={compte.utilisateur} onChange={(v) => setCompte({ ...compte, utilisateur: v })} aide={compte.utilisateur ? `Adresse : ${compte.utilisateur.trim()}@${config.domaine}` : undefined} />
          <Champ label="Prénom et nom" valeur={compte.nomComplet} onChange={(v) => setCompte({ ...compte, nomComplet: v })} />
          <Champ label="Mot de passe" type="password" valeur={compte.motDePasse} onChange={(v) => setCompte({ ...compte, motDePasse: v })} />
          <div style={{ alignSelf: 'end' }}>
            <button type="submit" className="primaire" disabled={!compte.utilisateur.trim()}>
              Créer le compte
            </button>
          </div>
        </form>
      )}
      {onglet === 'comptes' && (
        <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
          <table className="donnees">
            <thead>
              <tr>
                <th>Adresse électronique</th>
                <th>Nom</th>
                <th>Nombre de messages</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {config.comptes.map((c, i) => (
                <tr key={c.utilisateur}>
                  <td className="mono">
                    {c.utilisateur}@{config.domaine}
                  </td>
                  <td>{c.nomComplet}</td>
                  <td>{c.boite.length}</td>
                  <td>
                    <button className="discret icone" aria-label="Supprimer le compte" onClick={() => {
                      config.comptes.splice(i, 1);
                      persister();
                    }}>
                      <IconeSupprimer />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!config.comptes.length && <p className="aide-champ" style={{ padding: 10 }}>Aucun compte : créez-en un dans « Nouveau compte ».</p>}
        </div>
      )}
      {onglet === 'journal' && <Journal lignes={serveur.journal} />}
    </div>
  );
}

// --- Client -----------------------------------------------------------------------------------------------------

type ConfigClient = { comptes: CompteClient[]; recus: string[]; envoyes: string[] };

const COMPTE_VIDE: CompteClient = { nom: '', adresse: '', serveurPop3: '', portPop3: 110, serveurSmtp: '', portSmtp: 25, utilisateur: '', motDePasse: '' };

export function LogicielClientMail({ hote, noeud, persister, notice }: PropsLogiciel) {
  const config = (noeud.logiciels.clientMail ??= {}) as Partial<ConfigClient>;
  config.comptes ??= [];
  config.recus ??= [];
  config.envoyes ??= [];
  const c = config as ConfigClient;
  const [dossier, setDossier] = useState<'recus' | 'envoyes'>('recus');
  const [choisi, setChoisi] = useState<number | null>(null);
  const [redaction, setRedaction] = useState<(Courriel & { cachee: string }) | null>(null);
  const [reglage, setReglage] = useState<CompteClient | null>(null);
  const [occupe, setOccupe] = useState('');
  const compte = c.comptes[0];
  const liste = c[dossier];
  const message = choisi !== null && liste[choisi] ? analyser(liste[choisi]) : null;

  const relever = async () => {
    if (!compte) return setReglage({ ...COMPTE_VIDE });
    setOccupe('Relève des messages…');
    try {
      const nouveaux = await releverCourriels(hote, compte);
      c.recus.push(...nouveaux);
      persister();
      notice(nouveaux.length ? `${nouveaux.length} nouveau(x) message(s).` : 'Aucun nouveau message.');
    } catch (erreur) {
      notice(`Relève impossible : ${(erreur as Error).message}`, true);
    } finally {
      setOccupe('');
    }
  };

  const ecrire = (base?: Courriel) =>
    setRedaction({
      de: compte?.adresse ?? '',
      pour: base ? base.de : '',
      copie: '',
      cachee: '',
      objet: base ? (base.objet.startsWith('Re:') ? base.objet : `Re: ${base.objet}`) : '',
      date: '',
      corps: base ? `\n\n----- ${base.de} a écrit -----\n${base.corps.split('\n').map((l) => `> ${l}`).join('\n')}` : '',
    });

  const envoyer = async () => {
    if (!redaction || !compte) return;
    const courriel: Courriel = { ...redaction, de: compte.nom ? `${compte.nom} <${compte.adresse}>` : compte.adresse, date: new Date().toLocaleString('fr-FR') };
    setOccupe('Envoi du message…');
    try {
      await envoyerCourriel(hote, compte, courriel, redaction.cachee);
      c.envoyes.push(composer(courriel));
      setRedaction(null);
      persister();
      notice('Message envoyé.');
    } catch (erreur) {
      notice(`Envoi impossible : ${(erreur as Error).message}`, true);
    } finally {
      setOccupe('');
    }
  };

  return (
    <div className="logiciel">
      <div className="ligne-boutons">
        <button className="primaire" onClick={() => void relever()} disabled={Boolean(occupe)}>
          Relever
        </button>
        <button onClick={() => (compte ? ecrire() : setReglage({ ...COMPTE_VIDE }))}>Écrire</button>
        <button onClick={() => message && ecrire(message)} disabled={!message || dossier !== 'recus'}>
          Répondre
        </button>
        <button onClick={() => {
          if (choisi === null) return;
          c[dossier].splice(choisi, 1);
          setChoisi(null);
          persister();
        }} disabled={choisi === null}>
          <IconeSupprimer /> Supprimer
        </button>
        <button onClick={() => setReglage({ ...COMPTE_VIDE, ...compte })}>Gérer le compte</button>
        <span className="discret" style={{ fontSize: 12 }}>
          {occupe || (compte ? compte.adresse : 'Aucun compte')}
        </span>
      </div>
      <div className="deux-colonnes" style={{ gridTemplateColumns: '260px 1fr' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0 }}>
          <div className="onglets-reglages" style={{ marginBottom: 0 }}>
            <button className={dossier === 'recus' ? 'actif' : ''} onClick={() => { setDossier('recus'); setChoisi(null); }}>
              Reçus ({c.recus.length})
            </button>
            <button className={dossier === 'envoyes' ? 'actif' : ''} onClick={() => { setDossier('envoyes'); setChoisi(null); }}>
              Envoyés ({c.envoyes.length})
            </button>
          </div>
          <ul className="liste" style={{ flex: 1 }}>
            {liste.map((brut, i) => {
              const m = analyser(brut);
              return (
                <li key={i}>
                  <button className={choisi === i ? 'actif' : ''} onClick={() => setChoisi(i)} title={m.objet}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      <strong>{m.objet}</strong>
                      <br />
                      <small style={{ marginLeft: 0 }}>{dossier === 'recus' ? m.de : m.pour}</small>
                    </span>
                  </button>
                </li>
              );
            }).reverse()}
            {!liste.length && <li className="vide-liste">Aucun message.</li>}
          </ul>
        </div>
        <div style={{ overflow: 'auto', minHeight: 0 }}>
          {message ? (
            <>
              <dl className="courriel-tete">
                <dt>De</dt>
                <dd>{message.de}</dd>
                <dt>Pour</dt>
                <dd>{message.pour}</dd>
                {message.copie && (
                  <>
                    <dt>Copie à</dt>
                    <dd>{message.copie}</dd>
                  </>
                )}
                <dt>Sujet</dt>
                <dd>{message.objet}</dd>
                <dt>Date</dt>
                <dd>{message.date}</dd>
              </dl>
              <div className="courriel-corps">{message.corps}</div>
            </>
          ) : (
            <p className="aide-champ">Choisissez un message.</p>
          )}
        </div>
      </div>
      {redaction && (
        <Dialogue
          titre="Nouveau message"
          onFermer={() => setRedaction(null)}
          pied={
            <>
              <button onClick={() => setRedaction(null)}>Annuler</button>
              <button className="primaire" onClick={() => void envoyer()} disabled={Boolean(occupe) || !redaction.pour.trim()}>
                Envoyer
              </button>
            </>
          }
        >
          <div className="formulaire" style={{ gridTemplateColumns: '1fr' }}>
            <Champ label="Pour" valeur={redaction.pour} onChange={(v) => setRedaction({ ...redaction, pour: v })} placeholder="nom@domaine.fr" />
            <Champ label="Copie à" valeur={redaction.copie} onChange={(v) => setRedaction({ ...redaction, copie: v })} />
            <Champ label="Copie cachée à" valeur={redaction.cachee} onChange={(v) => setRedaction({ ...redaction, cachee: v })} />
            <Champ label="Sujet" valeur={redaction.objet} onChange={(v) => setRedaction({ ...redaction, objet: v })} />
            <label className="champ">
              Message
              <textarea rows={10} value={redaction.corps} onChange={(e) => setRedaction({ ...redaction, corps: e.target.value })} />
            </label>
          </div>
        </Dialogue>
      )}
      {reglage && (
        <Dialogue
          titre="Compte de messagerie"
          onFermer={() => setReglage(null)}
          pied={
            <>
              <button onClick={() => setReglage(null)}>Annuler</button>
              <button
                className="primaire"
                onClick={() => {
                  c.comptes = [{ ...reglage, utilisateur: reglage.utilisateur || reglage.adresse.split('@')[0] }];
                  setReglage(null);
                  persister();
                }}
                disabled={!reglage.adresse.includes('@') || !reglage.serveurSmtp.trim()}
              >
                Enregistrer
              </button>
            </>
          }
        >
          <div className="formulaire">
            <Champ label="Nom" valeur={reglage.nom} onChange={(v) => setReglage({ ...reglage, nom: v })} />
            <Champ label="Adresse électronique" valeur={reglage.adresse} onChange={(v) => setReglage({ ...reglage, adresse: v.trim() })} placeholder="nom@filius.de" />
            <Champ label="Serveur POP3" valeur={reglage.serveurPop3} onChange={(v) => setReglage({ ...reglage, serveurPop3: v.trim() })} placeholder="nom ou adresse IP" />
            <Champ label="Port POP3" valeur={String(reglage.portPop3)} verification="port" onChange={(v) => setReglage({ ...reglage, portPop3: Number(v) || 110 })} />
            <Champ label="Serveur SMTP" valeur={reglage.serveurSmtp} onChange={(v) => setReglage({ ...reglage, serveurSmtp: v.trim() })} placeholder="nom ou adresse IP" />
            <Champ label="Port SMTP" valeur={String(reglage.portSmtp)} verification="port" onChange={(v) => setReglage({ ...reglage, portSmtp: Number(v) || 25 })} />
            <Champ label="Identifiant" valeur={reglage.utilisateur} onChange={(v) => setReglage({ ...reglage, utilisateur: v.trim() })} />
            <Champ label="Mot de passe" type="password" valeur={reglage.motDePasse} onChange={(v) => setReglage({ ...reglage, motDePasse: v })} />
          </div>
        </Dialogue>
      )}
    </div>
  );
}
