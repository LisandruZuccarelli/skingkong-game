// Écran titre : intro "Sking Kong présente", logo animé, Kong qui ski, cycle des 4 ambiances (aube → jour → tempête → nuit).
import { Background } from './background.js';
import { Weather } from './weather.js';
import { THEMES } from './themes.js';
import { buildLogo, drawLogo } from './logo.js';
import { drawText } from '../engine/font.js';
import { panel, drawFsIcon } from './hud.js';
import { drawHatRows, drawSled } from './catalog.js';
import { drawIcon } from './menus.js';
import { ACHIEVEMENTS } from './progress.js';
import { LEVELS, nextLevelId, isUnlocked } from '../levels/index.js';
import { drawDailyCard, drawHangingSign, CARD_W, CARD_H } from './daily-card.js';
import { startDaily } from '../modes/modes.js';
import { utcDay } from '../online/rules.js';
// Histoire (cinématiques + menu) désactivée pour l'instant : remettre à true pour la réactiver.
export const STORY_ON = false;

const CYCLE = ['dawn', 'glacier', 'storm', 'night'];

/** Coupe un texte en lignes d'au plus max caractères (sans couper les mots). */
export function wrap(text, max) {
  const out = [];
  let line = '';
  for (const w of text.split(' ')) {
    if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
  }
  if (line) out.push(line);
  return out;
}
const HOLD = 7, FADE = 1.6;
let logoCache = null;

// Logo officiel de la liste (image fournie), découpé en cercle pour supprimer le fond de la capture.
const BADGE = { cx: 186, cy: 164, r: 153 };
let badge = null;
function loadBadge() {
  if (badge) return badge;
  badge = { ready: false, canvas: null };
  const img = new Image();
  img.onload = () => {
    const d = BADGE.r * 2;
    const c = document.createElement('canvas');
    c.width = d; c.height = d;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(BADGE.r, BADGE.r, BADGE.r, 0, Math.PI * 2); g.clip();
    g.drawImage(img, BADGE.cx - BADGE.r, BADGE.cy - BADGE.r, d, d, 0, 0, d, d);
    badge.canvas = c; badge.ready = true;
  };
  img.src = './logo-skingkong.png';
  return badge;
}

export class TitleScene {
  constructor(game, { skipIntro = false } = {}) {
    this.game = game;
    this.bgs = CYCLE.map((n) => new Background(n));
    this.weathers = CYCLE.map((n) => new Weather(THEMES[n].weather, THEMES[n].wind));
    this.logo = logoCache || (logoCache = buildLogo());
    this.badge = loadBadge();
    this.cam = { x: 0, y: 160 };
    this.t = 0;
    this.phase = skipIntro ? 'main' : 'intro';
    this.mainT = 0;
    this.started = false;
    this.flakes = [];
    this.menuIndex = 0;
    this.focus = 0; // -1 : panneau de gauche, 0 : menu, 1 : piste du jour
    if (skipIntro) game.music.play('title');
  }

  cycleState() {
    const span = HOLD + FADE;
    const k = this.mainT % (span * CYCLE.length);
    const i = Math.floor(k / span);
    const local = k - i * span;
    const fade = local > HOLD ? (local - HOLD) / FADE : 0;
    return { i, next: (i + 1) % CYCLE.length, fade };
  }

  /** Avancée de la sauvegarde : niveaux terminés, étoiles, et niveau où reprendre. */
  progress() {
    const save = this.game.save;
    const best = save.best || {};
    const done = LEVELS.filter((l) => best[l.id]).length;
    const stars = LEVELS.reduce((n, l) => n + (best[l.id] ? (best[l.id].stars || []).filter(Boolean).length : 0), 0);
    // reprendre : le dernier niveau joué s'il n'est pas terminé, sinon le suivant (s'il est ouvert)
    let resume = null;
    const last = save.lastLevel && LEVELS.find((l) => l.id === save.lastLevel) ? save.lastLevel : null;
    if (last) {
      resume = last;
      if (best[last]) { const n = nextLevelId(last, save); if (n && isUnlocked(n, save)) resume = n; }
    } else if (done > 0) resume = (LEVELS.find((l) => !best[l.id] && isUnlocked(l.id, save)) || LEVELS[0]).id;
    return { done, total: LEVELS.length, stars, totalStars: LEVELS.filter((l) => !l.boss).length * 3, resume };
  }

