// Échanges de données d'une carte réseau, comme dans Filius 2 : une ligne par trame (sa couche la plus haute) ou
// toutes les couches, couleurs par couche, filtre, détail couche par couche, export en texte.

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { Case } from '../composants';
import { horodatage } from '../sim/hote';
import { NOMS_COUCHES, details, lignes, type Ligne } from '../sim/paquets';
import type { EntreeJournal, Simulation } from '../sim/simulation';

export type OngletEchanges = { noeud: string; carte: string };

type Rangee = { entree: EntreeJournal; ligne: Ligne; premiere: boolean };

const PAS = 400;

export function Echanges({
  sim,
  onglets,
  actif,
  onActif,
  onFermerOnglet,
}: {
  sim: Simulation;
  onglets: OngletEchanges[];
  actif: number;
  onActif: (i: number) => void;
  onFermerOnglet: (i: number) => void;
}) {
  const [filtre, setFiltre] = useState('');
  const [toutes, setToutes] = useState(false);
  const [defilement, setDefilement] = useState(true);
  const [choisie, setChoisie] = useState<number | null>(null);
  const [limite, setLimite] = useState(PAS);
  const zone = useRef<HTMLDivElement>(null);
  const onglet = onglets[Math.min(actif, onglets.length - 1)];
  const noeud = sim.projet.noeuds.find((n) => n.id === onglet?.noeud);
  const journal = sim.journaux.get(onglet?.noeud ?? '') ?? [];
  const longueur = journal.length;

  const rangees = useMemo(() => {
    const resultat: Rangee[] = [];
    const f = filtre.trim().toLowerCase();
    for (const entree of journal) {
      if (entree.carte !== onglet?.carte) continue;
      const couches = lignes(entree.trame);
      const affichees = toutes ? couches : [couches[couches.length - 1]];
      if (f && !couches.some((l) => `${l.source} ${l.destination} ${l.protocole} ${l.commentaire} ${NOMS_COUCHES[l.couche]}`.toLowerCase().includes(f))) continue;
      affichees.forEach((ligne, i) => resultat.push({ entree, ligne, premiere: i === 0 }));
    }
    return resultat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journal, longueur, onglet?.carte, filtre, toutes]);

  const visibles = rangees.length > limite ? rangees.slice(rangees.length - limite) : rangees;

  useLayoutEffect(() => {
    if (defilement && zone.current) zone.current.scrollTop = zone.current.scrollHeight;
  }, [rangees.length, defilement]);

  const entreeChoisie = choisie !== null ? journal.find((e) => e.n === choisie) : undefined;
  const carteIndex = noeud?.cartes.findIndex((c) => c.id === onglet?.carte) ?? -1;
  const carte = noeud?.cartes[carteIndex];
  const ipCarte = sim.hotes.get(noeud?.id ?? '')?.interfaces.find((c) => c.id === onglet?.carte)?.ip ?? carte?.ip;

  const exporter = async () => {
    const entetes = ['N°', 'Date', 'Source', 'Destination', 'Protocole', 'Couche', 'Commentaire'];
    const corps = rangees.map((r) => [String(r.entree.n), horodatage(r.entree.temps), r.ligne.source, r.ligne.destination, r.ligne.protocole, NOMS_COUCHES[r.ligne.couche], r.ligne.commentaire]);
    const largeurs = entetes.map((e, i) => Math.max(e.length, ...corps.map((l) => l[i].length)));
    const ligne = (cellules: string[]) => `| ${cellules.map((c, i) => c.padEnd(largeurs[i])).join(' | ')} |`;
    const separation = `+${largeurs.map((l) => '-'.repeat(l + 2)).join('+')}+`;
    const texte = [`Échanges de données — ${noeud?.nom} (${ipCarte})`, separation, ligne(entetes), separation, ...corps.map(ligne), separation].join('\n');
    await api.exporter(`echanges-${(noeud?.nom ?? 'machine').replace(/[^\w.-]+/g, '_')}.txt`, new TextEncoder().encode(texte), 'Texte', ['txt']);
  };

  if (!onglet || !noeud) return <p className="aide-champ" style={{ padding: 12 }}>Aucune carte choisie.</p>;

  return (
    <div className="echanges">
      <div className="onglets-reglages" style={{ margin: 0, padding: '0 8px' }}>
        {onglets.map((o, i) => {
          const n = sim.projet.noeuds.find((x) => x.id === o.noeud);
          const ip = sim.hotes.get(o.noeud)?.interfaces.find((c) => c.id === o.carte)?.ip;
          return (
            <button key={`${o.noeud}/${o.carte}`} className={i === actif ? 'actif' : ''} onClick={() => onActif(i)} onAuxClick={(e) => e.button === 1 && onFermerOnglet(i)} title="Clic du milieu pour fermer">
              {n?.nom ?? '?'} <span className="discret mono" style={{ fontSize: 11 }}>{ip}</span>
              {onglets.length > 1 && (
                <span
                  role="button"
                  aria-label="Fermer l'onglet"
                  style={{ marginLeft: 6, opacity: 0.6 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onFermerOnglet(i);
                  }}
                >
                  ×
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="echanges-outils">
        <label className="vitesse">
          Filtre :
          <input className="texte" value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder="HTTP, 192.168.0.10…" />
        </label>
        <Case label="Toutes les couches" coche={toutes} onChange={setToutes} />
        <Case label="Défilement automatique" coche={defilement} onChange={setDefilement} />
        <span style={{ flex: 1 }} />
        <button onClick={() => void exporter()} disabled={!rangees.length}>
          Exporter comme texte
        </button>
        <button onClick={() => {
          sim.viderJournal(noeud.id);
          setChoisie(null);
        }}>
          Vider les tables
        </button>
      </div>
      <div className="echanges-table" ref={zone}>
        {rangees.length > visibles.length && (
          <button className="lien discret" style={{ margin: '4px 8px' }} onClick={() => setLimite(limite + PAS * 4)}>
            {rangees.length - visibles.length} lignes plus anciennes masquées — afficher
          </button>
        )}
        <table className="donnees">
          <thead>
            <tr>
              <th>N°</th>
              <th>Date</th>
              <th>Source</th>
              <th>Destination</th>
              <th>Protocole</th>
              <th>Couche</th>
              <th>Commentaire</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((r) => (
              <tr key={`${r.entree.n}-${r.ligne.couche}-${r.ligne.protocole}`} className={`${r.ligne.couche}${choisie === r.entree.n ? ' choisie' : ''}`} onClick={() => setChoisie(r.entree.n)}>
                <td className="mono">{r.premiere ? r.entree.n : ''}</td>
                <td className="mono">
                  {r.premiere ? horodatage(r.entree.temps) : ''} {r.premiere && <span className="sens">{r.entree.sens === 'emis' ? '↑' : '↓'}</span>}
                </td>
                <td className="mono">{r.ligne.source}</td>
                <td className="mono">{r.ligne.destination}</td>
                <td>{r.ligne.protocole}</td>
                <td>{NOMS_COUCHES[r.ligne.couche]}</td>
                <td className="commentaire">{r.ligne.commentaire}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rangees.length && <p className="aide-champ" style={{ padding: 12 }}>Aucune trame pour l'instant. Lancez un ping ou ouvrez une page web, puis revenez ici.</p>}
      </div>
      <div className="echanges-detail">
        {entreeChoisie ? (
          <>
            <strong>
              N° {entreeChoisie.n} — {horodatage(entreeChoisie.temps)} — {entreeChoisie.sens === 'emis' ? 'envoyée' : 'reçue'} par {noeud.nom}
            </strong>
            {details(entreeChoisie.trame).map((d, i) => (
              <details key={i} className={d.couche} open>
                <summary>
                  {NOMS_COUCHES[d.couche]} — {d.titre}
                </summary>
                <dl>
                  {d.champs.map(([cle, valeur]) => (
                    <div key={cle} style={{ display: 'contents' }}>
                      <dt>{cle}</dt>
                      <dd>{valeur}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </>
        ) : (
          <p className="aide-champ" style={{ margin: 0 }}>
            Cliquez sur une ligne pour voir la trame couche par couche (Ethernet, IP, TCP ou UDP, application). ↑ envoyée, ↓ reçue.
          </p>
        )}
      </div>
    </div>
  );
}
