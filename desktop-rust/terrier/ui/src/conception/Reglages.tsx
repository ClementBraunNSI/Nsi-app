// Réglages de la machine sélectionnée, en mode conception : les mêmes champs que dans Filius.

import { useState } from 'react';
import { Case, Champ, ICONES_NOEUDS } from '../composants';
import { Dialogue } from '../fenetres/Fenetre';
import { IconeFermer, IconeMoins, IconePlus, IconeSupprimer } from '../icons';
import { VueParefeu } from '../logiciels/Parefeu';
import { ipValide, masqueValide, memeReseau, reseau } from '../sim/adresses';
import { Hote } from '../sim/hote';
import {
  DHCP_DEFAUT,
  INTERFACES_MAX,
  NOMS_TYPES,
  PAREFEU_DEFAUT,
  cableDe,
  estPoste,
  nouvelleCarte,
  type ConfigDhcp,
  type ConfigParefeu,
  type Noeud,
  type Projet,
  type Redirection,
  type Route,
} from '../sim/projet';

export type Modifier = (fn: (projet: Projet) => void, fusion?: string) => void;

type Props = { projet: Projet; noeud: Noeud; modifier: Modifier; onFermer: () => void; notice: (texte: string, erreur?: boolean) => void };

/** Modifie la machine `id` du projet. */
const surNoeud = (modifier: Modifier, id: string, fn: (n: Noeud) => void, fusion?: string) =>
  modifier((p) => {
    const n = p.noeuds.find((x) => x.id === id);
    if (n) fn(n);
  }, fusion);

/** Machine reliée à une carte (« Connecté à … »). */
function relieA(projet: Projet, noeud: Noeud, carteId: string): string {
  const cable = cableDe(projet, noeud.id, carteId);
  if (!cable) return 'Aucune connexion';
  const autre = cable.a.noeud === noeud.id ? cable.b.noeud : cable.a.noeud;
  return `Connecté à ${projet.noeuds.find((n) => n.id === autre)?.nom ?? '?'}`;
}

export function Reglages(props: Props) {
  const { noeud } = props;
  return (
    <section className="reglages" aria-label={`Réglages de ${noeud.nom}`}>
      <div className="reglages-tete">
        <img src={noeud.type === 'switch' && noeud.nuage ? '/icones/nuage.png' : ICONES_NOEUDS[noeud.type]} alt="" />
        <div>
          <h2>{noeud.nom}</h2>
          <span className="discret">{NOMS_TYPES[noeud.type]}</span>
        </div>
        <button className="discret icone fermer" onClick={props.onFermer} title="Fermer les réglages" aria-label="Fermer les réglages">
          <IconeFermer />
        </button>
      </div>
      {estPoste(noeud.type) && <ReglagesPoste {...props} />}
      {noeud.type === 'switch' && <ReglagesSwitch {...props} />}
      {noeud.type === 'routeur' && <ReglagesRouteur {...props} />}
      {noeud.type === 'domestique' && <ReglagesDomestique {...props} />}
      {noeud.type === 'modem' && <ReglagesModem {...props} />}
    </section>
  );
}

// --- Ordinateur et portable ------------------------------------------------------------------------------------