  menuItems() {
    const g = this.game;
    const pr = this.progress();
    const P = g.progress;
    const dailyLeft = P.save.daily ? P.save.daily.list.length - P.save.daily.done.length : 0;
    // JOUER ouvre la carte sur le niveau où on en est ; « reprendre » et la piste du jour sont sur les panneaux
    return [
      { label: 'JOUER', run: () => g.gotoMap(pr.resume || undefined) },
      { label: 'BOUTIQUE', run: () => g.gotoShop() },
      { label: `SUCCES  ${P.unlockedCount}/${ACHIEVEMENTS.length}`, run: () => g.gotoAchievements() },
      { label: dailyLeft ? `DEFIS  (${dailyLeft} A FAIRE)` : 'DEFIS', run: () => g.gotoChallenges() },
      { label: 'MINI-JEUX', run: () => g.gotoBonus() },
      ...(STORY_ON ? [{ label: 'HISTOIRE', run: () => g.gotoStory() }] : []),
      { label: 'CLASSEMENTS', run: () => g.gotoLeaderboard() },
      { label: g.online.user ? `COMPTE : ${g.online.user.pseudo.toUpperCase()}` : 'COMPTE (CONNEXION)', run: () => g.gotoAccount() },
      { label: 'OPTIONS', run: () => g.gotoOptions() },
    ];
  }

  /** Meilleur temps d'aujourd'hui sur la piste du jour (null si pas encore jouée). */
  dailyBest() {
    const d = this.game.save.bonus && this.game.save.bonus.daily;
    return d && d.day === utcDay() ? d : null;
  }

  /** Position des lignes du menu (partagée entre l'affichage et le tactile). */
  menuY(i) { return 14 + this.logo.h * Math.min(2, Math.max(1, Math.floor((this.game.view.w - 20) / this.logo.w))) + 8 + i * 11; }

  menuWidth(items) { return Math.max(160, ...items.map((it) => it.label.length * 6 + 40)); }

  /** Portrait : la piste du jour se place sous la bande (hauteur réservée, lue par Game). */
  portraitExtraH() { return this.phase === 'main' ? CARD_H + 30 : 0; }
  /** Portrait : panneau de gauche et piste du jour côte à côte sous la bande (sinon la piste seule, centrée). */
  portraitLeft(v, y0) {
    const W = Math.min(150, v.w - CARD_W - 28);
    return W >= 112 ? { x: 8 + Math.round((v.w - CARD_W - 28 - W) / 2), y: y0 + 26, w: W, h: this.signHeight(this.leftSign(W)) } : null;
  }
  portraitCard(v, y0) {
    const x = this.portraitLeft(v, y0) ? v.w - 8 - CARD_W : Math.round(v.w / 2 - CARD_W / 2);
    return { x, y: y0 + 26, w: CARD_W, h: CARD_H };
  }
  drawPortraitExtra(ctx, v, y0) {
    if (this.mainT <= 1.2) return;
    const r = this.portraitCard(v, y0), items = this.menuItems();
    // un seul câble pour les deux télécabines, ~18 px au-dessus du forfait
    const cableTop = r.y - 20 - (v.w - (r.x + CARD_W / 2)) * 0.06;
    const lr = this.portraitLeft(v, y0);
    if (lr) this.drawLeftSign(ctx, v, items, lr, cableTop);
    drawDailyCard(ctx, { x: r.x, y: r.y, k: (this.mainT - 1.4) / 1.2, t: this.mainT, best: this.dailyBest(), v, selected: this.focus === 1, cableTop });
  }

