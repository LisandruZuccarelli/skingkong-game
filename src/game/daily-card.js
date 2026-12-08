// Écran titre : la « Piste du jour » arrive en télécabine sur un câble et présente son forfait du jour :
// profil miniature de la piste générée, statut (nouvelle / ton temps), compte à rebours jusqu'à la suivante.
import { drawText } from '../engine/font.js';
import { formatTime } from '../engine/util.js';
import { parseLevel } from './tilemap.js';
import { THEMES } from './themes.js';
import { dailyLevel } from '../modes/modes.js';
import { utcDay } from '../online/rules.js';

const INK = '#0a0d24';
const SOLID = new Set(['#', '=', '/', '\\', 'x', 'H', 'O', '-']);
export const CARD_W = 116, CARD_H = 92;
let cache = null;

/** Profil de la piste du jour (hauteur du sol par colonne), calculé une fois par jour. */
export function dailyProfile(day) {
  if (cache && cache.day === day) return cache;
  let prof = [], theme = 'dawn', name = '';
  try {
    const lv = dailyLevel(day);
    theme = lv.theme; name = lv.name;
    const m = parseLevel(lv);
    for (let x = 0; x < m.w; x++) {
      let y = 0;
      while (y < m.h && !SOLID.has(m.tiles[y * m.w + x])) y++;
      prof.push(y < m.h ? 1 - y / m.h : 0); // 0 = trou, sinon hauteur relative du sol
    }
  } catch (_) { prof = []; }
  // relief étiré entre le point le plus bas et le plus haut (hors trous) pour qu'il se lise en miniature
  const solid = prof.filter((h) => h > 0);
  if (solid.length) {
    const lo = Math.min(...solid), hi = Math.max(...solid), span = Math.max(0.05, hi - lo);
    prof = prof.map((h) => (h > 0 ? 0.15 + 0.85 * (h - lo) / span : 0));
  }
  cache = { day, prof, theme, name };
  return cache;
}

/** Temps restant avant la prochaine piste (minuit UTC), ex. « 5H12 » ou « 12 MIN ». */
export function untilNext(now = Date.now()) {
  const left = Math.max(0, (utcDay(now) + 1) * 86400000 - now);
  const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
  return h > 0 ? `${h}H${String(m).padStart(2, '0')}` : `${m} MIN`;
}

/**
 * Panneau suspendu à une télécabine sur un câble. side = 'right' (câble depuis le coin haut-droit, arrivée par la droite)
 * ou 'left' (miroir). (x, y) = coin haut-gauche du panneau une fois arrivé ; k = avancée de l'arrivée (0 → 1),
 * t = temps (balancement). body(top, x0) dessine le contenu, l'origine étant au point d'accroche.
 */
export function drawHangingSign(ctx, { x, y, w, h, k, t, v, selected, title, side = 'right', cableTop = 6, phase = 0 }, body) {
  const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  const right = side === 'right';
  const off = (1 - ease) * (right ? v.w - x + 20 : -(x + w + 20));
  const hx = x + w / 2 + off; // point d'accroche sur le câble
  // câble : descend en pente douce vers le centre de l'écran depuis le coin du côté choisi
  const cy = (px) => cableTop + (right ? v.w - px : px) * 0.06;
  const a = right ? Math.floor(x - 40) : 0, b = right ? v.w : Math.ceil(x + w + 40);
  ctx.fillStyle = '#2a3060';
  for (let px = a; px < b; px += 2) ctx.fillRect(px, Math.round(cy(px)), 2, 1);
  ctx.fillStyle = '#7f8cc8';
  for (let px = a; px < b; px += 2) ctx.fillRect(px, Math.round(cy(px)) - 1, 2, 1);
  const hy = cy(hx);
  // balancement : plus fort pendant l'arrivée, puis léger
  const swing = Math.sin(t * 2.1 + phase) * (0.025 + (1 - ease) * 0.12);
  ctx.save();
  ctx.translate(Math.round(hx), Math.round(hy));
  ctx.rotate(swing);
  // pince et tige de la télécabine
  ctx.fillStyle = INK; ctx.fillRect(-5, -3, 10, 5); ctx.fillStyle = '#c9d0f5'; ctx.fillRect(-4, -2, 8, 3);
  const top = y - hy;
  ctx.fillStyle = INK; ctx.fillRect(-2, 1, 4, top - 1); ctx.fillStyle = '#9fb2ea'; ctx.fillRect(-1, 1, 2, top - 1);
  // cadre or (qui pulse quand l'entrée de menu correspondante est sélectionnée) + bandeau titre
  const x0 = -w / 2;
  const glow = selected ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  ctx.fillStyle = INK; ctx.fillRect(x0 - 2, top - 2, w + 4, h + 4);
  ctx.fillStyle = selected ? `rgb(${Math.round(255 - 40 * glow)},${Math.round(200 + 30 * glow)},61)` : '#ffc83d';
  ctx.fillRect(x0 - 1, top - 1, w + 2, h + 2);
  ctx.fillStyle = '#10175a'; ctx.fillRect(x0, top, w, h);
  ctx.fillStyle = '#ffc83d'; ctx.fillRect(x0, top, w, 13);
  drawText(ctx, title, 0, top + 3, { align: 'center', color: INK, shadow: null });
  body(top, x0);
  ctx.restore();
}

