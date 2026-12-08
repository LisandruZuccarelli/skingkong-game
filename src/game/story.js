// Histoire : une cinématique après chaque boss, avant le monde suivant (rejouable depuis HISTOIRE au menu titre).
// Mise en scène : dialogues tapés lettre par lettre, cadenas qui tremble puis s'ouvre (son « unlock »,
// étincelles, tremblement), révélation du monde suivant. Bouton PASSER à tout moment.
// Cinématiques vues : save.story = { '1-B': true, ... } (clé nouvelle, les anciennes sauvegardes l'ignorent).
import { drawText } from '../engine/font.js';
import { panel } from './hud.js';

const INK = '#0a0d24';

/** Fil de l'histoire. who : 'kong' (le héros, sans nom), 'gaston', 'voix' (narration). */
export const STORY = {
  '1-B': {
    title: 'CHAPITRE 1 : LA RENCONTRE',
    unlock: 2,
    lines: [
      ['voix', 'LE LEOPARD S\'ENFUIT DANS LA POUDREUSE...'],
      ['gaston', 'BEAU TRAVAIL, PETIT ! MOI C\'EST GASTON.'],
      ['gaston', 'JE CHERCHE LES FORFAITS D\'OR CACHES DANS LA STATION.'],
      ['gaston', 'A DEUX, ON IRA PLUS VITE. LA FORET T\'ATTEND !'],
      ['kong', '...'],
    ],
  },
  '2-B': {
    title: 'CHAPITRE 2 : LA CARTE',
    unlock: 3,
    lines: [
      ['voix', 'LA DAMEUSE CALE. DANS LA CABINE, UNE VIEILLE CARTE.'],
      ['gaston', 'UN FORFAIT D\'OR AU FOND DES GLACIERS ! DONNE-MOI CA.'],
      ['gaston', 'JE GARDE LA CARTE, TU OUVRES LE CHEMIN. MARCHE CONCLU ?'],
    ],
  },
  '3-B': {
    title: 'CHAPITRE 3 : LE PREMIER FORFAIT',
    unlock: 4,
    lines: [
      ['voix', 'LE DRAGON DE GLACE GARDAIT UN FORFAIT D\'OR.'],
      ['gaston', 'PARFAIT. IL M\'EN FAUT ENCORE TROIS.'],
      ['gaston', 'LA FETE DE CE SOIR CACHE LE SUIVANT. ON Y VA !'],
      ['kong', '?'],
    ],
  },
  '4-B': {
    title: 'CHAPITRE 4 : DESCENTE EN VILLE',
    unlock: 5,
    lines: [
      ['voix', 'LE DJ YETI LACHE SES PLATINES... ET UN DEUXIEME FORFAIT.'],
      ['gaston', 'LES DEUX DERNIERS SONT EN VILLE, PRES DU CHANTIER.'],
      ['gaston', 'TU VERRAS, LA-BAS, C\'EST MOI LE PATRON.'],
    ],
  },
  '5-B': {
    title: 'CHAPITRE 5 : LA TRAHISON',
    unlock: 6,
    lines: [
      ['voix', 'LA VACHE FOLLE S\'EST CALMEE. TROISIEME FORFAIT.'],
      ['gaston', 'MERCI POUR TOUT, PETIT. TU AS FAIT LE TRAVAIL.'],
      ['gaston', 'AVEC LES QUATRE FORFAITS, LA STATION SERA A MOI !'],
      ['gaston', 'RETROUVE-MOI AU CHANTIER... SI TU L\'OSES.'],
      ['kong', '!!!'],
    ],
  },
  '6-B': {
    title: 'CHAPITRE 6 : LE CHANTIER',
    unlock: 0,
    lines: [
      ['voix', 'GASTON TOMBE DANS LE BETON FRAIS. LES FORFAITS D\'OR SONT LIBRES.'],
      ['gaston', 'TU AS GAGNE... POUR CETTE FOIS.'],
      ['voix', 'LA STATION EST SAUVEE. MERCI, KONG.'],
      ['voix', 'MAIS ON RACONTE QUE GASTON CACHE UNE VRAIE FORME...'],
      ['voix', 'REUNIS TOUTES LES ETOILES POUR LA TROUVER.'],
    ],
  },
  '7-B': {
    title: 'EPILOGUE : LA VRAIE FORME',
    unlock: 0,
    lines: [
      ['voix', 'LA VRAIE FORME DE GASTON S\'EFFONDRE.'],
      ['gaston', 'D\'ACCORD, D\'ACCORD... ON FAIT LA COURSE DEMAIN ?'],
      ['kong', '!'],
      ['voix', 'FIN. MERCI D\'AVOIR JOUE A SKINGKONG !'],
    ],
  },
};
export const STORY_ORDER = ['1-B', '2-B', '3-B', '4-B', '5-B', '6-B', '7-B'];

