// Règles partagées client / serveur (le script SQL reprend les mêmes limites, générées par tools/online/gen_sql.mjs).
// Module pur : testé sous Node.
import { parseLevel } from '../game/tilemap.js';

const DAY = 86400000;
/** Jour UTC (identique pour tous les joueurs, quel que soit le fuseau) */
export const utcDay = (now = Date.now()) => Math.floor(now / DAY);
/** Semaine UTC commençant le lundi (le 1er janvier 1970 était un jeudi) */
export const utcWeek = (day) => Math.floor((day + 3) / 7);

/** Limites anti-triche d'un niveau : temps minimal plausible et forfaits maximum. */
export function levelLimits(level) {
  const p = parseLevel(level);
  const coins = p.entities.filter((e) => e.type === '$').length;
  // Glisse maximale de Kong : 320 px/s = 20 tuiles/s. Marge : on accepte jusqu'à 24 tuiles/s de moyenne sur toute la largeur,
  // et au moins 20 % du temps cible (les niveaux ne se traversent jamais en ligne droite).
  const minTime = Math.max(4, Math.round(Math.max(p.w / 24, level.parTime * 0.2) * 10) / 10);
  return { id: level.id, minTime, maxCoins: coins };
}

/** Niveau du jour généré : environ 240 tuiles, 80 forfaits au plus (même valeur dans supabase/levels.sql). */
export const DAY_LIMITS = { id: 'DAY', minTime: 8, maxCoins: 80 };

/** Vérifie un résultat avant envoi (le serveur refait la même vérification). */
export function checkRun(limits, run) {
  if (!limits) return 'niveau inconnu';
  if (!(run.time > 0) || !isFinite(run.time)) return 'temps invalide';
  if (run.time < limits.minTime) return 'temps impossible';
  if (run.time > 3600) return 'temps trop long';
  if (!Number.isInteger(run.coins) || run.coins < 0 || run.coins > limits.maxCoins) return 'forfaits invalides';
  if (!Number.isInteger(run.deaths) || run.deaths < 0) return 'chutes invalides';
  return null;
}

/** Niveau du jour / de la semaine (hors boss), le même pour tout le monde. */
export function featuredLevel(levels, n, salt = 0) {
  const pool = levels.filter((l) => !l.boss);
  let h = (n * 2654435761 + salt * 40503) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  return pool[h % pool.length].id;
}

/** Pseudo : 3 à 16 caractères, lettres sans accents, chiffres, _ et - (affichable par la police du jeu). */
export function checkPseudo(p) {
  if (typeof p !== 'string') return 'pseudo manquant';
  const s = p.trim();
  if (s.length < 3) return 'pseudo trop court (3 caracteres minimum)';
  if (s.length > 16) return 'pseudo trop long (16 caracteres maximum)';
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return 'lettres sans accents, chiffres, _ et - seulement';
  return null;
}
export function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 8) return 'mot de passe trop court (8 caracteres minimum)';
  if (p.length > 72) return 'mot de passe trop long';
  return null;
}
export function checkEmail(e) {
  return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()) ? null : 'adresse e-mail invalide';
}

/** Classements : général, par niveau, du jour (temps) et Infini (meilleure distance, en mètres). */
export const SCOPES = [
  { id: 'global', name: 'GENERAL' },
  { id: 'level', name: 'PAR NIVEAU' },
  { id: 'daily', name: 'DU JOUR' },
  { id: 'infinite', name: 'INFINI' },
];
/** Classements à score (le plus grand gagne) : Infini et le mini-jeu « 1 gorille vs 100 humains ». */
export const SCORE_MODES = ['infinite', 'horde'];

/** Vérifie un score de mini-jeu avant envoi (même règle que submit_score en SQL). */
export function checkScore(mode, score, time) {
  if (!SCORE_MODES.includes(mode)) return 'mode inconnu';
  if (!Number.isInteger(score) || score < 0 || score > 1000000) return 'score invalide';
  if (!(time > 0) || time > 7200) return 'temps invalide';
  // Infini : Kong glisse au plus à 20 m/s ; horde : 60 points par seconde au plus
  if (mode === 'infinite' && score > time * 25 + 20) return 'score impossible';
  if (mode === 'horde' && score > time * 60 + 100) return 'score impossible';
  return null;
}

/** Classe les scores de mini-jeux. rows : { user, pseudo, mode, score, estp, skin }. */
export function rankScores(rows, { scope, me }) {
  const byUser = new Map();
  for (const r of rows) {
    if (r.mode !== scope) continue;
    const u = byUser.get(r.user);
    if (!u || r.score > u.score) byUser.set(r.user, { user: r.user, pseudo: r.pseudo, skin: r.skin, estp: r.estp, score: r.score });
  }
  const list = [...byUser.values()].sort((a, b) => b.score - a.score || a.pseudo.localeCompare(b.pseudo));
  list.forEach((r, i) => { r.rank = i + 1; r.me = r.user === me; r.time = r.score; });
  return list;
}

/**
 * Classe des lignes de temps. rows : { user, pseudo, level, time, day, estp, skin }.
 * Global : niveaux terminés (desc) puis somme des meilleurs temps (asc). Les autres : meilleur temps.
 * Calcul utilisé par le mode local ; le serveur fait l'équivalent en SQL.
 */
export function rankBoard(rows, { scope, level, day, me }) {
  let rs = rows;
  if (scope === 'level') rs = rs.filter((r) => r.level === level);
  if (scope === 'daily') rs = rs.filter((r) => r.level === level && r.day === day);
  const byUser = new Map();
  if (scope === 'global') {
    // le Niveau du jour n'entre pas dans le général (une piste différente chaque jour)
    for (const r of rs.filter((x) => x.level !== 'DAY')) {
      const u = byUser.get(r.user) || { user: r.user, pseudo: r.pseudo, skin: r.skin, estp: r.estp, best: {} };
      u.best[r.level] = Math.min(u.best[r.level] ?? Infinity, r.time);
      byUser.set(r.user, u);
    }
    for (const u of byUser.values()) { u.levels = Object.keys(u.best).length; u.time = Object.values(u.best).reduce((a, b) => a + b, 0); delete u.best; }
  } else {
    for (const r of rs) {
      const u = byUser.get(r.user);
      if (!u || r.time < u.time) byUser.set(r.user, { user: r.user, pseudo: r.pseudo, skin: r.skin, estp: r.estp, time: r.time });
    }
  }
  const list = [...byUser.values()].sort((a, b) => (scope === 'global' ? b.levels - a.levels : 0) || a.time - b.time || a.pseudo.localeCompare(b.pseudo));
  list.forEach((r, i) => { r.rank = i + 1; r.me = r.user === me; });
  return list;
}
