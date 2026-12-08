// Nouveaux ennemis (refonte) : comportements distincts, toujours annoncés (préavis visuel et sonore), piétinables.
//  m  marmotte      : surgit de son terrier à intervalles réguliers (terre qui vole + yeux juste avant) ; inoffensive cachée
//  c  chargeur      : patrouille, baisse la tête (« ! ») quand Kong est devant elle à sa hauteur, puis fonce et s'assomme
//  r  plongeur      : vole sur place, crie quand Kong passe dessous, puis pique sur l'endroit visé et remonte
//  u  lanceur       : immobile, lève le bras puis lance un projectile en cloche vers Kong
// L'apparence suit le monde : chamois / livreur à trottinette / ouvrier à brouette, corbeau / pigeon, bonhomme / ouvrier.
import { T } from './tilemap.js';
import { makeSprite } from '../engine/sprites.js';
import { drawText } from '../engine/font.js';

const INK = '#0a0d24';
const cache = new Map();
const sprite = (key, rows, pal) => {
  if (!cache.has(key)) cache.set(key, makeSprite(rows, { K: INK, ...pal }));
  return cache.get(key);
};
/** Variante de décor : 'mountain' (mondes 1 à 4), 'city' (Ville), 'site' (Chantier). */
export const variantOf = (lvl) => (lvl && lvl.themeName === 'city' ? 'city' : lvl && lvl.themeName === 'site' ? 'site' : 'mountain');

class Mob {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; this.active = true; this.t = Math.random() * 10; this.dead = false; this.deadT = 0; }
  get stompable() { return true; }
  get mob() { return true; }
  update(dt) { this.t += dt; }
  /** Piétinable par le dessus (même règle que les ennemis d'origine), sinon contact mortel. */
  touch(lvl, p) {
    if (this.dead || !this.harmful) return;
    if (this.stompable && p.vy > 0 && p.bottom - this.y < 8 + p.vy / 60) { this.dead = true; this.deadT = 0; lvl.stomp(this); }
    else lvl.killPlayer('enemy', this);
  }
  get harmful() { return true; }
  dying(dt) { if (!this.dead) return false; this.deadT += dt; if (this.deadT > 0.5) this.remove = true; return true; }
  drawSquash(ctx, s, flip) {
    ctx.globalAlpha = Math.max(0, 1 - this.deadT * 2);
    ctx.save();
    ctx.translate(Math.round(this.x + this.w / 2), Math.round(this.y + this.h));
    ctx.scale(flip ? -1.3 : 1.3, 0.35);
    ctx.drawImage(s, -s.width / 2, -s.height);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  /** Sol / mur à un point (monde) */
  static solid(map, x, y) { return map.solidAtPoint(x, y); }
}

// ---------------------------------------------------------------------------
// Marmotte
// ---------------------------------------------------------------------------
const MARMOT = [
  '....KKKK....',
  '...KBBBBK...',
  '..KBWBBWBK..',
  '..KBKBBKBK..',
  '..KBBNNBBK..',
  '..KBbWWbBK..',
  '.KBBBBBBBBK.',
  '.KBbbbbbbBK.',
  '.KBBBBBBBBK.',
  '..KKKKKKKK..',
];
const MARMOT_PAL = { B: '#9a6a3a', b: '#c89a6a', W: '#ffffff', N: '#2a1a10' };
const RAT_PAL = { B: '#6a6f80', b: '#9aa0b4', W: '#ffffff', N: '#ff9aa5' };