  /** Panneau de gauche : s'inscrire (pas connecté) ou reprendre là où on en était (connecté). */
  leftSign(width = 104) {
    const g = this.game, pr = this.progress(), u = g.online.user;
    const max = Math.floor((width - 8) / 6);
    if (!u) {
      return {
        title: 'MON COMPTE',
        lines: wrap('APPARAIS AU CLASSEMENT ET DEFIE TES AMIS !', max).map((l) => [l, '#ffffff']),
        button: max >= 22 ? 'CONNEXION/INSCRIPTION' : 'CONNEXION',
        run: () => g.gotoAccount({ open: 'signin' }),
      };
    }
    const name = (u.pseudo || '').toUpperCase().slice(0, 12);
    if (pr.resume) {
      const lv = LEVELS.find((l) => l.id === pr.resume);
      const w = pr.resume.split('-')[0], n = pr.resume.split('-')[1];
      const where = n === 'B' ? `MONDE ${w} - BOSS` : `MONDE ${w} - NIV ${n}`;
      const title = lv ? lv.name.toUpperCase() : '';
      return { title: 'REPRENDRE', lines: [[where, '#7ee8ff'], [title.length > max ? title.slice(0, max - 1) + '.' : title, '#ffffff']], cta: "C'EST PARTI >", run: () => g.startLevel(pr.resume) };
    }
    if (pr.done === 0) return { title: `SALUT ${name} !`.slice(0, 17), lines: [['TA PREMIERE', '#ffffff'], ['DESCENTE T\'ATTEND', '#ffffff']], cta: 'COMMENCER >', run: () => g.gotoMap() };
    return { title: 'TOUT FINI !', lines: [['BATS TES TEMPS', '#ffffff'], ['ET TES AMIS', '#ffffff']], cta: 'LA CARTE >', run: () => g.gotoMap() };
  }

  /** Emplacement du panneau de gauche (au-dessus de Kong), ou null s'il n'y a pas la place. */
  leftRect(v, items) {
    const zl = (v.sl || 0) + 6, zr = v.w / 2 - this.menuWidth(items) / 2 - 8;
    const W = Math.min(150, Math.floor(zr - zl - 2));
    if (W < 112) return null;
    const H = this.signHeight(this.leftSign(W));
    const y = Math.max(this.menuY(0) - 6, 40);
    if (y + H > v.h - 34 - 50) return null; // Kong est dessous (ses sauts sont limités pour ne pas toucher le panneau)
    return { x: Math.round((zl + zr) / 2 - W / 2), y, w: W, h: H };
  }

  /** Hauteur du panneau de gauche selon son contenu. */
  signHeight(sg) { return 13 + 4 + sg.lines.length * 9 + (sg.button ? 18 : 12); }