/** Petit portrait pixel de chaque personnage. */
function portrait(ctx, who, x, y, t) {
  const R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
  R(0, 0, 28, 28, INK); R(1, 1, 26, 26, '#1c2560');
  if (who === 'gaston') {
    R(5, 7, 18, 18, INK); R(6, 8, 16, 16, '#4a3a5e'); R(8, 13, 12, 10, '#c9a48a');
    R(4, 4, 20, 5, INK); R(5, 5, 18, 3, '#ffc83d');
    R(10, 14, 2, 2, INK); R(16, 14, 2, 2, INK); R(11, 20, 6, 1, INK);
  } else if (who === 'kong') {
    R(6, 6, 16, 18, INK); R(7, 7, 14, 16, '#2b3c94'); R(7, 11, 14, 4, '#1767ff'); R(8, 12, 4, 2, '#7ee8ff'); R(16, 12, 4, 2, '#7ee8ff');
    R(9, 17, 10, 5, '#dbe8ff'); R(12, 19, 4, 1, INK);
  } else {
    // narration : flocon
    const k = Math.sin(t * 2) > 0 ? '#ffffff' : '#9fb2ea';
    R(13, 6, 2, 16, k); R(6, 13, 16, 2, k); R(9, 9, 2, 2, k); R(17, 17, 2, 2, k); R(17, 9, 2, 2, k); R(9, 17, 2, 2, k);
  }
}