/** Forfait « piste du jour » (panneau de droite). */
export function drawDailyCard(ctx, { x, y, k, t, best, v, selected, cableTop = 6 }) {
  const p = dailyProfile(utcDay());
  const th = THEMES[p.theme] || THEMES.dawn;
  drawHangingSign(ctx, { x, y, w: CARD_W, h: CARD_H, k, t, v, selected, cableTop, title: 'PISTE DU JOUR' }, (top, cx0) => {
  // fenêtre : ciel du thème du jour + profil de la piste
  const wx = cx0 + 6, wy = top + 17, ww = CARD_W - 12, wh = 30;
  const sky = th.sky || ['#16206a', '#4559b8'];
  for (let i = 0; i < wh; i++) { ctx.fillStyle = sky[Math.min(sky.length - 1, Math.floor((i / wh) * sky.length))]; ctx.fillRect(wx, wy + i, ww, 1); }
  if (p.prof.length) {
    const n = p.prof.length;
    for (let i = 0; i < ww; i++) {
      // max sur la tranche de colonnes : les petits trous ne font pas disparaître le relief
      const a = Math.floor((i / ww) * n), b2 = Math.max(a + 1, Math.floor(((i + 1) / ww) * n));
      let hgt = 0; for (let j = a; j < b2; j++) hgt = Math.max(hgt, p.prof[j]);
      if (hgt <= 0) continue;
      const sh = Math.max(2, Math.round(hgt * (wh - 4)));
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(wx + i, wy + wh - sh, 1, sh);
      ctx.fillStyle = '#b9cdf5'; ctx.fillRect(wx + i, wy + wh - sh + 2, 1, Math.max(0, sh - 2));
    }
    // un petit skieur parcourt la piste en boucle
    const u = (t * 0.12) % 1, ci = Math.floor(u * n);
    let hh = 0; for (let j = Math.max(0, ci - 2); j <= Math.min(n - 1, ci + 2); j++) hh = Math.max(hh, p.prof[j]);
    const sx = wx + Math.round(u * (ww - 1)), sy = wy + wh - Math.max(2, Math.round(hh * (wh - 4)));
    ctx.fillStyle = INK; ctx.fillRect(sx - 2, sy - 5, 5, 5); ctx.fillStyle = '#7ee8ff'; ctx.fillRect(sx - 1, sy - 4, 3, 3);
    // arrivée
    ctx.fillStyle = INK; ctx.fillRect(wx + ww - 4, wy + 3, 1, 9); ctx.fillStyle = '#ff4f5e'; ctx.fillRect(wx + ww - 3, wy + 3, 3, 3);
  }
  ctx.fillStyle = INK; ctx.fillRect(wx - 1, wy - 1, ww + 2, 1); ctx.fillRect(wx - 1, wy + wh, ww + 2, 1);
  // statut
  if (best) {
    drawText(ctx, 'TON TEMPS', 0, top + 52, { align: 'center', color: '#9fb2ea' });
    drawText(ctx, formatTime(best.time), 0, top + 62, { align: 'center', color: '#ffffff' });
  } else {
    const blink = Math.sin(t * 5) > -0.2;
    drawText(ctx, 'NOUVELLE !', 0, top + 54, { align: 'center', scale: 1, color: blink ? '#ffd23f' : '#ffffff', outline: INK });
    drawText(ctx, '+40 FORFAITS', 0, top + 64, { align: 'center', color: '#ffc83d' });
  }
  drawText(ctx, `PROCHAINE : ${untilNext()}`, 0, top + 79, { align: 'center', color: '#7f8cc8' });
  });
}
