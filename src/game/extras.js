// Mécaniques du lot 5 : tuyaux (salles secrètes), bloc de Gaston et monture, crochet de grue, bétonnière,
// montée des eaux. Tout est annoncé et lisible ; voir l'intégration dans src/game/level.js.
//  Q / q  tuyau d'entrée / de sortie (appariés dans l'ordre de gauche à droite, aller-retour) : ↓ dessus pour y entrer
//  Y      bloc de Gaston : on le frappe par en dessous, Gaston en sort et on peut le chevaucher
//  W      crochet de grue : plateforme qui se balance au bout d'un câble (pendule)
//  B      bétonnière : on peut se poser dessus ; elle crache du béton en cloche des deux côtés (préavis : tambour qui tremble)
import { T } from './tilemap.js';
import { drawText } from '../engine/font.js';
import { Projectile } from './mobs.js';

const INK = '#0a0d24';
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------------------------------------------------------------------------
// Tuyau
// ---------------------------------------------------------------------------
export class Pipe {
  constructor(tx, ty, exit) {
    // posé sur le sol : 2 tuiles de large, le haut à 6 px sous le haut de sa case
    this.x = tx * T - 8; this.y = ty * T + 4; this.w = 32; this.h = 12; this.dx = 0; this.dy = 0;
    this.active = true; this.solidPlatform = true; this.exit = exit; this.t = Math.random() * 6; this.other = null;
  }
  get kind() { return 'pipe'; }
  update(dt, lvl) {
    this.t += dt;
    const p = lvl.player;
    if (this.other && !lvl.warp && !p.dead && p.grounded && p.riding === this && lvl.game.input.held.down && Math.abs(p.cx - (this.x + 16)) < 10) lvl.startWarp(this, this.other);
  }
  draw(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y);
    const body = this.exit ? '#2a9a5a' : '#3ac86a', dark = this.exit ? '#1a6a3a' : '#228a4a';
    R(ctx, x + 2, y + 6, 28, 18, INK); R(ctx, x + 3, y + 7, 26, 17, body); R(ctx, x + 5, y + 7, 3, 17, '#8af0aa'); R(ctx, x + 24, y + 7, 4, 17, dark);
    R(ctx, x, y, 32, 8, INK); R(ctx, x + 1, y + 1, 30, 6, body); R(ctx, x + 3, y + 2, 3, 4, '#8af0aa'); R(ctx, x + 25, y + 2, 4, 4, dark);
    R(ctx, x + 4, y, 24, 2, '#06140c');
    // indice discret : petite flèche qui clignote au-dessus
    if (this.other && Math.sin(this.t * 3) > 0.6) drawText(ctx, '↓', x + 16, y - 10, { align: 'center', color: '#8af0aa', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Bloc de Gaston et monture
// ---------------------------------------------------------------------------
export class GastonBlock {
  constructor(tx, ty) { this.tx = tx; this.ty = ty; this.x = tx * T; this.y = ty * T; this.w = T; this.h = T; this.active = true; this.used = false; this.bump = 0; this.t = 0; this.block = true; }
  get kind() { return 'gblock'; }
  update(dt) { this.t += dt; this.bump = Math.max(0, this.bump - dt); }
  /** Kong a cogné le bloc par en dessous */
  hit(lvl) {
    if (this.used) { this.bump = 0.15; lvl.game.audio.play('bonk'); return; }
    this.used = true; this.bump = 0.2;
    lvl.game.audio.play('powerup');
    lvl.particles.burst(this.x + 8, this.y, 16, { color: ['#ffd23f', '#ffffff', '#8a5a2a'], speed: 100, angle: -Math.PI / 2, spread: 1.4, g: 300, life: 0.5, size: 2 });
    lvl.entities.push(new Mount(this.x, this.y - 14));
    lvl.banners.push({ title: 'GASTON !', sub: 'SAUTE SUR SON DOS : IL MANGE LES ENNEMIS', t: 0, dur: 2 });
  }
  draw(ctx) {
    const x = this.x, y = this.y - Math.round(Math.sin(this.bump * 20) * 3);
    R(ctx, x, y, 16, 16, INK);
    R(ctx, x + 1, y + 1, 14, 14, this.used ? '#6a5a4a' : '#c8803a');
    R(ctx, x + 1, y + 1, 14, 2, this.used ? '#8a7a6a' : '#f0b060');
    if (!this.used) {
      // tête de gorille gravée qui clignote : « il y a quelqu'un là-dedans »
      const on = Math.sin(this.t * 4) > -0.3;
      R(ctx, x + 4, y + 4, 8, 7, on ? '#3a2410' : '#5a3a1a'); R(ctx, x + 5, y + 6, 2, 2, '#ffd23f'); R(ctx, x + 9, y + 6, 2, 2, '#ffd23f');
    } else for (const [cx, cy] of [[3, 3], [11, 3], [3, 11], [11, 11]]) R(ctx, x + cx, y + cy, 2, 2, '#3a2a1a');
  }
}

/** Gaston (monture) : petit gorille brun ; libre, il trottine ; chevauché, il suit Kong et avale les ennemis. */
const GASTON_COLS = { fur: '#7a4a2a', light: '#a86a3a', face: '#e8c8a0', dark: '#4a2a14' };
export class Mount {
  constructor(x, y) { this.x = x; this.y = y; this.w = 14; this.h = 14; this.vx = 30; this.vy = -200; this.active = true; this.t = 0; this.grounded = false; this.fleeing = false; this.transient = true; }
  get kind() { return 'mount'; }
  update(dt, lvl) {
    this.t += dt;
    if (lvl.mounted === this) return;
    const map = lvl.map;
    this.vy = Math.min(this.vy + 1400 * dt, 450);
    if (this.fleeing) { this.vx = this.dir * 180; this.fleeT -= dt; if (this.fleeT <= 0) this.remove = true; }
    this.x += this.vx * dt;
    const front = this.vx > 0 ? this.x + this.w : this.x;
    if (map.solidAtPoint(front, this.y + this.h - 3)) { this.vx = -this.vx; this.x += this.vx * dt * 2; }
    else if (!this.fleeing && this.grounded && !map.solidAtPoint(this.vx > 0 ? this.x + this.w + 2 : this.x - 2, this.y + this.h + 3)) this.vx = -this.vx;
    this.y += this.vy * dt;
    const ty = Math.floor((this.y + this.h) / T);
    this.grounded = false;
    if (this.vy >= 0 && map.solid(Math.floor((this.x + this.w / 2) / T), ty)) { this.y = ty * T - this.h; this.vy = 0; this.grounded = true; }
    if (this.y > lvl.bounds.h + 40) this.remove = true;
  }
  touch(lvl, p) { if (!this.fleeing && !lvl.mounted && lvl.mountCool <= 0) lvl.mountUp(this); }
  /** dessiné sous Kong (origine = pieds de Kong) ou seul */
  static drawAt(ctx, cx, bottom, facing, t, moving, chomp) {
    const c = GASTON_COLS;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(bottom));
    ctx.scale(facing, 1);
    const step = moving ? Math.round(Math.sin(t * 18) * 2) : 0;
    // pattes
    R(ctx, -7, -5 + Math.min(0, step), 4, 5, INK); R(ctx, -6, -4 + Math.min(0, step), 2, 4, c.dark);
    R(ctx, 3, -5 + Math.min(0, -step), 4, 5, INK); R(ctx, 4, -4 + Math.min(0, -step), 2, 4, c.dark);
    // corps
    R(ctx, -9, -12, 17, 8, INK); R(ctx, -8, -11, 15, 6, c.fur); R(ctx, -6, -10, 9, 3, c.light);
    // tête à l'avant
    R(ctx, 5, -16, 9, 10, INK); R(ctx, 6, -15, 7, 8, c.fur); R(ctx, 8, -12, 5, 4, c.face);
    R(ctx, 9, -14, 1, 1, INK); R(ctx, 11, -14, 1, 1, INK);
    if (chomp) { R(ctx, 12, -10, 6, 3, INK); R(ctx, 13, -9, 5, 1, '#ff6b8a'); }
    else R(ctx, 9, -9, 3, 1, INK);
    ctx.restore();
  }
  draw(ctx) {
    if (this.fleeing && Math.floor(this.t * 12) % 2) return;
    Mount.drawAt(ctx, this.x + this.w / 2, this.y + this.h, this.vx >= 0 ? 1 : -1, this.t, true, false);
    if (!this.fleeing) drawText(ctx, 'GASTON', this.x + 7, this.y - 14, { align: 'center', color: '#ffd23f', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Crochet de grue (pendule)
// ---------------------------------------------------------------------------
export class CraneHook {
  constructor(tx, ty) {
    this.ax = tx * T + 8; this.ay = (ty - 5) * T; this.len = 5 * T + 2;
    this.w = 40; this.h = 6; this.amp = 0.55; this.period = 3.2 + (tx % 3) * 0.3; this.t = (tx * 0.37) % this.period;
    this.active = true; this.solidPlatform = true; this.dx = 0; this.dy = 0; this.place(0, true);
  }
  get kind() { return 'hook'; }
  place(dt, first) {
    const th = Math.sin((this.t / this.period) * Math.PI * 2) * this.amp;
    const nx = this.ax + Math.sin(th) * this.len - this.w / 2, ny = this.ay + Math.cos(th) * this.len;
    if (!first) { this.dx = nx - this.x; this.dy = ny - this.y; }
    this.x = nx; this.y = ny;
  }
  update(dt) { this.t += dt; this.place(dt); }
  draw(ctx) {
    const hx = this.x + this.w / 2;
    // câble depuis le bras de la grue (hors écran en haut)
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.ax, this.ay - 60); ctx.lineTo(this.ax, this.ay); ctx.lineTo(hx, this.y - 8); ctx.stroke();
    ctx.strokeStyle = '#8f97b8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(this.ax, this.ay); ctx.lineTo(hx, this.y - 8); ctx.stroke();
    R(ctx, this.ax - 4, this.ay - 3, 8, 5, INK); R(ctx, this.ax - 3, this.ay - 2, 6, 3, '#ffd23f');
    R(ctx, hx - 4, this.y - 9, 8, 6, INK); R(ctx, hx - 3, this.y - 8, 6, 4, '#ffd23f');
    // dalle de béton suspendue
    const x = Math.round(this.x), y = Math.round(this.y);
    R(ctx, x - 1, y - 1, this.w + 2, 8, INK); R(ctx, x, y, this.w, 6, '#a8a096'); R(ctx, x, y, this.w, 1, '#d8d0c6');
    for (let i = 4; i < this.w; i += 8) R(ctx, x + i, y + 2, 1, 3, '#7a7268');
  }
}

// ---------------------------------------------------------------------------
// Bétonnière
// ---------------------------------------------------------------------------
export class Mixer {
  constructor(tx, ty) {
    this.x = tx * T - 8; this.y = ty * T - 6; this.w = 32; this.h = 22; this.dx = 0; this.dy = 0;
    this.active = true; this.solidPlatform = true; this.t = 0; this.period = 3.2; this.phase = (tx * 0.43) % this.period;
  }
  get kind() { return 'mixer'; }
  get c() { return (this.t + this.phase) % this.period; }
  update(dt, lvl) {
    this.t += dt;
    const c = this.c, prev = (this.t - dt + this.phase) % this.period;
    if (prev < 2.4 && c >= 2.4 && Math.abs(lvl.player.cx - (this.x + 16)) < 260) {
      // crache deux paquets de béton en cloche, à 3 et 5 tuiles de chaque côté
      for (const d of [-1, 1]) for (const dist of [3, 5]) {
        const fl = 0.9, x0 = this.x + 16, y0 = this.y - 2;
        lvl.entities.push(new Projectile(x0 - 3, y0, (d * dist * T) / fl, (T - 0.5 * 600 * fl * fl) / fl, 'concrete'));
      }
      lvl.game.audio.play('throw', 0.7);
    }
  }
  draw(ctx) {
    const c = this.c, warn = c > 1.8 && c < 2.4;
    const sh = warn ? Math.round(Math.sin(this.t * 60)) : 0;
    const x = Math.round(this.x) + sh, y = Math.round(this.y);
    // châssis + roues
    R(ctx, x + 2, y + 16, 28, 4, INK); R(ctx, x + 3, y + 17, 26, 2, '#ff8a2a');
    for (const wx of [6, 24]) { R(ctx, x + wx - 3, y + 18, 7, 6, INK); R(ctx, x + wx - 2, y + 19, 5, 4, '#3a3f50'); }
    // tambour (rayures qui tournent)
    R(ctx, x + 4, y, 24, 16, INK); R(ctx, x + 5, y + 1, 22, 14, '#ffc83d');
    const k = Math.floor(this.t * 8) % 4;
    for (let i = 0; i < 4; i++) R(ctx, x + 6 + ((i * 6 + k * 2) % 20), y + 2, 2, 12, '#c8902a');
    R(ctx, x + 10, y - 3, 12, 4, INK); R(ctx, x + 11, y - 2, 10, 2, '#8a8f9a');
    if (warn && Math.sin(this.t * 25) > 0) drawText(ctx, '!', x + 16, y - 16, { align: 'center', color: '#ff4f5e', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Montée des eaux (niveaux verticaux) : comme l'avalanche, l'eau ne rattrape que sur une erreur.
// Elle monte lentement (plus lentement que Kong ne grimpe) ; elle accélère si Kong traîne sans progresser ;
// elle reste au plus à maxGap sous Kong (pression constante). Une chute la rapproche d'elle-même.
// ---------------------------------------------------------------------------
export class RisingWater {
  constructor(cfg, startY) {
    this.speed = cfg.speed ?? 22; this.maxGap = (cfg.gap ?? 10) * T; this.y = startY + (cfg.start ?? 6) * T;
    this.t = 0; this.best = startY; this.idle = 0; this.active = false;
  }
  reset(py) { this.y = py + 6 * T; this.best = py; this.idle = 0; }
  update(dt, lvl) {
    this.t += dt;
    const p = lvl.player;
    if (!this.active || p.dead || p.won) return;
    // traîner (pas de nouvelle hauteur atteinte depuis 2,5 s) : l'eau monte deux fois plus vite
    if (p.y < this.best - 4) { this.best = p.y; this.idle = 0; } else this.idle += dt;
    const sp = this.speed * (this.idle > 2.5 ? 2 : 1);
    this.y -= sp * dt;
    if (this.y - p.y > this.maxGap) this.y = p.y + this.maxGap;
    if (p.y + 4 > this.y) lvl.killPlayer('water');
  }
  draw(ctx, view, water) {
    if (!this.active) return;
    const top = Math.round(this.y);
    if (top > view.y + view.h) {
      // sous l'écran : alerte en bas, d'autant plus forte que l'eau est proche
      const k = Math.max(0, 1 - (top - view.y - view.h) / 160);
      ctx.fillStyle = `rgba(60,140,230,${0.2 + 0.5 * k})`; ctx.fillRect(view.x, view.y + view.h - 6, view.w, 6);
      if (Math.sin(this.t * (6 + k * 8)) > 0) drawText(ctx, '↑ L\'EAU MONTE ↑', view.x + view.w / 2, view.y + view.h - 18, { align: 'center', color: '#9fd8ff', outline: INK });
      return;
    }
    ctx.fillStyle = water[0]; ctx.fillRect(view.x, top, view.w, view.y + view.h - top + 4);
    ctx.fillStyle = water[1];
    for (let x = Math.floor(view.x); x < view.x + view.w; x += 2) ctx.fillRect(x, top + Math.round(Math.sin(x * 0.08 + this.t * 4) * 2), 2, 2);
  }
}

export const EXTRA_CHARS = 'QqYWB';
export function createExtra(type, tx, ty) {
  switch (type) {
    case 'Q': return new Pipe(tx, ty, false);
    case 'q': return new Pipe(tx, ty, true);
    case 'Y': return new GastonBlock(tx, ty);
    case 'W': return new CraneHook(tx, ty);
    case 'B': return new Mixer(tx, ty);
    default: return null;
  }
}
