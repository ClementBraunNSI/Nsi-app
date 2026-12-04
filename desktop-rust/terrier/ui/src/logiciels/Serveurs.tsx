// Fenêtres des serveurs : web (avec hôtes virtuels), DNS (A, MX, NS, récursion), générique (echo), et le client
// générique qui va avec.

import { useRef, useState } from 'react';
import { Case, Champ, EtatService, Journal } from '../composants';
import { IconePlus, IconeSupprimer } from '../icons';
import { ServeurDns, ServeurEcho, ServeurWeb, installerServeurWeb, service, type ConfigDns, type EnregistrementDns } from '../sim/applis/serveurs';
import { horodatage } from '../sim/hote';
import type { ConnexionTCP } from '../sim/tcp';
import type { PropsLogiciel } from './types';

function Marche({ marche, demarrer, arreter, desactive }: { marche: boolean; demarrer: () => void; arreter: () => void; desactive?: boolean }) {
  return (
    <div className="ligne-boutons">
      <button className={marche ? '' : 'primaire'} onClick={marche ? arreter : demarrer} disabled={desactive}>
        {marche ? 'Arrêter' : 'Démarrer'}
      </button>
      <EtatService marche={marche} />
    </div>
  );
}

// --- Serveur web ------------------------------------------------------------------------------------------------

