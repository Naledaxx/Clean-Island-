// Transport réseau du client : aujourd'hui une connexion WebSocket directe vers l'hôte.
// Le reste du jeu ne parle qu'à cette petite interface ({ envoyer, fermer } + rappels) :
// un futur serveur relais en ligne pourra être branché ici sans toucher au jeu.

import { PORT_PAR_DEFAUT } from '../../reseau/protocole.js';

/** « 192.168.1.20 », « 192.168.1.20:4747 » ou « ws://… » → URL WebSocket. null si invalide. */
export function adresseVersUrl(adresse) {
  const a = String(adresse ?? '').trim();
  if (!a) return null;
  if (/^wss?:\/\//i.test(a)) { try { return new URL(a).toString(); } catch { return null; } }
  if (!/^[A-Za-z0-9.\-[\]:]+$/.test(a)) return null;
  const avecPort = /:\d+$/.test(a) && !/^\[.*\]$/.test(a) ? a : `${a}:${PORT_PAR_DEFAUT}`;
  try { return new URL(`ws://${avecPort}`).toString(); } catch { return null; }
}

/** Connexion WebSocket directe. Renvoie une promesse résolue une fois ouverte. */
export function transportWebSocket(url) {
  return new Promise((ok, ko) => {
    let ws;
    try { ws = new WebSocket(url); } catch (e) { ko(e); return; }
    const t = {
      surMessage: () => {},
      surFermeture: () => {},
      envoyer(objet) { if (ws.readyState === 1) ws.send(JSON.stringify(objet)); },
      fermer() { try { ws.close(); } catch { /* déjà fermée */ } },
    };
    const delai = setTimeout(() => { ws.close(); ko(new Error('Pas de réponse de l\'hôte.')); }, 6000);
    ws.onopen = () => { clearTimeout(delai); ok(t); };
    ws.onerror = () => { clearTimeout(delai); ko(new Error('Connexion impossible.')); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } t.surMessage(m); };
    ws.onclose = (e) => t.surFermeture(e.code);
  });
}
