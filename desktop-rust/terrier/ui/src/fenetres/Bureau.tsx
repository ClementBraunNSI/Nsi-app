// Bureau d'un ordinateur ou d'un portable (mode simulation) : les logiciels installés et l'installation de
// logiciels, sur le fond d'écran du terrier.

import { iconeLogiciel } from '../composants';
import { CATALOGUE } from '../logiciels/types';
import type { Hote } from '../sim/hote';
import type { IdLogiciel, Noeud } from '../sim/projet';

export function Bureau({ noeud, hote, ouvrir }: { noeud: Noeud; hote: Hote; ouvrir: (id: IdLogiciel | 'installation') => void }) {
  const installes = CATALOGUE.filter((l) => noeud.logiciels[l.id]);
  const carte = hote.interfaces[0];
  return (
    <div className="bureau">
      <div className="bureau-icones">
        <button onDoubleClick={() => ouvrir('installation')} onKeyDown={(e) => e.key === 'Enter' && ouvrir('installation')} title="Installer ou retirer des logiciels">
          <img src={iconeLogiciel('installation')} alt="" />
          Installation de logiciels
        </button>
        {installes.map((l) => (
          <button key={l.id} onDoubleClick={() => ouvrir(l.id)} onKeyDown={(e) => e.key === 'Enter' && ouvrir(l.id)} title={l.description}>
            <img src={iconeLogiciel(l.id)} alt="" />
            {l.nom}
          </button>
        ))}
      </div>
      <div className="bureau-barre">
        <strong>{noeud.nom}</strong>
        <span>
          {carte?.ip} / {carte?.masque}
        </span>
        {hote.dhcpEtat === 'en-cours' && <span>Demande d'adresse au serveur DHCP…</span>}
        {hote.dhcpEtat === 'obtenue' && <span>Adresse obtenue par DHCP — passerelle {hote.passerelle || 'aucune'}</span>}
        {hote.dhcpEtat === 'echec' && <span>Pas de réponse DHCP : adresse de secours</span>}
        <span style={{ marginLeft: 'auto', opacity: 0.8 }}>Double-clic pour ouvrir</span>
      </div>
    </div>
  );
}
