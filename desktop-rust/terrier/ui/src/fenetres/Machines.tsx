// Fenêtres de simulation des machines sans bureau : table SAT d'un switch, routeur (table de routage, NAT,
// pare-feu), modem (connexion à un autre Terrier).

import { useState } from 'react';
import { api } from '../api';
import { TableRoutage } from '../conception/Reglages';
import { Journal } from '../composants';
import { LigneDeCommande } from '../logiciels/LigneDeCommande';
import type { PropsLogiciel } from '../logiciels/types';
import { horodatage, type Hote } from '../sim/hote';
import type { Trame } from '../sim/paquets';
import { coutLisible, type Noeud } from '../sim/projet';
import { longueurMasque } from '../sim/adresses';
import type { Modem, Simulation } from '../sim/simulation';

export function TableSat({ sim, noeud }: { sim: Simulation; noeud: Noeud }) {
  const commutateur = sim.switches.get(noeud.id);
  const ports = [...noeud.cartes.map((c) => c.id), ...(commutateur?.sansFil ?? [])];
  const entrees = commutateur?.tableSat() ?? [];
  return (
    <div className="logiciel">
      <div className="ligne-boutons">
        <button onClick={() => commutateur?.vider()} disabled={!entrees.length}>
          Vider la table
        </button>
        <span className="aide-champ">Le switch note sur quel port il a vu passer chaque adresse MAC (rétention : {noeud.retention ?? 300} s).</span>
      </div>
      <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
        <table className="donnees">
          <thead>
            <tr>
              <th>Adresse MAC</th>
              <th>Port</th>
              <th>Dernière mise à jour</th>
            </tr>
          </thead>
          <tbody>
            {entrees.map((e) => {
              const machine = sim.projet.noeuds.find((n) => n.cartes.some((c) => c.mac === e.mac));
              const port = ports.indexOf(e.carte) + 1;
              return (
                <tr key={e.mac}>
                  <td className="mono">
                    {e.mac} <span className="discret">{machine ? `(${machine.nom})` : ''}</span>
                  </td>
                  <td>{e.carte.startsWith('wifi-') ? 'Wi-Fi' : `Port ${port}`}</td>
                  <td className="mono">{horodatage(e.maj).slice(0, 8)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!entrees.length && <p className="aide-champ" style={{ padding: 10 }}>Table vide : aucune trame n'est encore passée par ce switch.</p>}
      </div>
    </div>
  );
}

export function FenetreRouteur(props: PropsLogiciel) {
  const { noeud, hote } = props;
  const [onglet, setOnglet] = useState<'routes' | 'ospf' | 'nat' | 'parefeu' | 'terminal'>('routes');
  return (
    <div className="logiciel" style={{ gap: 6 }}>
      <div className="onglets-reglages" style={{ marginBottom: 0 }}>
        <button className={onglet === 'routes' ? 'actif' : ''} onClick={() => setOnglet('routes')}>
          Table de routage
        </button>
        {hote.ospf && (
          <button className={onglet === 'ospf' ? 'actif' : ''} onClick={() => setOnglet('ospf')}>
            OSPF
          </button>
        )}
        {noeud.type === 'domestique' && (
          <button className={onglet === 'nat' ? 'actif' : ''} onClick={() => setOnglet('nat')}>
            Table NAT
          </button>
        )}
        <button className={onglet === 'parefeu' ? 'actif' : ''} onClick={() => setOnglet('parefeu')}>
          Journal du pare-feu
        </button>
        <button className={onglet === 'terminal' ? 'actif' : ''} onClick={() => setOnglet('terminal')}>
          Ligne de commande
        </button>
      </div>
      {onglet === 'routes' && (
        <>
          <TableRoutage noeud={noeud} hote={hote} lectureSeule />
          {noeud.routage.auto && noeud.routage.protocole !== 'ospf' && (
            <p className="aide-champ">Routage automatique RIP : les routes marquées RIP sont apprises des routeurs voisins (annonces toutes les 10 s). Métrique : nombre de routeurs à traverser.</p>
          )}
          {hote.ospf && (
            <p className="aide-champ">Routage automatique OSPF : chaque route est le chemin de plus petit coût (algorithme de Dijkstra). Métrique : somme des coûts des liaisons (10⁸ / débit).</p>
          )}
        </>
      )}
      {onglet === 'ospf' && hote.ospf && <EtatOspfRouteur hote={hote} />}
      {onglet === 'nat' && <TableNat hote={hote} />}
      {onglet === 'parefeu' && <Journal lignes={hote.journalParefeu} vide={hote.configParefeu() ? 'Aucun paquet filtré pour l’instant.' : 'Le pare-feu est désactivé (mode conception, « Configurer le pare-feu »).'} />}
      {onglet === 'terminal' && (
        <div style={{ flex: 1, minHeight: 0, borderRadius: 10, overflow: 'hidden' }}>
          <LigneDeCommande {...props} />
        </div>
      )}
    </div>
  );
}

/** Voisins et annonces (LSA) connues du routeur OSPF : ce qui sert au calcul des routes. */
function EtatOspfRouteur({ hote }: { hote: Hote }) {
  const etat = hote.ospf!;
  const carte = (id: string) => hote.interfaces.find((c) => c.id === id)?.ip ?? '?';
  return (
    <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
      <p className="aide-champ" style={{ margin: '4px 0 8px' }}>
        Identifiant du routeur : <span className="mono">{etat.routeur}</span> (sa plus grande adresse IP).
      </p>
      <table className="donnees">
        <thead>
          <tr>
            <th>Voisin</th>
            <th>Adresse</th>
            <th>Par la carte</th>
            <th>État</th>
          </tr>
        </thead>
        <tbody>
          {etat.voisins.map((v) => (
            <tr key={`${v.carte}-${v.routeur}`}>
              <td className="mono">{v.routeur}</td>
              <td className="mono">{v.ip}</td>
              <td className="mono">{carte(v.carte)}</td>
              <td>{v.bidirectionnel ? 'liaison établie' : 'en attente'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!etat.voisins.length && <p className="aide-champ">Aucun voisin pour l'instant : les routeurs OSPF se saluent (HELLO) toutes les 10 s.</p>}
      <table className="donnees" style={{ marginTop: 10 }}>
        <thead>
          <tr>
            <th>Annonce du routeur</th>
            <th>N°</th>
            <th>Liaisons annoncées (coût)</th>
          </tr>
        </thead>
        <tbody>
          {[...etat.lsdb.values()]
            .sort((a, b) => (a.routeur < b.routeur ? -1 : 1))
            .map((lsa) => (
              <tr key={lsa.routeur}>
                <td className="mono">
                  {lsa.routeur}
                  {lsa.routeur === etat.routeur ? ' (lui-même)' : ''}
                </td>
                <td className="mono">{lsa.seq}</td>
                <td>
                  {lsa.liens
                    .map((l) => (l.type === 'voisin' ? `routeur ${l.routeur} (${coutLisible(l.cout)})` : `réseau ${l.destination}/${longueurMasque(l.masque)} (${coutLisible(l.cout)})`))
                    .join(' · ')}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function TableNat({ hote }: { hote: Hote }) {
  return (
    <div className="table-defile" style={{ flex: 1, maxHeight: 'none' }}>
      <table className="donnees">
        <thead>
          <tr>
            <th>Protocole</th>
            <th>Port redirigé</th>
            <th>Adresse WAN</th>
            <th>Adresse LAN</th>
            <th>Port LAN</th>
            <th>Dernière mise à jour</th>
          </tr>
        </thead>
        <tbody>
          {hote.nat.map((e, i) => (
            <tr key={i}>
              <td>{e.protocole}</td>
              <td className="mono">{e.portExterne}</td>
              <td className="mono">{e.ipDistante}</td>
              <td className="mono">{e.ipLocale}</td>
              <td className="mono">{e.portLocal}</td>
              <td className="mono">{horodatage(e.maj).slice(0, 8)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!hote.nat.length && <p className="aide-champ" style={{ padding: 10 }}>Aucune traduction pour l'instant : elles apparaissent quand une machine du réseau local joint Internet.</p>}
    </div>
  );
}

/** Modem : attendre l'autre Terrier (serveur) ou s'y connecter (client), par le cœur Rust. */
export function FenetreModem({ sim, noeud, modem }: { sim: Simulation; noeud: Noeud; modem: Modem }) {
  const reglage = noeud.modem ?? { mode: 'serveur', adresse: '127.0.0.1', port: 12345 };
  const [occupe, setOccupe] = useState(false);
  const actif = modem.etat !== 'deconnecte';
  const lancer = async () => {
    setOccupe(true);
    modem.message = '';
    try {
      modem.liaison = {
        envoyer: (trame: Trame) => void api.modem.envoyer(noeud.id, JSON.stringify(trame)),
        fermer: () => void api.modem.fermer(noeud.id),
      };
      if (reglage.mode === 'serveur') await api.modem.ecouter(noeud.id, reglage.port);
      else await api.modem.connecter(noeud.id, reglage.adresse, reglage.port);
    } catch (erreur) {
      modem.liaison = null;
      modem.message = String(erreur);
      modem.etat = 'deconnecte';
    } finally {
      setOccupe(false);
      sim.notifier();
    }
  };
  return (
    <div className="logiciel">
      <p style={{ margin: 0 }}>
        {reglage.mode === 'serveur' ? `Ce modem attend la connexion d'un autre Terrier sur le port ${reglage.port}.` : `Ce modem se connecte au modem de ${reglage.adresse}, port ${reglage.port}.`}
      </p>
      {!api.modem.disponible && <p className="aide-champ">La liaison entre modems n'existe que dans l'application installée.</p>}
      <div className="ligne-boutons">
        {actif ? (
          <button onClick={() => {
            modem.liaison?.fermer();
            modem.liaison = null;
            modem.etat = 'deconnecte';
            sim.notifier();
          }}>
            {reglage.mode === 'serveur' ? 'Déconnecter / Désactiver' : 'Déconnecter'}
          </button>
        ) : (
          <button className="primaire" disabled={occupe || !api.modem.disponible} onClick={() => void lancer()}>
            {reglage.mode === 'serveur' ? 'Activer' : 'Connecter'}
          </button>
        )}
        <span className={`etat-service${modem.etat === 'connecte' ? ' marche' : ''}`}>
          {modem.etat === 'connecte' ? 'Connecté' : modem.etat === 'attente' ? 'En attente de l’autre modem' : 'Déconnecté'}
        </span>
      </div>
      {modem.message && <p className="aide-champ">{modem.message}</p>}
      <p className="aide-champ">
        Les trames qui arrivent sur le câble du modem partent vers l'autre Terrier, et inversement : les deux réseaux n'en font plus qu'un. Seuls deux Terrier peuvent
        se relier ainsi (pas un Terrier et un Filius).
      </p>
    </div>
  );
}