function ReglagesPoste({ projet, noeud, modifier }: Props) {
  const [dhcp, setDhcp] = useState(false);
  const carte = noeud.cartes[0];
  const maj = (fn: (n: Noeud) => void, champ?: string) => surNoeud(modifier, noeud.id, fn, champ && `${noeud.id}-${champ}`);
  const ssids = [...new Set(projet.noeuds.filter((n) => n.type === 'switch' && n.ssid).map((n) => n.ssid))];
  return (
    <>
      <div className="formulaire">
        <Champ label="Nom" valeur={noeud.nom} onChange={(v) => maj((n) => (n.nom = v), 'nom')} />
        <Champ label="Adresse MAC" valeur={carte?.mac ?? ''} />
        <Champ label="Adresse IP" valeur={carte?.ip ?? ''} verification="ip" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.cartes[0].ip = v.trim()), 'ip')} />
        <Champ label="Masque" valeur={carte?.masque ?? ''} verification="masque" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.cartes[0].masque = v.trim()), 'masque')} />
        <Champ label="Passerelle" valeur={noeud.passerelle} verification="ip-vide" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.passerelle = v.trim()), 'gw')} />
        <Champ label="Serveur DNS" valeur={noeud.dns} verification="ip-vide" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.dns = v.trim()), 'dns')} />
        <div className="cases">
          <label className="case">
            <input type="radio" checked={!noeud.sansFil} onChange={() => maj((n) => (n.sansFil = false))} /> Filaire (LAN)
          </label>
          <label className="case">
            <input type="radio" checked={noeud.sansFil} onChange={() => maj((n) => {
              n.sansFil = true;
              if (!n.ssid && ssids[0]) n.ssid = ssids[0];
            })} /> Sans fil (Wi-Fi)
          </label>
          {noeud.sansFil && (
            <label className="champ">
              Réseau sans fil (SSID)
              <select value={noeud.ssid} onChange={(e) => maj((n) => (n.ssid = e.target.value))}>
                <option value="">Sélectionner</option>
                {ssids.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="cases">
          <Case label="Utiliser l'adresse IP comme nom" coche={noeud.ipCommeNom} onChange={(v) => maj((n) => (n.ipCommeNom = v))} />
          <Case label="Utiliser l'adresse MAC comme nom" coche={noeud.macCommeNom} onChange={(v) => maj((n) => (n.macCommeNom = v))} />
          <Case label="Activer routage des paquets" coche={noeud.routageActif} onChange={(v) => maj((n) => (n.routageActif = v))} />
          <Case label="Adressage automatique par serveur DHCP" coche={noeud.dhcp} onChange={(v) => maj((n) => (n.dhcp = v))} />
          <div className="ligne-boutons">
            <button onClick={() => setDhcp(true)} disabled={noeud.dhcp}>
              <img src="/icones/dhcp.png" alt="" width={20} height={20} /> Configuration du service DHCP
            </button>
          </div>
        </div>
      </div>
      {dhcp && <DialogueDhcp noeud={noeud} carteIndex={0} modifier={modifier} onFermer={() => setDhcp(false)} />}
    </>
  );
}

// --- Switch -----------------------------------------------------------------------------------------------------

function ReglagesSwitch({ projet, noeud, modifier }: Props) {
  const maj = (fn: (n: Noeud) => void, champ?: string) => surNoeud(modifier, noeud.id, fn, champ && `${noeud.id}-${champ}`);
  const occupes = projet.cables.filter((c) => c.a.noeud === noeud.id || c.b.noeud === noeud.id).length;
  return (
    <div className="formulaire">
      <Champ label="Nom" valeur={noeud.nom} onChange={(v) => maj((n) => (n.nom = v), 'nom')} />
      <Champ label="Nom Wi-Fi (SSID)" valeur={noeud.ssid} onChange={(v) => maj((n) => (n.ssid = v.trim()), 'ssid')} aide="Les portables et ordinateurs « sans fil » réglés sur ce SSID s'y relient sans câble. Vide : Wi-Fi désactivé." />
      <Champ
        label="Temps de rétention SAT (en secondes)"
        valeur={String(noeud.retention ?? 300)}
        verification="port"
        onChange={(v) => maj((n) => (n.retention = Math.max(1, Number(v) || 300)), 'retention')}
      />
      <div className="cases">
        <Case label="Afficher comme un nuage" coche={Boolean(noeud.nuage)} onChange={(v) => maj((n) => (n.nuage = v))} />
        <p className="aide-champ">{occupes} port(s) utilisé(s) sur 24.</p>
      </div>
    </div>
  );
}

// --- Routeur ----------------------------------------------------------------------------------------------------

function ReglagesRouteur({ projet, noeud, modifier, notice }: Props) {
  const [onglet, setOnglet] = useState<string>('general');
  const [parefeu, setParefeu] = useState(false);
  const [connexions, setConnexions] = useState(false);
  const maj = (fn: (n: Noeud) => void, champ?: string) => surNoeud(modifier, noeud.id, fn, champ && `${noeud.id}-${champ}`);
  return (
    <>
      <div className="onglets-reglages" role="tablist">
        <button className={onglet === 'general' ? 'actif' : ''} onClick={() => setOnglet('general')}>
          Général
        </button>
        {noeud.cartes.map((c, i) => (
          <button key={c.id} className={onglet === c.id ? 'actif' : ''} onClick={() => setOnglet(c.id)}>
            Carte réseau {i + 1}
          </button>
        ))}
        <button className={onglet === 'routes' ? 'actif' : ''} onClick={() => setOnglet('routes')}>
          Table de routage
        </button>
      </div>
      {onglet === 'general' && (
        <div className="formulaire">
          <Champ label="Nom" valeur={noeud.nom} onChange={(v) => maj((n) => (n.nom = v), 'nom')} />
          <Champ label="Passerelle" valeur={noeud.passerelle} verification="ip-vide" onChange={(v) => maj((n) => (n.passerelle = v.trim()), 'gw')} />
          <div className="cases">
            <Case label="Routage automatique (RIP)" coche={noeud.routage.auto} onChange={(v) => maj((n) => (n.routage.auto = v))} />
            <Case label="Activer routage des paquets" coche desactive onChange={() => {}} />
            <div className="ligne-boutons">
              <button onClick={() => setParefeu(true)}>
                <img src="/icones/parefeu.png" alt="" width={20} height={20} /> Configurer le pare-feu
              </button>
              <button onClick={() => setConnexions(true)}>Gérer les connexions</button>
            </div>
          </div>
        </div>
      )}
      {noeud.cartes.map((c, i) =>
        onglet === c.id ? (
          <div className="formulaire" key={c.id}>
            <Champ label="Adresse IP" valeur={c.ip} verification="ip" onChange={(v) => maj((n) => (n.cartes[i].ip = v.trim()), `ip${i}`)} />
            <Champ label="Masque" valeur={c.masque} verification="masque" onChange={(v) => maj((n) => (n.cartes[i].masque = v.trim()), `m${i}`)} />
            <Champ label="Adresse MAC" valeur={c.mac} />
            <p className="aide-champ" style={{ alignSelf: 'center' }}>
              {relieA(projet, noeud, c.id)}
            </p>
          </div>
        ) : null,
      )}
      {onglet === 'routes' && <TableRoutage noeud={noeud} modifier={modifier} />}
      {parefeu && <DialogueParefeu noeud={noeud} modifier={modifier} onFermer={() => setParefeu(false)} />}
      {connexions && <DialogueConnexions projet={projet} noeud={noeud} modifier={modifier} notice={notice} onFermer={() => setConnexions(false)} />}
    </>
  );
}

/** Table de routage : entrées manuelles modifiables, entrées automatiques affichées sur demande (comme Filius). */
export function TableRoutage({ noeud, modifier, lectureSeule, hote }: { noeud: Noeud; modifier?: Modifier; lectureSeule?: boolean; hote?: Hote }) {
  const [toutes, setToutes] = useState(Boolean(lectureSeule));
  const maj = (fn: (routes: Route[]) => void) => modifier && surNoeud(modifier, noeud.id, (n) => fn(n.routage.routes));
  // Entrées automatiques calculées comme pendant la simulation (sans les routes apprises).
  const calcul = hote ?? new Hote(noeud, { emettre() {}, journaliser() {}, maintenant: () => 0, attendre: () => Promise.resolve(), planifier: () => ({ annuler() {} }), notifier() {}, signaler() {} });
  const lignes = calcul.tableRoutage();
  const ipsCartes = noeud.cartes.map((c) => c.ip).filter(ipValide);
  return (
    <div>
      <div className="ligne-boutons" style={{ marginBottom: 8 }}>
        {!lectureSeule && (
          <>
            <button onClick={() => maj((r) => r.push({ destination: '', masque: '255.255.255.0', passerelle: '', interface: ipsCartes[0] ?? '' }))}>
              <IconePlus /> Nouvelle ligne
            </button>
            <Case label="Afficher toutes les lignes" coche={toutes} onChange={setToutes} />
          </>
        )}
      </div>
      <div className="table-defile">
        <table className="donnees">
          <thead>
            <tr>
              <th>IP de destination</th>
              <th>Masque</th>
              <th>Passerelle suivante</th>
              <th>Via l'interface</th>
              {!lectureSeule && <th />}
            </tr>
          </thead>
          <tbody>
            {!lectureSeule &&
              noeud.routage.routes.map((r, i) => (
                <tr key={i}>
                  {(['destination', 'masque', 'passerelle'] as const).map((champ) => (
                    <td key={champ}>
                      <input
                        className={(champ === 'masque' ? masqueValide(r[champ]) : ipValide(r[champ])) ? '' : 'invalide'}
                        value={r[champ]}
                        onChange={(e) => maj((routes) => (routes[i][champ] = e.target.value.trim()))}
                      />
                    </td>
                  ))}
                  <td>
                    <select value={r.interface} onChange={(e) => maj((routes) => (routes[i].interface = e.target.value))}>
                      {[...new Set([...ipsCartes, r.interface])].filter(Boolean).map((ip) => (
                        <option key={ip} value={ip}>
                          {ip}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button className="discret icone" title="Supprimer la ligne" aria-label="Supprimer la ligne" onClick={() => maj((routes) => routes.splice(i, 1))}>
                      <IconeSupprimer />
                    </button>
                  </td>
                </tr>
              ))}
            {(toutes ? lignes.filter((l) => l.origine !== 'manuelle' || lectureSeule) : []).map((l, i) => (
              <tr key={`a${i}`} className={l.origine === 'manuelle' ? '' : 'auto'}>
                <td className="mono">{l.destination}</td>
                <td className="mono">{l.masque}</td>
                <td className="mono">{l.passerelle}</td>
                <td className="mono">
                  {l.interface}
                  {l.origine === 'rip' ? ' (RIP)' : ''}
                </td>
                {!lectureSeule && <td />}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lectureSeule && !toutes && !noeud.routage.routes.length && (
        <p className="aide-champ">Aucune route ajoutée à la main. Les réseaux des cartes et la passerelle sont pris en compte d'office (« Afficher toutes les lignes »).</p>
      )}
    </div>
  );
}

// --- Routeur domestique ----------------------------------------------------------------------------------------

function ReglagesDomestique({ projet, noeud, modifier }: Props) {
  const [onglet, setOnglet] = useState<'general' | 'lan' | 'wan'>('general');
  const [dialogue, setDialogue] = useState<'parefeu' | 'redirections' | 'dhcp' | null>(null);
  const maj = (fn: (n: Noeud) => void, champ?: string) => surNoeud(modifier, noeud.id, fn, champ && `${noeud.id}-${champ}`);
  const [wan, lan] = noeud.cartes;
  return (
    <>
      <div className="onglets-reglages" role="tablist">
        <button className={onglet === 'general' ? 'actif' : ''} onClick={() => setOnglet('general')}>
          Général
        </button>
        <button className={onglet === 'lan' ? 'actif' : ''} onClick={() => setOnglet('lan')}>
          Réseau local (LAN)
        </button>
        <button className={onglet === 'wan' ? 'actif' : ''} onClick={() => setOnglet('wan')}>
          Internet (WAN)
        </button>
      </div>
      {onglet === 'general' && (
        <div className="formulaire">
          <Champ label="Nom" valeur={noeud.nom} onChange={(v) => maj((n) => (n.nom = v), 'nom')} />
          <Champ label="Passerelle" valeur={noeud.passerelle} verification="ip-vide" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.passerelle = v.trim()), 'gw')} />
          <Champ label="Serveur DNS" valeur={noeud.dns} verification="ip-vide" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.dns = v.trim()), 'dns')} />
          <div className="cases">
            <Case label="Activer routage des paquets" coche desactive onChange={() => {}} />
            <div className="ligne-boutons">
              <button onClick={() => setDialogue('parefeu')}>
                <img src="/icones/parefeu.png" alt="" width={20} height={20} /> Configurer le pare-feu
              </button>
              <button onClick={() => setDialogue('redirections')}>Redirection de port</button>
            </div>
            <p className="aide-champ">Les machines du réseau local sortent sur Internet avec l'adresse du côté WAN (traduction d'adresses, NAT).</p>
          </div>
        </div>
      )}
      {onglet === 'lan' && lan && (
        <div className="formulaire">
          <Champ label="Adresse IP" valeur={lan.ip} verification="ip" onChange={(v) => maj((n) => (n.cartes[1].ip = v.trim()), 'ip1')} />
          <Champ label="Masque" valeur={lan.masque} verification="masque" onChange={(v) => maj((n) => (n.cartes[1].masque = v.trim()), 'm1')} />
          <Champ label="Adresse MAC" valeur={lan.mac} />
          <div className="cases">
            <p className="aide-champ">{relieA(projet, noeud, lan.id)}</p>
            <button onClick={() => setDialogue('dhcp')}>
              <img src="/icones/dhcp.png" alt="" width={20} height={20} /> Configuration du service DHCP
            </button>
          </div>
        </div>
      )}
      {onglet === 'wan' && wan && (
        <div className="formulaire">
          <Champ label="Adresse IP" valeur={wan.ip} verification="ip" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.cartes[0].ip = v.trim()), 'ip0')} />
          <Champ label="Masque" valeur={wan.masque} verification="masque" desactive={noeud.dhcp} onChange={(v) => maj((n) => (n.cartes[0].masque = v.trim()), 'm0')} />
          <Champ label="Adresse MAC" valeur={wan.mac} />
          <div className="cases">
            <p className="aide-champ">{relieA(projet, noeud, wan.id)}</p>
            <Case label="Adressage automatique par serveur DHCP" coche={noeud.dhcp} onChange={(v) => maj((n) => (n.dhcp = v))} />
          </div>
        </div>
      )}
      {dialogue === 'parefeu' && <DialogueParefeu noeud={noeud} modifier={modifier} onFermer={() => setDialogue(null)} />}
      {dialogue === 'redirections' && <DialogueRedirections noeud={noeud} modifier={modifier} onFermer={() => setDialogue(null)} />}
      {dialogue === 'dhcp' && <DialogueDhcp noeud={noeud} carteIndex={1} modifier={modifier} onFermer={() => setDialogue(null)} />}
    </>
  );
}