export class CutsceneScene {
  /** id : boss battu ('1-B'...) ; then() : suite (monde suivant ou retour au menu). */
  constructor(game, id, then) {
    this.game = game; this.id = id; this.then = then;
    this.s = STORY[id];
    this.line = 0; this.chars = 0; this.t = 0;
    this.phase = 'talk'; this.phaseT = 0; // talk → lock → reveal → done
    this.sparks = [];
    this.done = false;
    game.save.story = { ...(game.save.story || {}), [id]: true };
    game.persist();
  }
  get skipRect() { const v = this.game.view; return { x: v.w - 62, y: 6, w: 56, h: 14 }; }
  finish() { if (this.done) return; this.done = true; this.then(); }
  update(dt) {
    const g = this.game, inp = g.input;
    this.t += dt; this.phaseT += dt; this.flashT = Math.max(0, (this.flashT || 0) - dt);
    const sk = this.skipRect;
    if (inp.pressed.pause || inp.tapIn(sk.x, sk.y, sk.w, sk.h)) { g.audio.play('select'); this.finish(); return; }
    const next = inp.pressed.jump || inp.pressed.confirm || inp.taps.length > 0;
    for (const p of this.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; p.life -= dt; }
    this.sparks = this.sparks.filter((p) => p.life > 0);
    if (this.phase === 'talk') {
      const text = this.s.lines[this.line][1];
      this.chars = Math.min(text.length, this.chars + dt * 40);
      if (Math.floor(this.chars) % 3 === 0 && this.chars < text.length && Math.floor(this.chars) !== this.lastBlip) { this.lastBlip = Math.floor(this.chars); g.audio.play('move', 1.6); }
      if (next) {
        if (this.chars < text.length) this.chars = text.length;
        else if (this.line + 1 < this.s.lines.length) { this.line++; this.chars = 0; }
        else { this.phase = this.s.unlock ? 'lock' : 'reveal'; this.phaseT = 0; }
      }
    } else if (this.phase === 'lock') {
      // le cadenas tremble de plus en plus, puis s'ouvre
      if (this.phaseT > 1.4 && !this.opened) {
        this.opened = true;
        g.audio.play('unlock');
        this.flashT = 0.25;
        const v = g.view;
        for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140; this.sparks.push({ x: v.w / 2, y: v.h / 2 - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.6 + Math.random() * 0.6, c: Math.random() < 0.5 ? '#ffc83d' : '#ffffff' }); }
      }
      if (this.phaseT > 2.4) { this.phase = 'reveal'; this.phaseT = 0; }
      if (next && this.phaseT > 0.3 && this.opened) { this.phase = 'reveal'; this.phaseT = 0; }
    } else if (this.phase === 'reveal') {
      if ((next && this.phaseT > 0.6) || this.phaseT > 4) this.finish();
    }
  }
  render(ctx) {
    const g = this.game, v = g.view;
    // fond : nuit étoilée qui s'éclaire à la révélation
    const k = this.phase === 'reveal' ? Math.min(1, this.phaseT * 2) : 0;
    ctx.fillStyle = INK; ctx.fillRect(0, 0, v.w, v.h);
    ctx.fillStyle = `rgba(23,103,255,${0.15 + 0.25 * k})`; ctx.fillRect(0, 0, v.w, v.h);
    for (let i = 0; i < 40; i++) { const sx = (i * 97) % v.w, sy = (i * 53) % (v.h - 40); ctx.fillStyle = Math.sin(this.t * 2 + i) > 0.6 ? '#ffffff' : '#545e94'; ctx.fillRect(sx, sy, 1, 1); }
    drawText(ctx, this.s.title, v.w / 2, 18, { align: 'center', color: '#ffc83d', outline: INK });
    // bouton PASSER
    const sk = this.skipRect;
    panel(ctx, sk.x, sk.y, sk.w, sk.h, 'rgba(10,13,36,0.8)', '#545e94');
    drawText(ctx, 'PASSER', sk.x + sk.w / 2, sk.y + 4, { align: 'center', color: '#9fb2ea' });
    if (this.phase === 'talk') {
      const [who, text] = this.s.lines[this.line];
      const bw = Math.min(v.w - 20, 320), bx = v.w / 2 - bw / 2, by = v.h - 78;
      panel(ctx, bx, by, bw, 62, 'rgba(14,22,80,0.95)', '#7ee8ff');
      portrait(ctx, who, bx + 8, by + 8, this.t);
      const name = who === 'gaston' ? 'GASTON' : who === 'kong' ? 'TOI' : '';
      if (name) drawText(ctx, name, bx + 44, by + 8, { color: who === 'gaston' ? '#ffc83d' : '#7ee8ff' });
      // texte coupé en lignes de la largeur de la bulle
      const shown = text.slice(0, Math.floor(this.chars));
      const max = Math.floor((bw - 54) / 6), lines = [];
      let cur = '';
      for (const w of shown.split(' ')) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
      lines.push(cur);
      lines.slice(0, 3).forEach((l, i) => drawText(ctx, l, bx + 44, by + (name ? 22 : 12) + i * 11, { color: '#ffffff' }));
      if (this.chars >= text.length && Math.sin(this.t * 6) > 0) drawText(ctx, '↓', bx + bw - 12, by + 50, { color: '#ffc83d' });
      // personnage en grand au centre
      portrait(ctx, who, v.w / 2 - 14, v.h / 2 - 60, this.t);
    } else {
      // cadenas
      const cx = v.w / 2, cy = v.h / 2 - 10;
      const shake = this.phase === 'lock' && !this.opened ? Math.sin(this.t * 50) * Math.min(3, this.phaseT * 2) : 0;
      const R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + a + shake), Math.round(cy + b), w, h); };
      if (this.phase === 'lock') {
        const lift = this.opened ? -8 : 0;
        R(-10, -22 + lift, 4, 16, INK); R(6, -22 + lift * (this.opened ? 0 : 1), 4, 16, INK); R(-10, -24 + lift, 20, 4, INK);
        R(-9, -21 + lift, 2, 14, '#9aa3b5'); R(7, -21, 2, 14, '#9aa3b5'); R(-9, -23 + lift, 18, 2, '#9aa3b5');
        R(-14, -8, 28, 24, INK); R(-13, -7, 26, 22, '#ffc83d'); R(-13, 11, 26, 4, '#c8902a'); R(-2, 0, 4, 8, INK);
      }
      if (this.phase === 'reveal') {
        const n = this.s.unlock;
        const W = n ? WORLD_NAMES[n - 1] : null;
        const a = Math.min(1, this.phaseT * 2);
        ctx.globalAlpha = a;
        if (W) {
          drawText(ctx, `MONDE ${n}`, v.w / 2, v.h / 2 - 22, { align: 'center', scale: 2, color: '#7ee8ff', outline: INK });
          drawText(ctx, W.toUpperCase(), v.w / 2, v.h / 2 + 2, { align: 'center', color: '#ffffff', outline: INK });
          drawText(ctx, 'EST OUVERT !', v.w / 2, v.h / 2 + 16, { align: 'center', color: '#ffc83d', outline: INK });
        } else drawText(ctx, this.id === '7-B' ? 'FIN' : 'A SUIVRE...', v.w / 2, v.h / 2 - 8, { align: 'center', scale: 2, color: '#ffc83d', outline: INK });
        ctx.globalAlpha = 1;
      }
      if (this.flashT > 0) { ctx.globalAlpha = this.flashT * 3; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, v.w, v.h); ctx.globalAlpha = 1; }
      for (const p of this.sparks) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
      ctx.globalAlpha = 1;
    }
  }
}

