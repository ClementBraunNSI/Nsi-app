'use strict';
// Ce que la fenêtre a le droit d'afficher.

// Évaluations et défis du lundi (dont les défis surveillés) : la surveillance repose sur le navigateur.
// Ces pages s'ouvrent dans le navigateur de l'ordinateur, jamais dans l'application, et Python local
// n'y est jamais proposé.
const WATCHED_PATHS = ['/evaluations', '/defi'];

const EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

function parse(raw) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function isWatchedPath(pathname) {
  return WATCHED_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * - `inside` : page du site, affichée dans la fenêtre ;
 * - `watched` : épreuve surveillée, ouverte dans le navigateur ;
 * - `external` : autre site, ouvert dans le navigateur ;
 * - `blocked` : le reste (file:, javascript:, protocoles inconnus).
 */
function classify(raw, siteOrigin) {
  const url = parse(raw);
  if (!url) return 'blocked';
  if (url.origin === siteOrigin) return isWatchedPath(url.pathname) ? 'watched' : 'inside';
  if (EXTERNAL_PROTOCOLS.has(url.protocol)) return 'external';
  return 'blocked';
}

module.exports = { classify, isWatchedPath, WATCHED_PATHS };
