// Généré par tools/levels/build.py : liste des niveaux, des mondes et règles de déblocage.
import w1_1 from './w1-1.js';
import w1_2 from './w1-2.js';
import w1_3 from './w1-3.js';
import w1_4 from './w1-4.js';
import w1_5 from './w1-5.js';
import w1_6 from './w1-6.js';
import b1 from './b1.js';
import w2_1 from './w2-1.js';
import w2_2 from './w2-2.js';
import w2_3 from './w2-3.js';
import w2_4 from './w2-4.js';
import w2_5 from './w2-5.js';
import w2_6 from './w2-6.js';
import b2 from './b2.js';
import w3_1 from './w3-1.js';
import w3_2 from './w3-2.js';
import w3_3 from './w3-3.js';
import w3_4 from './w3-4.js';
import w3_5 from './w3-5.js';
import w3_6 from './w3-6.js';
import b3 from './b3.js';
import w4_1 from './w4-1.js';
import w4_2 from './w4-2.js';
import w4_3 from './w4-3.js';
import w4_4 from './w4-4.js';
import w4_5 from './w4-5.js';
import w4_6 from './w4-6.js';
import b4 from './b4.js';
import w5_1 from './w5-1.js';
import w5_2 from './w5-2.js';
import w5_3 from './w5-3.js';
import w5_4 from './w5-4.js';
import w5_5 from './w5-5.js';
import w5_6 from './w5-6.js';
import b5 from './b5.js';
import w6_1 from './w6-1.js';
import w6_2 from './w6-2.js';
import w6_3 from './w6-3.js';
import w6_4 from './w6-4.js';
import w6_5 from './w6-5.js';
import w6_6 from './w6-6.js';
import b6 from './b6.js';
import w7_1 from './w7-1.js';
import w7_2 from './w7-2.js';
import w7_3 from './w7-3.js';
import w7_4 from './w7-4.js';
import w7_5 from './w7-5.js';
import w7_6 from './w7-6.js';
import b7 from './b7.js';

export const LEVELS = [w1_1, w1_2, w1_3, w1_4, w1_5, w1_6, b1, w2_1, w2_2, w2_3, w2_4, w2_5, w2_6, b2, w3_1, w3_2, w3_3, w3_4, w3_5, w3_6, b3, w4_1, w4_2, w4_3, w4_4, w4_5, w4_6, b4, w5_1, w5_2, w5_3, w5_4, w5_5, w5_6, b5, w6_1, w6_2, w6_3, w6_4, w6_5, w6_6, b6, w7_1, w7_2, w7_3, w7_4, w7_5, w7_6, b7];
export const WORLDS = [
  { n: 1, name: "L'aube sur la station", theme: 'dawn', levels: ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-B'] },
  { n: 2, name: "La forêt dans la tempête", theme: 'storm', levels: ['2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-B'] },
  { n: 3, name: "Les glaciers éternels", theme: 'glacier', levels: ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-B'] },
  { n: 4, name: "L'afterski sous les étoiles", theme: 'night', levels: ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-B'] },
  { n: 5, name: "La ville sous la neige", theme: 'city', levels: ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6', '5-B'] },
  { n: 6, name: "Le chantier ESTP", theme: 'site', levels: ['6-1', '6-2', '6-3', '6-4', '6-5', '6-6', '6-B'] },
  { n: 7, name: "Le monde secret", theme: 'secret', levels: ['7-1', '7-2', '7-3', '7-4', '7-5', '7-6', '7-B'] },
];
export const getLevel = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];
/** Monde secret (7) : un niveau par monde, ouvert quand toutes les étoiles de ce monde sont réunies. */
export const SECRET_WORLD = 7;
const stagesOf = (n) => LEVELS.filter((l) => l.world === n && !l.boss);
const starsOf = (save, l) => ((save.best || {})[l.id] && (save.best || {})[l.id].stars || []).filter(Boolean).length;
/** Étoiles d'un monde (ou de tout le jeu si n est omis) : { got, total }. */
export function starProgress(save, n) {
  const ls = n ? stagesOf(n) : LEVELS.filter((l) => !l.boss);
  return { got: ls.reduce((a, l) => a + starsOf(save, l), 0), total: ls.length * 3 };
}
/** Toutes les étoiles du monde n réunies ? */
export const worldComplete = (save, n) => { const p = starProgress(save, n); return p.total > 0 && p.got >= p.total; };
function secretOpen(id, save) {
  if (save.unlockAll) return true;
  if (id === SECRET_WORLD + '-B') { const p = starProgress(save); return p.got >= p.total; }
  return worldComplete(save, +id.split('-')[1]);
}
/** Niveau suivant dans l'ordre de la campagne (null après le dernier, ou si le suivant est un niveau secret fermé). */
export function nextLevelId(id, save = null) {
  const i = LEVELS.findIndex((l) => l.id === id);
  const n = i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
  if (!n) return null;
  if (n.world === SECRET_WORLD && (!save || !secretOpen(n.id, save))) return null;
  return n.id;
}
/**
 * Un niveau est ouvert si c'est le premier, si le précédent de la campagne est terminé,
 * ou si un niveau plus loin a déjà été terminé (sauvegardes d'avant l'ajout des boss).
 * Monde secret : voir secretOpen.
 */
export function isUnlocked(id, save) {
  if (save.unlockAll) return true;
  if (String(id).startsWith(SECRET_WORLD + '-')) return secretOpen(id, save);
  const i = LEVELS.findIndex((l) => l.id === id);
  const best = save.best || {};
  return i <= 0 || !!best[LEVELS[i - 1].id] || LEVELS.slice(i).some((l) => l.world !== SECRET_WORLD && best[l.id]);
}
/** Un monde est ouvert dès que son premier niveau l'est (monde secret : dès qu'un de ses niveaux l'est). */
export function worldUnlocked(n, save) {
  const w = WORLDS[n - 1];
  if (!w) return false;
  return n === SECRET_WORLD ? w.levels.some((id) => isUnlocked(id, save)) : isUnlocked(w.levels[0], save);
}

export { default as DEMO_FX } from './demo-fx.js';