// noms sans accents (police bitmap)
const WORLD_NAMES = ["L'aube sur la station", 'La foret dans la tempete', 'Les glaciers eternels', "L'afterski sous les etoiles", 'La ville sous la neige', 'Le chantier ESTP', 'Le monde secret'];

/** Liste des cinématiques déjà vues (menu HISTOIRE). */
export class StoryMenuScene {
  constructor(game) { this.game = game; this.sel = 0; this.t = 0; }
  list() { const seen = this.game.save.story || {}; return STORY_ORDER.filter((id) => seen[id]); }
  rowY(i) { return 50 + i * 18; }
  update(dt) {
    const g = this.game, inp = g.input, L = this.list();
    this.t += dt;
    if (inp.pressed.pause) { g.audio.play('select'); g.gotoTitle(); return; }
    if (!L.length) { if (inp.pressed.jump || inp.pressed.confirm || inp.taps.length) g.gotoTitle(); return; }
    if (inp.pressed.down) { this.sel = (this.sel + 1) % L.length; g.audio.play('move'); }
    if (inp.pressed.up) { this.sel = (this.sel + L.length - 1) % L.length; g.audio.play('move'); }
    const v = g.view;
    let pick = inp.pressed.jump || inp.pressed.confirm ? this.sel : -1;
    L.forEach((_, i) => { if (inp.tapIn(v.w / 2 - 110, this.rowY(i) - 4, 220, 16)) pick = i; });
    if (inp.tapIn(6, 6, 60, 14)) { g.audio.play('select'); g.gotoTitle(); return; }
    if (pick >= 0) { g.audio.play('select'); g.goto(() => new CutsceneScene(g, L[pick], () => g.goto(() => new StoryMenuScene(g)))); }
  }
  render(ctx) {
    const v = this.game.view, L = this.list();
    ctx.fillStyle = INK; ctx.fillRect(0, 0, v.w, v.h);
    ctx.fillStyle = 'rgba(23,103,255,0.15)'; ctx.fillRect(0, 0, v.w, v.h);
    drawText(ctx, 'HISTOIRE', v.w / 2, 18, { align: 'center', scale: 2, color: '#ffc83d', outline: INK });
    drawText(ctx, '< RETOUR', 10, 10, { color: '#9fb2ea' });
    if (!L.length) { drawText(ctx, 'BATS UN BOSS POUR DEBLOQUER LE PREMIER CHAPITRE', v.w / 2, v.h / 2, { align: 'center', color: '#9fb2ea' }); return; }
    L.forEach((id, i) => {
      const y = this.rowY(i), sel = i === this.sel;
      if (sel) { ctx.fillStyle = 'rgba(126,232,255,0.18)'; ctx.fillRect(v.w / 2 - 110, y - 4, 220, 15); }
      drawText(ctx, (sel ? '> ' : '') + STORY[id].title, v.w / 2, y, { align: 'center', color: sel ? '#ffffff' : '#9fb2ea' });
    });
    const left = STORY_ORDER.length - L.length;
    if (left) drawText(ctx, `${left} CHAPITRE${left > 1 ? 'S' : ''} A DECOUVRIR`, v.w / 2, v.h - 16, { align: 'center', color: '#545e94' });
  }
}
