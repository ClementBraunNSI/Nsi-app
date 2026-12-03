// Poses du renard géométrique (mêmes règles que dans Musee3D.tsx).
// b(nom) rend le nœud ; s = { walkPhase, walkWeight, sit, t, calm }.
export function poseFox(b, s) {
  const { walkPhase = 0, walkWeight = 0, sit = 0, t = 0, calm = 1 } = s;
  const swing = Math.sin(walkPhase) * 0.5 * walkWeight;
  const liftA = Math.max(0, Math.cos(walkPhase)) * walkWeight;
  const liftB = Math.max(0, -Math.cos(walkPhase)) * walkWeight;
  const body = b('corps');
  const rest = body.userData.rest ?? (body.userData.rest = body.position.clone());
  body.position.copy(rest);
  body.position.y += -0.22 * sit;
  body.position.z += 0.02 * sit;
  body.rotation.set(-0.7 * sit, 0, 0);
  // Pattes arrière : repliées à plat sous le corps, pieds vers l'avant.
  b('patte_ar_1').rotation.set(-swing - 0.65 * sit, 0, 0);
  b('patte_ar_2').rotation.set(swing - 0.65 * sit, 0, 0);
  b('patte_ar_1_bas').rotation.set(0.7 * liftA - 0.3 * sit, 0, 0);
  b('patte_ar_2_bas').rotation.set(0.7 * liftB - 0.3 * sit, 0, 0);
  // Pattes avant : droites sous le poitrail relevé.
  b('patte_av_1').rotation.set(swing + 0.7 * sit, 0, 0);
  b('patte_av_2').rotation.set(-swing + 0.7 * sit, 0, 0);
  b('patte_av_1_bas').rotation.set(0.7 * liftB, 0, 0);
  b('patte_av_2_bas').rotation.set(0.7 * liftA, 0, 0);
  // Tête à l'horizontale quand il s'assoit.
  b('tete').rotation.set(0.55 * sit + Math.sin(t * 0.9) * 0.03 * calm, Math.sin(t * 0.6) * 0.2 * calm, 0);
  // Queue : posée au sol et enroulée sur le côté quand il est assis.
  b('queue_1').rotation.set(1.0 * sit, Math.sin(t * 1.5) * 0.18 * calm * (1 - sit) + 1.1 * sit + Math.sin(walkPhase) * 0.2 * walkWeight, 0);
  b('queue_2').rotation.set(0.3 * sit, Math.sin(t * 1.5 - 0.9) * 0.24 * calm * (1 - sit) + 0.8 * sit + Math.sin(t * 1.2) * 0.06 * sit * calm, 0);
  const twitch = t % 5 < 0.3 ? Math.sin(((t % 5) / 0.3) * Math.PI) * 0.4 : 0;
  b('oreille_g').rotation.set(0, 0, -twitch);
  b('oreille_d').rotation.set(0, 0, 0);
}