export function LogicielServeurWeb({ hote, noeud, persister }: PropsLogiciel) {
  const serveur = service(hote, 'serveurWeb', (h) => new ServeurWeb(h));
  const config = serveur.config;
  const [vhosts, setVhosts] = useState(config.hotesVirtuels.length > 0);
  const lignes = [...config.hotesVirtuels, ...Array.from({ length: Math.max(0, 5 - config.hotesVirtuels.length) }, () => ({ nom: '', dossier: '' }))];
  const majVhost = (i: number, champ: 'nom' | 'dossier', valeur: string) => {
    const liste = lignes.map((l) => ({ ...l }));
    liste[i][champ] = valeur;
    config.hotesVirtuels = liste.filter((l) => l.nom.trim() || l.dossier.trim());
    persister();
  };
  return (
    <div className="logiciel">
      <Marche
        marche={serveur.enMarche}
        demarrer={() => {
          installerServeurWeb(hote);
          serveur.demarrer();
          persister();
        }}
        arreter={() => {
          serveur.arreter();
          config.demarre = false;
          persister();
        }}
      />
      <p className="aide-champ" style={{ margin: 0 }}>
        Les pages sont les fichiers du dossier <code>/webserver</code> de {noeud.nom} (index.html pour l'adresse seule). Modifiez-les avec l'éditeur de textes.
      </p>
      <Case label="Activer les hôtes virtuels" coche={vhosts} onChange={(v) => {
        setVhosts(v);
        if (!v) {
          config.hotesVirtuels = [];
          persister();
        }
      }} />
      {vhosts && (
        <table className="donnees">
          <thead>
            <tr>
              <th>Nom d'hôte</th>
              <th>Dossier (dans /webserver)</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                <td>
                  <input value={l.nom} placeholder="www.exemple.fr" onChange={(e) => majVhost(i, 'nom', e.target.value)} />
                </td>
                <td>
                  <input value={l.dossier.replace(/^\/webserver\/?/, '')} placeholder="exemple" onChange={(e) => majVhost(i, 'dossier', `/webserver/${e.target.value.replace(/^\/+/, '')}`)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Journal lignes={serveur.journal} vide="Le journal des demandes s'affichera ici." />
    </div>
  );
}

// --- Serveur DNS ------------------------------------------------------------------------------------------------

const TYPES_DNS: Array<{ type: EnregistrementDns['type']; titre: string; nom: string; valeur: string; exemple: [string, string] }> = [
  { type: 'A', titre: 'Adresse (A)', nom: 'Nom de domaine', valeur: 'Adresse IP', exemple: ['www.exemple.fr', '192.168.0.10'] },
  { type: 'MX', titre: 'Échange de messages (MX)', nom: 'Domaine de messagerie', valeur: 'Serveur de messagerie', exemple: ['exemple.fr', 'mail.exemple.fr'] },
  { type: 'NS', titre: 'Serveur de noms (NS)', nom: 'Domaine', valeur: 'Serveur de noms', exemple: ['fr', 'ns.fr'] },
];

export function LogicielServeurDns({ hote, persister }: PropsLogiciel) {
  const serveur = service(hote, 'serveurDns', (h) => new ServeurDns(h));
  const config: ConfigDns = serveur.config;
  const [onglet, setOnglet] = useState<EnregistrementDns['type'] | 'journal'>('A');
  const [saisie, setSaisie] = useState({ nom: '', valeur: '' });
  const type = TYPES_DNS.find((t) => t.type === onglet);
  return (
    <div className="logiciel">
      <Marche
        marche={serveur.enMarche}
        demarrer={() => {
          serveur.demarrer();
          persister();
        }}
        arreter={() => {
          serveur.arreter();
          config.demarre = false;
          persister();
        }}
      />
      <Case label="Activer la résolution récursive de domaine" coche={config.recursif} onChange={(v) => {
        config.recursif = v;
        persister();
      }} />
      <div className="onglets-reglages" style={{ marginBottom: 0 }}>
        {TYPES_DNS.map((t) => (
          <button key={t.type} className={onglet === t.type ? 'actif' : ''} onClick={() => setOnglet(t.type)}>
            {t.titre}
          </button>
        ))}
        <button className={onglet === 'journal' ? 'actif' : ''} onClick={() => setOnglet('journal')}>
          Journal
        </button>
      </div>
      {type ? (
        <>
          <form
            className="ligne-boutons"
            onSubmit={(e) => {
              e.preventDefault();
              if (!saisie.nom.trim() || !saisie.valeur.trim()) return;
              config.enregistrements.push({ nom: saisie.nom.trim(), type: type.type, valeur: saisie.valeur.trim() });
              setSaisie({ nom: '', valeur: '' });
              persister();
            }}
          >
            <input className="texte" placeholder={`${type.nom} (${type.exemple[0]})`} value={saisie.nom} onChange={(e) => setSaisie({ ...saisie, nom: e.target.value })} />
            <input className="texte" placeholder={`${type.valeur} (${type.exemple[1]})`} value={saisie.valeur} onChange={(e) => setSaisie({ ...saisie, valeur: e.target.value })} />
            <button type="submit">
              <IconePlus /> Ajouter
            </button>
          </form>
          <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
            <table className="donnees">
              <thead>
                <tr>
                  <th>{type.nom}</th>
                  <th>{type.valeur}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {config.enregistrements.map((e, i) =>
                  e.type === type.type ? (
                    <tr key={i}>
                      <td className="mono">{e.nom}</td>
                      <td className="mono">{e.valeur}</td>
                      <td>
                        <button className="discret icone" aria-label="Supprimer" onClick={() => {
                          config.enregistrements.splice(i, 1);
                          persister();
                        }}>
                          <IconeSupprimer />
                        </button>
                      </td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </div>
          {type.type === 'NS' && (
            <p className="aide-champ" style={{ margin: 0 }}>
              Délégation : les noms du domaine sont demandés au serveur indiqué (ajoutez aussi son adresse dans l'onglet A). Domaine « . » : tous les noms (serveur racine).
            </p>
          )}
        </>
      ) : (
        <Journal lignes={serveur.journal} />
      )}
    </div>
  );
}

// --- Serveur générique (echo) -----------------------------------------------------------------------------------

export function LogicielServeurEcho({ hote, persister }: PropsLogiciel) {
  const serveur = service(hote, 'serveurEcho', (h) => new ServeurEcho(h));
  const config = serveur.config;
  return (
    <div className="logiciel">
      <div className="formulaire" style={{ gridTemplateColumns: '160px 1fr' }}>
        <Champ label="Port" valeur={String(config.port)} verification="port" desactive={serveur.enMarche} onChange={(v) => {
          config.port = Number(v) || 55555;
          persister();
        }} />
        <div style={{ alignSelf: 'end' }}>
          <Marche
            marche={serveur.enMarche}
            demarrer={() => {
              serveur.demarrer();
              persister();
            }}
            arreter={() => {
              serveur.arreter();
              config.demarre = false;
              persister();
            }}
          />
        </div>
      </div>
      <Journal lignes={serveur.journal} vide="Ce serveur renvoie à chaque client ce qu'il reçoit." />
    </div>
  );
}

// --- Client générique -------------------------------------------------------------------------------------------

export function LogicielClient({ hote, noeud, persister }: PropsLogiciel) {
  const config = (noeud.logiciels.client ??= {}) as { adresse?: string; port?: number };
  const [adresse, setAdresse] = useState(config.adresse ?? '');
  const [port, setPort] = useState(String(config.port ?? 55555));
  const [message, setMessage] = useState('');
  const [journal, setJournal] = useState<string[]>([]);
  const [connexion, setConnexion] = useState<ConnexionTCP | null>(null);
  const [occupe, setOccupe] = useState(false);
  const actif = useRef(true);
  const noter = (texte: string) => setJournal((j) => [...j, `${horodatage(hote.maintenant())}  ${texte}`]);

  const lire = async (c: ConnexionTCP) => {
    while (actif.current) {
      const donnees = await c.recevoir().catch(() => null);
      if (donnees === null) break;
      noter(`Serveur : ${donnees.replace(/\r?\n$/, '')}`);
    }
    noter('Connexion fermée.');
    setConnexion(null);
  };

  const connecter = async () => {
    setOccupe(true);
    config.adresse = adresse.trim();
    config.port = Number(port) || 55555;
    persister();
    try {
      const ip = await hote.resoudre(adresse);
      noter(`Connexion à ${ip}:${config.port}…`);
      const c = await hote.tcp.connecter(ip, config.port);
      noter('Connecté.');
      setConnexion(c);
      void lire(c);
    } catch (erreur) {
      noter(`Échec : ${(erreur as Error).message}`);
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div className="logiciel">
      <div className="formulaire" style={{ gridTemplateColumns: '1fr 110px auto' }}>
        <Champ label="Adresse du serveur" valeur={adresse} onChange={setAdresse} desactive={Boolean(connexion)} />
        <Champ label="Port du serveur" valeur={port} verification="port" onChange={setPort} desactive={Boolean(connexion)} />
        <div style={{ alignSelf: 'end' }}>
          {connexion ? (
            <button onClick={() => void connexion.fermer()}>Déconnecter</button>
          ) : (
            <button className="primaire" onClick={() => void connecter()} disabled={occupe || !adresse.trim()}>
              Connecter
            </button>
          )}
        </div>
      </div>
      <form
        className="ligne-boutons"
        onSubmit={(e) => {
          e.preventDefault();
          if (!connexion || !message) return;
          noter(`Client : ${message}`);
          void connexion.envoyer(`${message}\n`).catch((erreur) => noter(`Échec : ${(erreur as Error).message}`));
          setMessage('');
        }}
      >
        <input className="texte" style={{ flex: 1 }} placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} disabled={!connexion} />
        <button type="submit" disabled={!connexion || !message}>
          Envoyer
        </button>
      </form>
      <Journal lignes={journal} vide="Connectez-vous à un serveur (par exemple un serveur générique, port 55555)." />
    </div>
  );
}
