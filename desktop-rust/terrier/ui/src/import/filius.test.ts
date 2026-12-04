// Import des exemples livrés avec Filius 2.14 (dossier « beispiele » du dépôt de Filius), quand ils sont présents.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lireUrl, requeteHttp } from '../sim/applis/clients';
import { Terminal } from '../sim/applis/terminal';
import { Simulation } from '../sim/simulation';
import { importerFls } from './filius';

const DOSSIER = process.env.FILIUS_EXEMPLES ?? '';
const exemples = DOSSIER && existsSync(DOSSIER) ? readdirSync(DOSSIER).filter((f) => f.endsWith('.fls')) : [];
const charger = (nom: string) => importerFls(new Uint8Array(readFileSync(`${DOSSIER}/${nom}`)));

async function commande(sim: Simulation, nom: string, ligne: string) {
  const noeud = sim.projet.noeuds.find((n) => n.nom === nom)!;
  const terminal = new Terminal(sim.hotes.get(noeud.id)!, sim);
  let sortie = '';
  await sim.horloge.jusqua(terminal.executer(ligne, (t) => (sortie += t)));
  return sortie;
}

describe.skipIf(!exemples.length)('exemples de Filius', () => {
  it.each(exemples)('%s s’importe', (nom) => {
    const { projet } = charger(nom);
    expect(projet.noeuds.length).toBeGreaterThan(0);
    for (const cable of projet.cables) expect(cable.a.noeud).not.toBe(cable.b.noeud);
  });

  it('réseau de deux sous-réseaux : ping à travers le routeur, routes manuelles', async () => {
    const { projet } = charger('internetwork_komplett.fls');
    expect(projet.cables.length).toBeGreaterThan(8);
    const sim = new Simulation(projet);
    sim.demarrer(false);
    const routeur = projet.noeuds.find((n) => n.routage.routes.length)!;
    expect(routeur.routage.routes[0]).toEqual({ destination: '141.99.1.0', masque: '255.255.255.0', passerelle: '141.99.2.1', interface: '141.99.2.2' });
    expect(await commande(sim, 'Notebook 1.10', 'ping 141.99.5.10')).toContain('4 paquets reçus');
  });

  it('serveur web : le navigateur reçoit la page de Filius', async () => {
    const { projet } = charger('webserver.fls');
    const sim = new Simulation(projet);
    sim.demarrer(false);
    const serveur = projet.noeuds.find((n) => n.logiciels.serveurWeb)!;
    const client = projet.noeuds.find((n) => n.logiciels.navigateur)!;
    const reponse = await sim.horloge.jusqua(requeteHttp(sim.hotes.get(client.id)!, lireUrl(serveur.cartes[0].ip)!));
    expect(reponse.statut).toBe(200);
    expect(reponse.corps.toLowerCase()).toContain('<html');
  });

  it('DHCP : les machines obtiennent une adresse', async () => {
    const { projet } = charger('dhcp_test_scenario.fls');
    const sim = new Simulation(projet);
    sim.demarrer(false);
    await sim.horloge.avancer(20_000);
    // Le dernier client est branché côté Internet du routeur domestique : pas de serveur DHCP de ce côté-là.
    const etats = projet.noeuds.filter((n) => n.dhcp).map((n) => sim.hotes.get(n.id)!.dhcpEtat);
    expect(etats.filter((e) => e === 'obtenue').length).toBe(2);
  });

  it('notes du mode documentation et réseau Wi-Fi', () => {
    const { projet } = charger('Internet_Komplett_mit_eMail_Webserver_Intranet_Portforwarding_Firewall_DHCP_DE.fls');
    expect(projet.annotations.length).toBeGreaterThan(3);
    expect(projet.noeuds.filter((n) => n.sansFil && n.ssid === 'MyWiFiNetwork').length).toBe(4);
    expect(projet.noeuds.find((n) => n.redirections?.length)?.redirections?.[0]).toEqual({ protocole: 'TCP', portExterne: '80', ipLocale: '10.0.0.1', portLocal: '80' });
  });
});