  drawLeftSign(ctx, v, items, rect = null, cableTop = null) {
    const r = rect || this.leftRect(v, items);
    if (!r) return;
    const sg = this.leftSign(r.w);
    const sel = this.focus === -1;
    // portrait : même câble que la piste du jour (arrivée par la droite)
    const cable = cableTop === null ? { side: 'left' } : { side: 'right', cableTop };
    drawHangingSign(ctx, { ...r, k: (this.mainT - 1.7) / 1.2, t: this.mainT, v, selected: sel, title: sg.title, phase: 1.3, ...cable }, (top) => {
      sg.lines.forEach(([txt, col], i) => drawText(ctx, txt, 0, top + 17 + i * 9, { align: 'center', color: col }));
      const by = top + 17 + sg.lines.length * 9 + 2;
      if (sg.button) {
        // bouton or (pulse quand le panneau a le focus clavier)
        const bw = sg.button.length * 6 + 10, pulse = sel && Math.sin(this.mainT * 6) > 0;
        ctx.fillStyle = '#0a0d24'; ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, 14);
        ctx.fillStyle = pulse ? '#ffffff' : '#ffc83d'; ctx.fillRect(-bw / 2, by, bw, 12);
        drawText(ctx, sg.button, 0, by + 3, { align: 'center', color: '#0a0d24', shadow: null });
      } else {
        const blink = Math.sin(this.mainT * 5) > -0.2;
        drawText(ctx, sg.cta, 0, by + 1, { align: 'center', color: blink ? '#ffd23f' : '#ffffff', outline: '#0a0d24' });
      }
    });
  }

  /** Emplacement du forfait « piste du jour » à droite du menu, ou null s'il n'y a pas la place. */
  dailyRect(v, items) {
    const zl = v.w / 2 + this.menuWidth(items) / 2 + 8, zr = v.w - (v.sr || 0) - 6;
    if (zr - zl < CARD_W + 4) return null;
    const y = Math.max(this.menuY(0) - 4, 40);
    if (y + CARD_H > v.h - 28) return null;
    return { x: Math.round((zl + zr) / 2 - CARD_W / 2), y, w: CARD_W, h: CARD_H };
  }

  fsRect(v) { return { x: v.w - 98 - (v.sr || 0), y: v.h - 22, w: 92, h: 16 }; }

  update(dt) {
    const g = this.game;
    const inp = g.input;
    this.t += dt;
    if (inp.pressed.debug) g.debug = !g.debug;
    const pressed = inp.pressed.jump || inp.pressed.confirm || inp.taps.length > 0;
    if (this.phase === 'intro') {
      if (this.t > 2.6 || (pressed && this.t > 0.2)) {
        this.phase = 'main'; this.mainT = 0;
        g.music.play('title');
        return;
      }
      return;
    }
    this.mainT += dt;
    this.cam.x += 34 * dt;
    const { i, next, fade } = this.cycleState();
    this.bgs[i].update(dt); this.bgs[next].update(dt);
    const wi = fade > 0.5 ? next : i;
    this.weathers[wi].update(dt, this.cam, g.view);
    if (this.mainT <= 0.5 || this.started) return;
    // téléphone en paysage : bouton plein écran en bas à droite
    const v = g.view;
    if (v.showFs && !v.portrait) {
      const r = this.fsRect(v);
      if (inp.tapIn(r.x, r.y, r.w, r.h)) { g.audio.play('select'); g.toggleFullscreen(); inp.taps = []; return; }
    }
    const items = this.menuItems();
    const dr = this.dailyRect(v, items);
    const pr0 = v.portrait && g.portraitExtraH() ? this.portraitCard(v, v.h + 8) : null;
    if (pr0 && this.mainT > 2 && inp.tapIn(pr0.x, pr0.y - 6, pr0.w, pr0.h + 6)) { this.started = true; g.audio.unlock(); g.audio.play('select'); startDaily(g); return; }
    const lr = this.leftRect(v, items);
    const plr = pr0 ? this.portraitLeft(v, v.h + 8) : null;
    for (const rr of [lr, plr]) {
      if (rr && this.mainT > 2.3 && inp.tapIn(rr.x, rr.y - 6, rr.w, rr.h + 6)) { this.started = true; g.audio.unlock(); g.audio.play('select'); this.leftSign(rr.w).run(); return; }
    }
    if (dr && this.mainT > 2 && inp.tapIn(dr.x, dr.y - 6, dr.w, dr.h + 6)) { this.started = true; g.audio.unlock(); g.audio.play('select'); startDaily(g); return; }
    // ←/→ : passer du menu aux panneaux (gauche : compte / reprendre, droite : piste du jour), clavier et manette
    const hasL = !!(lr || plr), hasR = !!(dr || pr0);
    if (inp.pressed.left && this.focus > -1 && (this.focus === 1 || hasL)) { this.focus = this.focus === 1 ? 0 : -1; g.audio.unlock(); g.audio.play('move'); }
    if (inp.pressed.right && this.focus < 1 && (this.focus === -1 || hasR)) { this.focus = this.focus === -1 ? 0 : 1; g.audio.unlock(); g.audio.play('move'); }
    if ((this.focus === -1 && !hasL) || (this.focus === 1 && !hasR)) this.focus = 0;
    // ↑ est aussi une touche de saut : il sert ici à naviguer, pas à valider
    if (inp.pressed.down) { this.focus = 0; this.menuIndex = (this.menuIndex + 1) % items.length; g.audio.unlock(); g.audio.play('move'); }
    if (inp.pressed.up && !inp.pressed.confirm) { this.focus = 0; this.menuIndex = (this.menuIndex + items.length - 1) % items.length; g.audio.unlock(); g.audio.play('move'); }
    const validate = inp.pressed.confirm || (inp.pressed.jump && !inp.pressed.up && !inp.held.up);
    if (validate && this.focus !== 0) {
      this.started = true; g.audio.unlock(); g.audio.play('select');
      if (this.focus === 1) startDaily(g); else this.leftSign((lr || plr).w).run();
      return;
    }
    let chosen = -1;
    if (validate) chosen = this.menuIndex;
    for (const tap of inp.taps) items.forEach((it, i) => { if (Math.abs(tap.y - this.menuY(i) - 3) < 5.5 && Math.abs(tap.x - g.view.w / 2) < 100) chosen = i; });
    if (chosen >= 0) {
      this.started = true;
      g.audio.unlock(); g.audio.play('select');
      items[chosen].run();
    }
  }

  render(ctx) {
    const g = this.game;
    const v = g.view;
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox || 0, v.oy || 0);
    ctx.imageSmoothingEnabled = false;

    if (this.phase === 'intro') {
      ctx.fillStyle = '#05060f';
      ctx.fillRect(0, 0, v.w, v.h);
      const a = Math.min(1, this.t / 0.5) * Math.min(1, Math.max(0, (2.5 - this.t) / 0.5));
      const a2 = Math.min(1, Math.max(0, (this.t - 0.6) / 0.4)) * Math.min(1, Math.max(0, (2.5 - this.t) / 0.5));
      if (this.badge.ready) {
        const size = Math.min(v.h * 0.62, v.w * 0.6);
        const pop = Math.min(1, this.t / 0.6);
        const k = 1 + Math.sin(pop * Math.PI) * 0.06 + (1 - pop) * -0.25;
        const bs = size * k;
        const cx = v.w / 2, cy = v.h / 2 - 18;
        ctx.globalAlpha = a * 0.5;
        ctx.globalCompositeOperation = 'lighter';
        const grd = ctx.createRadialGradient(cx, cy, bs * 0.4, cx, cy, bs * 0.75);
        grd.addColorStop(0, 'rgba(90,170,255,0.5)'); grd.addColorStop(1, 'rgba(90,170,255,0)');
        ctx.fillStyle = grd; ctx.fillRect(cx - bs, cy - bs, bs * 2, bs * 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.badge.canvas, cx - bs / 2, cy - bs / 2, bs, bs);
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 1;
        drawText(ctx, 'PRESENTE', v.w / 2, cy + size / 2 + 10, { align: 'center', scale: 2, color: '#cfe0ff', alpha: a2 });
      } else {
        drawText(ctx, 'SKING KONG', v.w / 2, v.h / 2 - 20, { align: 'center', scale: 3, color: '#7ee8ff', alpha: a, shadow: '#1767ff' });
        drawText(ctx, 'PRESENTE', v.w / 2, v.h / 2 + 10, { align: 'center', color: '#cfe0ff', alpha: a2 });
      }
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        const x = (i * 83 + this.t * 20 * (1 + (i % 3))) % v.w;
        const y = (i * 47 + this.t * 30 * (1 + (i % 2))) % v.h;
        ctx.globalAlpha = 0.3 * a;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      ctx.globalAlpha = 1;
      return;
    }

    const { i, next, fade } = this.cycleState();
    this.bgs[i].draw(ctx, this.cam, v);
    if (fade > 0) { ctx.globalAlpha = fade; this.bgs[next].draw(ctx, this.cam, v); ctx.globalAlpha = 1; }

    // Piste au premier plan
    const night = CYCLE[fade > 0.5 ? next : i] === 'night';
    ctx.fillStyle = night ? '#c9d0f5' : '#eef6ff';
    ctx.fillRect(0, v.h - 34, v.w, 34);
    ctx.fillStyle = night ? '#8f97d8' : '#b9cdf5';
    for (let x = 0; x < v.w; x += 2) ctx.fillRect(x, v.h - 34 + Math.round(Math.sin((x + this.cam.x * 2) * 0.05) * 1.5), 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, v.h - 35, v.w, 1);

    // Logo : chute avec rebond puis flottement
    const L = this.logo;
    const ls = Math.min(2, Math.max(1, Math.floor((v.w - 20) / L.w)));
    const drop = Math.min(1, this.mainT / 0.7);
    const bounce = drop < 1 ? -120 * Math.pow(1 - drop, 2) : Math.sin((this.mainT - 0.7) * 10) * 6 * Math.exp(-(this.mainT - 0.7) * 4);
    const float = Math.sin(this.mainT * 1.6) * 2;
    // la piste du jour arrive en télécabine à droite du menu (dessinée avant le logo : le câble passe derrière)
    const items0 = this.menuItems(), dr = this.mainT > 1.2 ? this.dailyRect(v, items0) : null;
    if (this.mainT > 1.2) this.drawLeftSign(ctx, v, items0);
    if (dr) drawDailyCard(ctx, { x: dr.x, y: dr.y, k: (this.mainT - 1.4) / 1.2, t: this.mainT, best: this.dailyBest(), v, selected: this.focus === 1 });
    drawLogo(ctx, L, v.w / 2 - (L.w * ls) / 2, 14 + bounce + float, ls, this.mainT);

    const items = this.menuItems();
    const pr = this.progress();
    if (this.mainT > 1.2) {
      // menu principal
      const mw = this.menuWidth(items), my0 = this.menuY(0) - 5;
      panel(ctx, v.w / 2 - mw / 2, my0, mw, items.length * 11 + 7, 'rgba(10,13,36,0.55)', '#2a3060');
      items.forEach((it, i) => {
        const sel = i === this.menuIndex && !this.focus;
        const pulse = Math.sin(this.mainT * 5) > 0;
        const bob = sel ? Math.round(Math.sin(this.mainT * 8)) : 0;
        drawText(ctx, (sel ? '> ' : '') + it.label + (sel ? ' <' : ''), v.w / 2 + bob, this.menuY(i), { align: 'center', color: sel ? (pulse ? '#ffffff' : '#7ee8ff') : it.color || '#9fb2ea', outline: '#0a0d24' });
      });

      // bas d'écran : avancée, porte-monnaie, plein écran
      const by = v.h - 24;
      const txt = pr.done > 0 ? `NIVEAUX ${pr.done}/${pr.total}   ETOILES ${pr.stars}/${pr.totalStars}` : 'BIENVENUE A LA STATION !';
      const wtxt = String(g.progress.wallet);
      const pw = txt.length * 6 + 30 + wtxt.length * 6 + 24;
      panel(ctx, v.w / 2 - pw / 2, by, pw, 16, 'rgba(10,13,36,0.82)', '#7ee8ff');
      drawText(ctx, txt, v.w / 2 - pw / 2 + 8, by + 4, { color: '#ffffff' });
      drawIcon(ctx, 'coin', v.w / 2 + pw / 2 - 18 - wtxt.length * 6, by + 3);
      drawText(ctx, wtxt, v.w / 2 + pw / 2 - 6, by + 4, { align: 'right', color: '#ffc83d' });
      if (!g.isPhone) drawText(ctx, 'F : PLEIN ECRAN', v.w - 6, v.h - 10, { align: 'right', color: '#ffd23f', outline: '#0a0d24', alpha: 0.8 });
      else if (v.showFs && !v.portrait) {
        // téléphone en paysage : bouton à toucher (en portrait, le bouton est sous la bande)
        const r = this.fsRect(v);
        panel(ctx, r.x, r.y, r.w, r.h, 'rgba(10,13,36,0.82)', '#ffc83d');
        drawFsIcon(ctx, r.x + 12, r.y + r.h / 2, '#ffd23f');
        drawText(ctx, 'PLEIN ECRAN', r.x + 24, r.y + 4, { color: '#ffd23f' });
      }
    }
    // Kong arrive en skiant puis glisse au centre
    const k = g.sprites.kong;
    const enter = Math.min(1, this.mainT / 1.1);
    const ease = 1 - Math.pow(1 - enter, 3);
    // Kong se range à gauche du menu et passe un peu devant son cadre (effet de profondeur),
    // sans jamais recouvrir le texte des lignes à sa hauteur (sauts compris)
    const itemsK = this.menuItems(), mwK = this.menuWidth(itemsK), mL = v.w / 2 - mwK / 2;
    let textL = Infinity;
    itemsK.forEach((it, i) => {
      const y = this.menuY(i);
      if (y + 8 < v.h - 34 - 72) return;
      const tw = (it.label.length + (i === this.menuIndex ? 4 : 0)) * 6;
      textL = Math.min(textL, v.w / 2 - tw / 2 - 2);
    });
    const bodyR = Math.min(mL + 22, textL - 6); // bord droit du corps (sprite de 48 px centré)
    const kxT = Math.max(60, Math.min(v.w / 2, bodyR - 24));
    const kx = -60 + (kxT + 60) * ease;
    // petits sauts, limités pour ne pas toucher le panneau suspendu au-dessus
    const lrK = !v.portrait && this.mainT > 1.2 ? this.leftRect(v, itemsK) : null;
    const hopMax = lrK ? Math.max(0, Math.min(18, v.h - 34 - 48 - (lrK.y + lrK.h + 4))) : 18;
    const hop = enter < 1 ? 0 : Math.max(0, Math.sin((this.mainT - 1.1) * 2.2)) * (Math.sin((this.mainT - 1.1) * 0.55) > 0.7 ? hopMax : 0);
    const ky = v.h - 34 - hop;
    const frame = hop > 2 ? k.jump : enter < 1 ? (Math.floor(this.mainT * 10) % 2 ? k.run1 : k.run2) : k.idle;
    const sc = 3;
    ctx.save();
    ctx.translate(Math.round(kx), Math.round(ky));
    if (g.look.skin.sled) { ctx.save(); ctx.scale(sc, sc); drawSled(ctx, 1, k.ski, k.skiD, this.mainT, 120); ctx.restore(); } else {
      ctx.fillStyle = '#0a0d24'; ctx.fillRect(-13 * sc, -2 * sc, 26 * sc, 3 * sc); ctx.fillRect(10 * sc, -5 * sc, 4 * sc, 4 * sc);
      ctx.fillStyle = k.ski; ctx.fillRect(-12 * sc, -2 * sc, 24 * sc, 1 * sc); ctx.fillRect(11 * sc, -4 * sc, 2 * sc, 2 * sc);
      ctx.fillStyle = k.skiD; ctx.fillRect(-12 * sc, -1 * sc, 24 * sc, 1 * sc);
    }
    ctx.drawImage(frame, -8 * sc, -(frame.height + 1) * sc, frame.width * sc, frame.height * sc);
    drawHatRows(ctx, g.look.hat, -8 * sc, -(frame.height + 1) * sc, sc);
    if (Math.sin(this.mainT * 1.3) > 0.97) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-3 * sc, -(frame.height - 3) * sc, sc, sc); ctx.fillRect(3 * sc, -(frame.height - 3) * sc, sc, sc); }
    ctx.restore();
    if (hop < 2 && Math.random() < 0.7) this.flakes.push({ x: kx - 34, y: ky - 4, vx: -60 - Math.random() * 90, vy: -30 - Math.random() * 70, t: 0 });
    ctx.fillStyle = '#ffffff';
    for (const f of this.flakes) {
      f.t += g.lastDt; f.x += f.vx * g.lastDt; f.y += f.vy * g.lastDt; f.vy += 300 * g.lastDt;
      ctx.globalAlpha = Math.max(0, 1 - f.t * 2);
      ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
    }
    ctx.globalAlpha = 1;
    this.flakes = this.flakes.filter((f) => f.t < 0.5);

    const wi = fade > 0.5 ? next : i;
    this.weathers[wi].draw(ctx, v, g.settings.reduceFx);
    drawText(ctx, THEMES[CYCLE[wi]].label, 6, v.h - 10, { color: '#ffffff', alpha: 0.5, shadow: null });
  }
}