export class Marmot extends Mob {
  get kind() { return 'marmot'; }
  get sleeps() { return true; }
  constructor(tx, ty) {
    super(tx * T + 2, ty * T + 6, 12, 10);
    this.baseY = this.y; this.hole = { x: tx * T, y: (ty + 1) * T };
    // cycle : caché 1,3 s → préavis 0,45 s → dehors 0,9 s ; décalé selon la colonne
    this.cycle = 2.65; this.phase = (tx * 0.61) % this.cycle;
  }
  get c() { return (this.t + this.phase) % this.cycle; }
  get state() { const c = this.c; return c < 1.3 ? 'hidden' : c < 1.75 ? 'warn' : 'up'; }
  get harmful() { return this.state === 'up'; }
  update(dt, lvl) {
    super.update(dt);
    if (this.dying(dt)) return;
    const st = this.state;
    // hitbox : seulement quand elle est sortie
    this.y = st === 'up' ? this.baseY : this.baseY + 10;
    if (st === 'warn' && Math.random() < dt * 30) lvl.particles.spawn(this.hole.x + 8 + (Math.random() - 0.5) * 10, this.hole.y - 2, (Math.random() - 0.5) * 50, -60 - Math.random() * 50, 0.4, 2, variantOf(lvl) === 'mountain' ? '#7a5a3a' : '#8a8f9a', { g: 400 });
    if (st === 'up' && this.lastSt !== 'up') { lvl.game.audio.play('pop'); }
    this.lastSt = st;
  }
  draw(ctx, lvl) {
    const city = variantOf(lvl) !== 'mountain';
    const s = sprite(city ? 'rat' : 'marmot', MARMOT, city ? RAT_PAL : MARMOT_PAL);
    const hx = this.hole.x, hy = this.hole.y;
    // terrier (toujours visible : on sait où elle va sortir)
    ctx.fillStyle = INK; ctx.fillRect(hx + 1, hy - 3, 14, 3);
    ctx.fillStyle = city ? '#3a3f50' : '#5a3a1a'; ctx.fillRect(hx + 2, hy - 2, 12, 2);
    if (this.dead) return this.drawSquash(ctx, s, false);
    const st = this.state;
    if (st === 'hidden') return;
    if (st === 'warn') {
      // les yeux dépassent du trou
      const k = (this.c - 1.3) / 0.45;
      ctx.save(); ctx.beginPath(); ctx.rect(hx - 4, hy - 20, 24, 18); ctx.clip();
      ctx.drawImage(s, Math.round(this.x), Math.round(hy - 3 - k * 4));
      ctx.restore();
      return;
    }
    const pop = Math.min(1, (this.c - 1.75) / 0.12);
    ctx.save(); ctx.beginPath(); ctx.rect(hx - 4, hy - 30, 24, 28); ctx.clip();
    ctx.drawImage(s, Math.round(this.x), Math.round(this.y + (1 - pop) * 10));
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Chargeur
// ---------------------------------------------------------------------------
const CHAMOIS = [
  '.K..K...........',
  '.KK.KK..........',
  '..KKKK..........',
  '..KBBBK.........',
  '.KBWBBBKKKKKKK..',
  '.KBBBBBBBBBBBBK.',
  '..KKBBbbbbbbBBK.',
  '....KBBBBBBBBK..',
  '....KBK.KBK.KBK.',
  '....KBK.KBK.KBK.',
  '....KKK.KKK.KKK.',
];
const CHAMOIS_PAL = { B: '#8a5a2a', b: '#d8b080', W: '#ffffff' };
const COURIER = [
  '...KKKK.........',
  '..KRRRRK........',
  '..KRSSRKKKKKK...',
  '..KSKSSKYYYYYK..',
  '...KSSKKYYYYYK..',
  '..KBBBBKYYYYYK..',
  '.KBBBBBBKKKKKK..',
  '.KK.KBBK........',
  'KGK..KK.....KGK.',
  'KKKKKKKKKKKKKKKK',
  '.KGK........KGK.',
  '..K..........K..',
];
const COURIER_PAL = { R: '#e8455a', S: '#f0c8a0', B: '#2a6ad8', Y: '#ffc83d', G: '#9aa0b4' };
const BARROW = [
  '...KKKK.........',
  '..KYYYYK........',
  '..KSSSSK........',
  '..KSKSSK........',
  '...KSSK.........',
  '..KOOOOK..KKKKK.',
  '.KOOOOOOKKGGGGGK',
  '.KOOOOOOKKGGGGGK',
  '..KBBKBK.KKKKKK.',
  '..KBK.KBK..KWK..',
  '..KKK.KKK..KKK..',
];
const BARROW_PAL = { Y: '#ffd23f', S: '#f0c8a0', O: '#ff8a2a', B: '#3a4270', G: '#8a8f9a', W: '#dfe6f2' };

export class Charger extends Mob {
  get kind() { return 'charger'; }
  get sleeps() { return true; }
  constructor(tx, ty) {
    super(tx * T + 1, ty * T + 4, 14, 12);
    this.vx = -30; this.vy = 0; this.dir = -1; this.state = 'patrol'; this.timer = 0; this.grounded = false;
  }
  update(dt, lvl) {
    super.update(dt);
    if (this.dying(dt)) return;
    const map = lvl.map, p = lvl.player;
    const edgeAhead = (d) => !map.solidAtPoint(d > 0 ? this.x + this.w + 2 : this.x - 2, this.y + this.h + 3);
    const wallAhead = (d) => map.solidAtPoint(d > 0 ? this.x + this.w + 1 : this.x - 1, this.y + this.h - 3);
    if (this.state === 'patrol') {
      this.vx = this.dir * 30;
      if (this.grounded && (edgeAhead(this.dir) || wallAhead(this.dir))) this.dir = -this.dir;
      const dx = p.cx - (this.x + this.w / 2);
      if (!p.dead && Math.sign(dx) === this.dir && Math.abs(dx) < 130 && Math.abs(p.bottom - (this.y + this.h)) < 18) {
        this.state = 'windup'; this.timer = 0.55; this.vx = 0; lvl.game.audio.play('roar', 2.2);
      }
    } else if (this.state === 'windup') {
      this.vx = 0; this.timer -= dt;
      if (this.timer <= 0) { this.state = 'charge'; }
    } else if (this.state === 'charge') {
      this.vx = this.dir * 215;
      if (Math.random() < dt * 25) lvl.particles.spawn(this.x + this.w / 2, this.y + this.h, -this.dir * 40, -40, 0.35, 2, '#ffffff', { g: 300 });
      if (edgeAhead(this.dir) || wallAhead(this.dir)) {
        this.state = 'dazed'; this.timer = 1.1; this.vx = 0;
        if (wallAhead(this.dir)) { lvl.game.audio.play('bonk'); lvl.camera.shake(0.12); }
      }
    } else if (this.state === 'dazed') {
      this.vx = 0; this.timer -= dt;
      if (this.timer <= 0) { this.state = 'patrol'; this.dir = -this.dir; }
    }
    this.vy = Math.min(this.vy + 1500 * dt, 450);
    this.x += this.vx * dt;
    if (wallAhead(Math.sign(this.vx) || this.dir)) {
      const front = this.vx > 0 ? this.x + this.w : this.x;
      if (this.vx) this.x = this.vx > 0 ? Math.floor(front / T) * T - this.w - 0.01 : (Math.floor(front / T) + 1) * T + 0.01;
    }
    this.y += this.vy * dt;
    const ty = Math.floor((this.y + this.h) / T);
    this.grounded = false;
    if (map.solid(Math.floor((this.x + this.w / 2) / T), ty)) { this.y = ty * T - this.h; this.vy = 0; this.grounded = true; }
    if (this.y > lvl.bounds.h + 40) this.remove = true;
  }
  draw(ctx, lvl) {
    const v = variantOf(lvl);
    const s = v === 'city' ? sprite('courier', COURIER, COURIER_PAL) : v === 'site' ? sprite('barrow', BARROW, BARROW_PAL) : sprite('chamois', CHAMOIS, CHAMOIS_PAL);
    if (this.dead) return this.drawSquash(ctx, s, this.dir > 0);
    const sh = this.state === 'windup' ? Math.round(Math.sin(this.t * 60)) : 0;
    const bob = this.state === 'patrol' ? Math.round(Math.abs(Math.sin(this.t * 9))) : 0;
    ctx.save();
    ctx.translate(Math.round(this.x + this.w / 2 + sh), Math.round(this.y + this.h - bob));
    ctx.scale(this.dir > 0 ? -1 : 1, 1);
    if (this.state === 'charge') ctx.rotate(0.12);
    ctx.drawImage(s, -8, -s.height);
    ctx.restore();
    if (this.state === 'windup' && Math.sin(this.t * 25) > 0) drawText(ctx, '!', this.x + this.w / 2, this.y - 12, { align: 'center', scale: 1, color: '#ff4f5e', outline: INK });
    if (this.state === 'dazed') for (let i = 0; i < 3; i++) {
      const a = this.t * 6 + i * 2.1;
      ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(this.x + this.w / 2 + Math.cos(a) * 8), Math.round(this.y - 4 + Math.sin(a) * 2), 2, 2);
    }
  }
}

// ---------------------------------------------------------------------------
// Plongeur
// ---------------------------------------------------------------------------
const BIRD = [
  '....KKK.....',
  '...KBBBK....',
  '..KBEBBBKY..',
  'KKBBBBBBKYY.',
  'KBBBBBBBK...',
  '.KBBBBBBK...',
  '..KKKKKK....',
  '...KY.KY....',
];
const CROW_PAL = { B: '#2a2a3a', E: '#ff4f5e', Y: '#ffc83d' };
const PIGEON_PAL = { B: '#8a93b8', E: '#ff9a2a', Y: '#e0a070' };

export class Diver extends Mob {
  get kind() { return 'diver'; }
  constructor(tx, ty) {
    super(tx * T + 2, ty * T + 4, 12, 8);
    this.x0 = this.x; this.y0 = this.y; this.state = 'hover'; this.timer = 0; this.cool = 0.5 + (tx % 3) * 0.3; this.face = -1;
  }
  update(dt, lvl) {
    super.update(dt);
    if (this.dead) { this.deadT += dt; this.y += 140 * dt; if (this.deadT > 0.6) this.remove = true; return; }
    const p = lvl.player;
    this.cool = Math.max(0, this.cool - dt);
    if (this.state === 'hover') {
      this.x = this.x0 + Math.sin(this.t * 1.4) * 10; this.y = this.y0 + Math.sin(this.t * 3) * 3;
      this.face = p.cx < this.x + 6 ? -1 : 1;
      const dx = p.cx - (this.x + 6), dy = p.y - this.y;
      if (!p.dead && this.cool <= 0 && Math.abs(dx) < 60 && dy > 16 && dy < 150) { this.state = 'warn'; this.timer = 0.5; lvl.game.audio.play('caw'); }
    } else if (this.state === 'warn') {
      this.timer -= dt;
      this.target = { x: p.cx - 6, y: Math.min(p.y + 2, this.y0 + 150) };
      if (this.timer <= 0) this.state = 'dive';
    } else if (this.state === 'dive') {
      const tx = this.target.x - this.x, ty = this.target.y - this.y, d = Math.hypot(tx, ty) || 1;
      const sp = 235 * dt;
      this.face = tx < 0 ? -1 : 1;
      if (d <= sp || lvl.map.solidAtPoint(this.x + 6, this.y + this.h + 1)) { this.state = 'back'; }
      else { this.x += (tx / d) * sp; this.y += (ty / d) * sp; }
    } else if (this.state === 'back') {
      const tx = this.x0 - this.x, ty = this.y0 - this.y, d = Math.hypot(tx, ty) || 1;
      const sp = 95 * dt;
      if (d <= sp) { this.x = this.x0; this.y = this.y0; this.state = 'hover'; this.cool = 1.6; this.t = 0; }
      else { this.x += (tx / d) * sp; this.y += (ty / d) * sp; }
    }
  }
  draw(ctx, lvl) {
    const city = variantOf(lvl) !== 'mountain';
    const s = sprite(city ? 'pigeon' : 'crow', BIRD, city ? PIGEON_PAL : CROW_PAL);
    if (this.dead) return this.drawSquash(ctx, s, this.face > 0);
    const x = Math.round(this.x), y = Math.round(this.y);
    const flap = Math.sin(this.t * (this.state === 'warn' ? 40 : 16)) > 0;
    const wing = city ? '#6a7398' : '#3a3a52';
    ctx.fillStyle = INK; ctx.fillRect(x + 2, y + (flap ? -3 : 3), 7, 4);
    ctx.fillStyle = wing; ctx.fillRect(x + 3, y + (flap ? -2 : 4), 5, 2);
    ctx.save(); ctx.translate(x + 6, y); ctx.scale(this.face > 0 ? -1 : 1, 1);
    if (this.state === 'dive') ctx.rotate(-0.6);
    ctx.drawImage(s, -6, 0); ctx.restore();
    if (this.state === 'warn' && Math.sin(this.t * 25) > 0) drawText(ctx, '!', x + 6, y - 12, { align: 'center', color: '#ff4f5e', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Lanceur + projectile
// ---------------------------------------------------------------------------
const THROWER = [
  '....KKKK....',
  '...KHHHHK...',
  '..KWWWWWWK..',
  '.KWKWWWKWWK.',
  '.KWWWOOOWWK.',
  '..KWWWWWWK..',
  '.KRRRRRRRRK.',
  'KWWWWKWWWWWK',
  'KWWWWWWWWWWK',
  'KWWWWKWWWWWK',
  '.KwwWWWWwwK.',
  '..KKKKKKKK..',
];
const SNOW_PAL = { H: '#3a4270', W: '#ffffff', w: '#cfe0ff', O: '#ff8a2a', R: '#e8455a' };
const WORKER_PAL = { H: '#ffd23f', W: '#ff8a2a', w: '#c86a1a', O: '#f0c8a0', R: '#3a4270' };

export class Projectile {
  constructor(x, y, vx, vy, kind) { this.x = x; this.y = y; this.w = 6; this.h = 6; this.vx = vx; this.vy = vy; this.active = true; this.transient = true; this.t = 0; this.style = kind; }
  get kind() { return 'shot'; }
  update(dt, lvl) {
    this.t += dt;
    this.vy += 600 * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (lvl.map.solidAtPoint(this.x + 3, this.y + 3) || this.y > lvl.bounds.h + 20 || this.t > 4) {
      this.remove = true;
      lvl.particles.burst(this.x + 3, this.y + 3, 6, { color: this.style === 'brick' ? ['#c8503a', '#8a3a2a'] : this.style === 'concrete' ? ['#a8a096', '#7a7268'] : ['#ffffff', '#cfe0ff'], speed: 60, life: 0.35, g: 400 });
    }
  }
  touch(lvl) { this.remove = true; lvl.killPlayer('enemy', this); }
  draw(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y);
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 8, 8);
    const [c1, c2] = { brick: ['#c8503a', '#8a3a2a'], concrete: ['#a8a096', '#6a6258'] }[this.style] || ['#ffffff', '#cfe0ff'];
    ctx.fillStyle = c1; ctx.fillRect(x, y, 6, 6);
    ctx.fillStyle = c2; ctx.fillRect(x + 3, y + 3, 3, 3);
  }
}

export class Thrower extends Mob {
  get kind() { return 'thrower'; }
  get sleeps() { return true; }
  constructor(tx, ty) { super(tx * T + 2, ty * T + 4, 12, 12); this.cool = 1 + (tx % 4) * 0.35; this.state = 'idle'; this.timer = 0; this.face = -1; }
  update(dt, lvl) {
    super.update(dt);
    if (this.dying(dt)) return;
    const p = lvl.player;
    this.cool = Math.max(0, this.cool - dt);
    const dx = p.cx - (this.x + 6);
    this.face = dx < 0 ? -1 : 1;
    if (this.state === 'idle' && !p.dead && this.cool <= 0 && Math.abs(dx) < 150 && Math.abs(dx) > 48 && Math.abs(p.y - this.y) < 70) {
      this.state = 'windup'; this.timer = 0.55;
    } else if (this.state === 'windup') {
      this.timer -= dt;
      // jamais de tir à bout portant : Kong arrivé au contact pendant le préavis, le tir est annulé
      if (Math.abs(dx) < 40) { this.state = 'idle'; this.cool = 0.8; }
      else if (this.timer <= 0) {
        // tir en cloche haute qui retombe là où se trouvait Kong (1,1 s de vol) : qui avance n'est jamais touché,
        // qui reste planté l'est (règle lisible)
        const fl = 1.1, x0 = this.x + 6 + this.face * 6, y0 = this.y - 2;
        const vx = (p.cx - x0) / fl, vy = (p.y + 6 - y0 - 0.5 * 600 * fl * fl) / fl;
        lvl.entities.push(new Projectile(x0 - 3, y0, vx, vy, variantOf(lvl) === 'site' ? 'brick' : 'snow'));
        lvl.game.audio.play('throw');
        this.state = 'idle'; this.cool = 2.3;
      }
    }
  }
  draw(ctx, lvl) {
    const site = variantOf(lvl) !== 'mountain';
    const s = sprite(site ? 'worker' : 'snowthrower', THROWER, site ? WORKER_PAL : SNOW_PAL);
    if (this.dead) return this.drawSquash(ctx, s, this.face > 0);
    const x = Math.round(this.x), y = Math.round(this.y);
    ctx.drawImage(s, x, y);
    // bras : levé pendant le préavis (on voit qu'un tir arrive)
    const up = this.state === 'windup';
    const ax = this.face > 0 ? x + 11 : x - 3;
    ctx.fillStyle = INK; ctx.fillRect(ax, up ? y - 4 : y + 6, 4, up ? 10 : 3);
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(ax + 1, up ? y - 3 : y + 7, 2, up ? 8 : 1);
    if (up) {
      ctx.fillStyle = INK; ctx.fillRect(ax - 1, y - 9, 6, 6);
      ctx.fillStyle = site ? '#c8503a' : '#ffffff'; ctx.fillRect(ax, y - 8, 4, 4);
      if (Math.sin(this.t * 25) > 0) drawText(ctx, '!', x + 6, y - 20, { align: 'center', color: '#ff4f5e', outline: INK });
    }
  }
}

/** Caractères des nouveaux ennemis (réapparition après une chute, placement automatique dans les niveaux). */
export const MOB_CHARS = 'mcru';
export function createMob(type, tx, ty) {
  switch (type) {
    case 'm': return new Marmot(tx, ty);
    case 'c': return new Charger(tx, ty);
    case 'r': return new Diver(tx, ty);
    case 'u': return new Thrower(tx, ty);
    default: return null;
  }
}
