// Pare-feu : les réglages de Filius (onglets Général, Règles, Interfaces pour un routeur) et son journal.

import { useState } from 'react';
import { Case, Journal } from '../composants';
import { IconeBas, IconeHaut, IconePlus, IconeSupprimer } from '../icons';
import { ipValide, masqueValide } from '../sim/adresses';
import { MEME_RESEAU, PAREFEU_DEFAUT, estRouteur, nouvelId, type ConfigParefeu, type Noeud, type RegleParefeu } from '../sim/projet';
import type { PropsLogiciel } from './types';

export function VueParefeu({ noeud, config, onChange }: { noeud: Noeud; config: ConfigParefeu; onChange: (fn: (c: ConfigParefeu) => void) => void }) {
  const [onglet, setOnglet] = useState<'general' | 'regles' | 'interfaces'>('general');
  const [choisie, setChoisie] = useState<number | null>(null);
  const routeur = estRouteur(noeud.type);
  const majRegle = (i: number, fn: (r: RegleParefeu) => void) => onChange((c) => fn(c.regles[i]));
  const deplacer = (pas: number) => {
    if (choisie === null) return;
    const cible = choisie + pas;
    if (cible < 0 || cible >= config.regles.length) return;
    onChange((c) => {
      const [r] = c.regles.splice(choisie, 1);
      c.regles.splice(cible, 0, r);
    });
    setChoisie(cible);
  };
  const champIp = (valeur: string, masque: boolean) => !valeur.trim() || (masque ? masqueValide(valeur) : ipValide(valeur) || valeur.trim() === MEME_RESEAU);
  return (
    <div>
      <div className="onglets-reglages">
        <button className={onglet === 'general' ? 'actif' : ''} onClick={() => setOnglet('general')}>
          Général
        </button>
        <button className={onglet === 'regles' ? 'actif' : ''} onClick={() => setOnglet('regles')}>
          Règles du pare-feu
        </button>
        {routeur && (
          <button className={onglet === 'interfaces' ? 'actif' : ''} onClick={() => setOnglet('interfaces')}>
            Interfaces réseau
          </button>
        )}
      </div>
      {onglet === 'general' && (
        <div className="cases">
          <Case label={<strong>Activer le pare-feu</strong>} coche={config.actif} onChange={(v) => onChange((c) => (c.actif = v))} />
          <p className="aide-champ">Les règles ne sont appliquées que lorsque le pare-feu est actif.</p>
          <Case label="Filtrer les paquets ICMP" coche={config.bloquerIcmp} onChange={(v) => onChange((c) => (c.bloquerIcmp = v))} />
          <p className="aide-champ">Tous les paquets ICMP seront rejetés (ceux d’un ping, par exemple).</p>
          <Case label="Ne filtrer que les paquets SYN" coche={config.seulementConnexions} onChange={(v) => onChange((c) => (c.seulementConnexions = v))} />
          <p className="aide-champ">Les demandes de connexion TCP vers les ports bloqués sont rejetées ; les réponses aux connexions autorisées passent.</p>
          <Case label="Activer le filtre pour UDP" coche={config.filtrerUdp} onChange={(v) => onChange((c) => (c.filtrerUdp = v))} />
        </div>
      )}
      {onglet === 'regles' && (
        <>
          <div className="ligne-boutons" style={{ marginBottom: 8 }}>
            <button
              onClick={() => {
                onChange((c) =>
                  c.regles.push({ id: nouvelId('r'), source: '', masqueSource: '', destination: '', masqueDestination: '', protocole: 'TCP', port: '', action: 'accepter' }),
                );
                setChoisie(config.regles.length);
              }}
            >
              <IconePlus /> Nouvelle règle
            </button>
            <button disabled={choisie === null} onClick={() => {
              if (choisie === null) return;
              onChange((c) => c.regles.splice(choisie, 1));
              setChoisie(null);
            }}>
              <IconeSupprimer /> Supprimer la règle sélectionnée
            </button>
            <button className="icone" disabled={choisie === null || choisie === 0} onClick={() => deplacer(-1)} title="Remonter" aria-label="Remonter">
              <IconeHaut />
            </button>
            <button className="icone" disabled={choisie === null || choisie >= config.regles.length - 1} onClick={() => deplacer(1)} title="Descendre" aria-label="Descendre">
              <IconeBas />
            </button>
          </div>
          <div className="table-defile" style={{ maxHeight: 260 }}>
            <table className="donnees">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>IP source</th>
                  <th>Masque</th>
                  <th>IP destination</th>
                  <th>Masque</th>
                  <th>Protocole</th>
                  <th>Port</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {config.regles.map((r, i) => (
                  <tr key={r.id} className={choisie === i ? 'choisie' : ''} onClick={() => setChoisie(i)}>
                    <td>{i + 1}</td>
                    <td>
                      <input className={champIp(r.source, false) ? '' : 'invalide'} value={r.source} placeholder="tous" onChange={(e) => majRegle(i, (x) => (x.source = e.target.value.trim()))} />
                    </td>
                    <td>
                      <input className={champIp(r.masqueSource, true) ? '' : 'invalide'} value={r.masqueSource} onChange={(e) => majRegle(i, (x) => (x.masqueSource = e.target.value.trim()))} />
                    </td>
                    <td>
                      <input className={champIp(r.destination, false) ? '' : 'invalide'} value={r.destination} placeholder="tous" onChange={(e) => majRegle(i, (x) => (x.destination = e.target.value.trim()))} />
                    </td>
                    <td>
                      <input className={champIp(r.masqueDestination, true) ? '' : 'invalide'} value={r.masqueDestination} onChange={(e) => majRegle(i, (x) => (x.masqueDestination = e.target.value.trim()))} />
                    </td>
                    <td>
                      <select value={r.protocole} onChange={(e) => majRegle(i, (x) => (x.protocole = e.target.value as RegleParefeu['protocole']))}>
                        <option value="TCP">TCP</option>
                        <option value="UDP">UDP</option>
                        <option value="tous">*</option>
                      </select>
                    </td>
                    <td>
                      <input value={r.port} placeholder="tous" onChange={(e) => majRegle(i, (x) => (x.port = e.target.value.replace(/\D/g, '')))} />
                    </td>
                    <td>
                      <select value={r.action} onChange={(e) => majRegle(i, (x) => (x.action = e.target.value as RegleParefeu['action']))}>
                        <option value="accepter">accepter</option>
                        <option value="refuser">rejeter</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ligne-boutons" style={{ marginTop: 10 }}>
            <span>Règle par défaut (appliquée si aucune règle de la liste n’est satisfaite) :</span>
            <select className="texte" value={config.politique} onChange={(e) => onChange((c) => (c.politique = e.target.value as ConfigParefeu['politique']))}>
              <option value="refuser">rejeter</option>
              <option value="accepter">accepter</option>
            </select>
          </div>
          <p className="aide-champ">
            Les règles sont parcourues de haut en bas ; seule la première règle satisfaite est appliquée. Les champs vides ne sont pas pris en compte. Une adresse IP
            demande son masque (255.255.255.255 pour une seule machine). IP source « {MEME_RESEAU} » : même réseau que l'une des cartes.
          </p>
        </>
      )}
      {onglet === 'interfaces' && (
        <div className="cases">
          <p className="aide-champ" style={{ marginTop: 0 }}>
            Sélectionner les interfaces réseau pour lesquelles le pare-feu doit être actif (aucune cochée : toutes).
          </p>
          {noeud.cartes.map((c, i) => (
            <Case
              key={c.id}
              label={`${noeud.type === 'domestique' ? (i === 0 ? 'Internet (WAN)' : 'Réseau local (LAN)') : `Carte ${i + 1}`} — ${c.ip}`}
              coche={config.interfaces.includes(c.id)}
              onChange={(v) => onChange((x) => (x.interfaces = v ? [...x.interfaces, c.id] : x.interfaces.filter((id) => id !== c.id)))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function LogicielParefeu({ noeud, hote, persister }: PropsLogiciel) {
  const [vue, setVue] = useState<'reglages' | 'journal'>('reglages');
  const config: ConfigParefeu = { ...PAREFEU_DEFAUT(), ...(noeud.logiciels.parefeu as Partial<ConfigParefeu> | undefined) };
  return (
    <div className="logiciel">
      <div className="onglets-reglages" style={{ marginBottom: 0 }}>
        <button className={vue === 'reglages' ? 'actif' : ''} onClick={() => setVue('reglages')}>
          Configuration
        </button>
        <button className={vue === 'journal' ? 'actif' : ''} onClick={() => setVue('journal')}>
          Journal
        </button>
      </div>
      {vue === 'reglages' ? (
        <VueParefeu
          noeud={noeud}
          config={config}
          onChange={(fn) => {
            const c = { ...config };
            c.regles = config.regles.map((r) => ({ ...r }));
            fn(c);
            noeud.logiciels.parefeu = c as unknown as Record<string, unknown>;
            persister();
          }}
        />
      ) : (
        <Journal lignes={hote.journalParefeu} vide="Aucun paquet filtré pour l'instant." />
      )}
    </div>
  );
}