// --- Modem ------------------------------------------------------------------------------------------------------

function ReglagesModem({ noeud, modifier }: Props) {
  const maj = (fn: (n: Noeud) => void, champ?: string) => surNoeud(modifier, noeud.id, fn, champ && `${noeud.id}-${champ}`);
  const modem = noeud.modem ?? { mode: 'serveur', adresse: '127.0.0.1', port: 12345 };
  return (
    <div className="formulaire">
      <Champ label="Nom" valeur={noeud.nom} onChange={(v) => maj((n) => (n.nom = v), 'nom')} />
      <div className="cases">
        <Case label="Attendre les connexions entrantes" coche={modem.mode === 'serveur'} onChange={(v) => maj((n) => (n.modem = { ...modem, mode: v ? 'serveur' : 'client' }))} />
        <p className="aide-champ">Deux modems relient deux Terrier par le réseau de la salle : l'un attend, l'autre se connecte à son adresse. La connexion s'établit en mode simulation (clic sur le modem).</p>
      </div>
      <Champ label="Adresse IP de l'autre ordinateur" valeur={modem.adresse} verification="ip" desactive={modem.mode === 'serveur'} onChange={(v) => maj((n) => (n.modem = { ...modem, adresse: v.trim() }), 'adresse')} />
      <Champ label="Port" valeur={String(modem.port)} verification="port" onChange={(v) => maj((n) => (n.modem = { ...modem, port: Number(v) || 12345 }), 'port')} />
    </div>
  );
}

// --- Boîtes de dialogue ----------------------------------------------------------------------------------------

/** Serveur DHCP d'une machine : plage d'adresses, passerelle et DNS distribués, adresses fixes par adresse MAC. */
export function DialogueDhcp({ noeud, carteIndex, modifier, onFermer }: { noeud: Noeud; carteIndex: number; modifier: Modifier; onFermer: () => void }) {
  const [onglet, setOnglet] = useState<'base' | 'statique'>('base');
  const [nouvelle, setNouvelle] = useState({ mac: '', ip: '' });
  const carte = noeud.cartes[carteIndex];
  const config: ConfigDhcp = noeud.serveurDhcp ?? DHCP_DEFAUT(carte?.ip ?? '192.168.0.1');
  const maj = (fn: (c: ConfigDhcp) => void, champ?: string) =>
    surNoeud(modifier, noeud.id, (n) => {
      n.serveurDhcp ??= DHCP_DEFAUT(carte?.ip ?? '192.168.0.1');
      fn(n.serveurDhcp);
    }, champ && `${noeud.id}-dhcp-${champ}`);
  const horsReseau = (ip: string) => carte && ipValide(ip) && ipValide(carte.ip) && masqueValide(carte.masque) && !memeReseau(ip, carte.ip, carte.masque);
  return (
    <Dialogue titre={`Configuration du service DHCP — ${noeud.nom}`} onFermer={onFermer} pied={<button className="primaire" onClick={onFermer}>OK</button>}>
      <div className="onglets-reglages">
        <button className={onglet === 'base' ? 'actif' : ''} onClick={() => setOnglet('base')}>
          Paramètres de base
        </button>
        <button className={onglet === 'statique' ? 'actif' : ''} onClick={() => setOnglet('statique')}>
          Adressage statique
        </button>
      </div>
      {onglet === 'base' ? (
        <div className="formulaire">
          <Champ label="Début de plage" valeur={config.debut} verification="ip" onChange={(v) => maj((c) => (c.debut = v.trim()), 'debut')} aide={horsReseau(config.debut) ? `Hors du réseau ${reseau(carte.ip, carte.masque)}.` : undefined} />
          <Champ label="Fin de plage" valeur={config.fin} verification="ip" onChange={(v) => maj((c) => (c.fin = v.trim()), 'fin')} aide={horsReseau(config.fin) ? `Hors du réseau ${reseau(carte.ip, carte.masque)}.` : undefined} />
          <Champ label="Masque" valeur={carte?.masque ?? ''} />
          <div className="cases">
            <Case label="Configuration manuelle" coche={config.manuel} onChange={(v) => maj((c) => (c.manuel = v))} />
            <Case label="Activer le service DHCP" coche={config.actif} onChange={(v) => maj((c) => (c.actif = v))} />
          </div>
          <Champ label="Passerelle" valeur={config.manuel ? config.passerelle : noeud.passerelle} verification="ip-vide" desactive={!config.manuel} onChange={(v) => maj((c) => (c.passerelle = v.trim()), 'gw')} />
          <Champ label="Serveur DNS" valeur={config.manuel ? config.dns : noeud.dns} verification="ip-vide" desactive={!config.manuel} onChange={(v) => maj((c) => (c.dns = v.trim()), 'dns')} />
        </div>
      ) : (
        <>
          <div className="ligne-boutons" style={{ marginBottom: 8 }}>
            <input className="texte mono" placeholder="Adresse MAC" value={nouvelle.mac} onChange={(e) => setNouvelle({ ...nouvelle, mac: e.target.value })} />
            <input className={`texte mono${nouvelle.ip && !ipValide(nouvelle.ip) ? ' invalide' : ''}`} placeholder="Adresse IP" value={nouvelle.ip} onChange={(e) => setNouvelle({ ...nouvelle, ip: e.target.value })} />
            <button
              disabled={!nouvelle.mac.trim() || !ipValide(nouvelle.ip)}
              onClick={() => {
                maj((c) => c.statiques.push({ mac: nouvelle.mac.trim().toUpperCase(), ip: nouvelle.ip.trim() }));
                setNouvelle({ mac: '', ip: '' });
              }}
            >
              Ajouter
            </button>
          </div>
          <div className="table-defile">
            <table className="donnees">
              <thead>
                <tr>
                  <th>Adresse MAC</th>
                  <th>Adresse IP</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {config.statiques.map((s, i) => (
                  <tr key={i}>
                    <td className="mono">{s.mac}</td>
                    <td className="mono">{s.ip}</td>
                    <td>
                      <button className="discret icone" aria-label="Supprimer" onClick={() => maj((c) => c.statiques.splice(i, 1))}>
                        <IconeSupprimer />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Dialogue>
  );
}

export function DialogueParefeu({ noeud, modifier, onFermer }: { noeud: Noeud; modifier: Modifier; onFermer: () => void }) {
  const config: ConfigParefeu = { ...PAREFEU_DEFAUT(), ...(noeud.logiciels.parefeu as Partial<ConfigParefeu> | undefined) };
  return (
    <Dialogue titre={`Configuration du pare-feu — ${noeud.nom}`} largeur="large" onFermer={onFermer} pied={<button className="primaire" onClick={onFermer}>OK</button>}>
      <VueParefeu
        noeud={noeud}
        config={config}
        onChange={(fn) =>
          surNoeud(modifier, noeud.id, (n) => {
            const c = { ...PAREFEU_DEFAUT(), ...(n.logiciels.parefeu as Partial<ConfigParefeu> | undefined) };
            fn(c);
            n.logiciels.parefeu = c as unknown as Record<string, unknown>;
          })
        }
      />
    </Dialogue>
  );
}

function DialogueRedirections({ noeud, modifier, onFermer }: { noeud: Noeud; modifier: Modifier; onFermer: () => void }) {
  const lignes = noeud.redirections ?? [];
  const maj = (fn: (r: Redirection[]) => void) =>
    surNoeud(modifier, noeud.id, (n) => {
      n.redirections ??= [];
      fn(n.redirections);
    });
  return (
    <Dialogue titre={`Redirection de port — ${noeud.nom}`} onFermer={onFermer} pied={<button className="primaire" onClick={onFermer}>OK</button>}>
      <p className="aide-champ" style={{ marginTop: 0 }}>
        Une connexion qui arrive d'Internet sur un port du routeur domestique est transmise à une machine du réseau local.
      </p>
      <div className="ligne-boutons" style={{ margin: '8px 0' }}>
        <button onClick={() => maj((r) => r.push({ protocole: 'TCP', portExterne: '80', ipLocale: '', portLocal: '80' }))}>
          <IconePlus /> Ajouter
        </button>
      </div>
      <div className="table-defile">
        <table className="donnees">
          <thead>
            <tr>
              <th>Protocole</th>
              <th>Port redirigé</th>
              <th>Adresse LAN</th>
              <th>Port LAN</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lignes.map((r, i) => (
              <tr key={i}>
                <td>
                  <select value={r.protocole} onChange={(e) => maj((l) => (l[i].protocole = e.target.value as 'TCP' | 'UDP'))}>
                    <option>TCP</option>
                    <option>UDP</option>
                  </select>
                </td>
                <td>
                  <input value={r.portExterne} onChange={(e) => maj((l) => (l[i].portExterne = e.target.value.trim()))} />
                </td>
                <td>
                  <input className={ipValide(r.ipLocale) ? '' : 'invalide'} value={r.ipLocale} onChange={(e) => maj((l) => (l[i].ipLocale = e.target.value.trim()))} />
                </td>
                <td>
                  <input value={r.portLocal} onChange={(e) => maj((l) => (l[i].portLocal = e.target.value.trim()))} />
                </td>
                <td>
                  <button className="discret icone" aria-label="Supprimer" onClick={() => maj((l) => l.splice(i, 1))}>
                    <IconeSupprimer />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Dialogue>
  );
}

/** Interfaces du routeur : ajouter (8 au plus) ou retirer une carte réseau (et son câble). */
function DialogueConnexions({ projet, noeud, modifier, notice, onFermer }: { projet: Projet; noeud: Noeud; modifier: Modifier; notice: Props['notice']; onFermer: () => void }) {
  return (
    <Dialogue titre={`Gérer les connexions — ${noeud.nom}`} largeur="etroit" onFermer={onFermer} pied={<button className="primaire" onClick={onFermer}>OK</button>}>
      <table className="donnees">
        <thead>
          <tr>
            <th>Interfaces locales</th>
            <th>Composants distants</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {noeud.cartes.map((c, i) => (
            <tr key={c.id}>
              <td>
                Carte {i + 1}
                <br />
                <span className="mono discret">{c.ip}</span>
              </td>
              <td>{relieA(projet, noeud, c.id).replace('Connecté à ', '')}</td>
              <td>
                <button
                  className="discret icone"
                  aria-label="Retirer cette carte"
                  disabled={noeud.cartes.length <= 1}
                  onClick={() =>
                    modifier((p) => {
                      const n = p.noeuds.find((x) => x.id === noeud.id);
                      if (!n) return;
                      n.cartes = n.cartes.filter((x) => x.id !== c.id);
                      p.cables = p.cables.filter((k) => !((k.a.noeud === n.id && k.a.carte === c.id) || (k.b.noeud === n.id && k.b.carte === c.id)));
                    })
                  }
                >
                  <IconeMoins />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ligne-boutons" style={{ marginTop: 10 }}>
        <button
          onClick={() => {
            if (noeud.cartes.length >= INTERFACES_MAX) {
              notice('Le nombre d’interfaces est limité à 8 !', true);
              return;
            }
            modifier((p) => {
              const n = p.noeuds.find((x) => x.id === noeud.id);
              if (n) n.cartes.push(nouvelleCarte(p, `192.168.${n.cartes.length}.1`));
            });
          }}
        >
          <IconePlus /> Ajouter une interface
        </button>
      </div>
    </Dialogue>
  );
}
