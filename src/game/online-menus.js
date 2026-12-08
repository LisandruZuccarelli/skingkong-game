// Écrans en ligne : compte (connexion, inscription, synchronisation), classements, profil joueur et amis.
import { drawText } from '../engine/font.js';
import { formatTime } from '../engine/util.js';
import { panel } from './hud.js';
import { MenuScene, kongFor, drawIcon } from './menus.js';
import { drawHatRows } from './catalog.js';
import { ACHIEVEMENTS } from './progress.js';
import { SCOPES, SCORE_MODES } from '../online/rules.js';
import { openForm } from '../online/form.js';
import { levelLong } from './labels.js';
import { LEVELS, WORLDS, SECRET_WORLD, isUnlocked } from '../levels/index.js';

const INK = '#0a0d24';

/** Liste d'options verticale (clavier, manette, tactile) */
function optionList(scene, items, x, y0, w, step = 15) {
  const g = scene.game, inp = g.input;
  if (!scene.busy && !inp.blocked) {
    if (inp.pressed.down) { scene.index = (scene.index + 1) % items.length; g.audio.play('move'); }
    if (inp.pressed.up && !inp.pressed.confirm) { scene.index = (scene.index + items.length - 1) % items.length; g.audio.play('move'); }
    let chosen = -1;
    if (inp.pressed.confirm || (inp.pressed.jump && !inp.held.up)) chosen = scene.index;
    items.forEach((_, i) => { if (inp.tapIn(x, y0 + i * step - 3, w, 14)) { if (i === scene.index) chosen = i; else scene.index = i; } });
    if (chosen >= 0 && items[chosen]) { g.audio.play('select'); items[chosen].act(); }
  }
  scene.index = Math.min(scene.index, items.length - 1);
}
function drawOptions(ctx, scene, items, x, y0, w, step = 15) {
  items.forEach((it, i) => {
    const y = y0 + i * step, sel = i === scene.index;
    panel(ctx, x, y - 3, w, 13, sel ? 'rgba(126,232,255,0.22)' : 'rgba(10,13,36,0.7)', sel ? '#7ee8ff' : '#2a3060');
    drawText(ctx, (sel ? '> ' : '') + it.label, x + w / 2, y, { align: 'center', color: it.color || (sel ? '#ffffff' : '#9fb2ea') });
  });
}
/** Kong avec la tenue équipée */
function drawKong(ctx, g, x, y, sc, t = 0) {
  const k = kongFor(g.save.equip.skin);
  const fr = Math.sin(t * 3) > 0.8 ? k.win : k.idle;
  const bob = Math.round(Math.sin(t * 2.5) * sc * 0.5);
  ctx.drawImage(fr, Math.round(x - 8 * sc), Math.round(y - fr.height * sc + bob), fr.width * sc, fr.height * sc);
  drawHatRows(ctx, g.look.hat, Math.round(x - 8 * sc), Math.round(y - fr.height * sc + bob), sc);
}
const modeLine = (o) => (o.online ? 'SERVEUR EN LIGNE' : 'MODE LOCAL : COMPTES ET CLASSEMENTS DE CET APPAREIL');
const modeShort = (o) => (o.online ? 'SERVEUR EN LIGNE' : 'MODE LOCAL (CET APPAREIL)');

// ---------------------------------------------------------------------------
// Compte
// ---------------------------------------------------------------------------
export class AccountScene extends MenuScene {
  constructor(game, opts = {}) {
    super(game, 'COMPTE', 'dawn'); this.index = 0; this.busy = false; this.msg = '';
    // ouvert depuis le panneau « MON COMPTE » de l'écran titre : formulaire de connexion directement
    this.openOnStart = !game.online.user && opts.open ? opts.open : null;
  }
  get online() { return this.game.online; }
  form(kind) {
    const o = this.online, g = this.game;
    const signup = kind === 'signup';
    openForm(g, signup ? {
      title: 'Creer un compte',
      intro: 'Ta progression, tes skins et tes succes te suivent sur tous tes appareils, et tes temps entrent au classement.',
      fields: [
        { name: 'pseudo', label: 'Pseudo (affiche au classement)', max: 16, auto: 'username' },
        { name: 'email', label: 'Adresse e-mail', type: 'email', max: 120, auto: 'email' },
        { name: 'password', label: 'Mot de passe (8 caracteres minimum)', type: 'password', max: 72, auto: 'new-password' },
      ],
      submit: 'Creer',
      note: o.online
        ? 'Le mot de passe est hache par le serveur ; ton e-mail n\'est jamais affiche. Ta partie actuelle rejoint ton compte.'
        : 'Mode local : le compte est enregistre sur cet appareil uniquement (mot de passe hache). Ta partie actuelle rejoint ton compte.',
      alt: { label: 'Deja un compte ? Connecte-toi', onClick: () => this.form('signin') },
      onSubmit: async (v) => { await o.signUp(v); this.msg = `BIENVENUE ${o.user.pseudo.toUpperCase()} !`; g.audio.play('powerup'); },
    } : {
      title: 'Se connecter',
      fields: [
        { name: 'login', label: o.online ? 'Adresse e-mail' : 'Pseudo ou e-mail', type: o.online ? 'email' : 'text', max: 120, auto: o.online ? 'email' : 'username' },
        { name: 'password', label: 'Mot de passe', type: 'password', max: 72, auto: 'current-password' },
      ],
      submit: 'Connexion',
      note: 'Si tu jouais en invite, ta partie rejoint ton compte (rien n\'est perdu).',
      alt: { label: 'T\'as pas encore de compte ? Cree-le !', onClick: () => this.form('signup') },
      onSubmit: async (v) => { await o.signIn(v); this.msg = `RE-BONJOUR ${o.user.pseudo.toUpperCase()} !`; g.audio.play('powerup'); },
    });
  }
  run(p) {
    this.busy = true; this.msg = 'PATIENTE...';
    p.then((m) => { this.msg = (m || this.online.status || '').toUpperCase(); })
      .catch((e) => { this.msg = String(e.message).toUpperCase(); })
      .finally(() => { this.busy = false; });
  }
  items() {
    const o = this.online, g = this.game, u = o.user;
    if (!u) return [
      { label: 'CREER UN COMPTE', act: () => this.form('signup') },
      { label: 'SE CONNECTER', act: () => this.form('signin') },
      { label: 'CONTINUER EN INVITE', act: () => this.back() },
    ];
    return [
      { label: 'SYNCHRONISER MAINTENANT', act: () => this.run(o.sync().then((ok) => (ok ? 'PROGRESSION SYNCHRONISEE' : o.status))) },
      { label: 'MON PROFIL ET MES AMIS', act: () => g.gotoProfile() },
      { label: 'CLASSEMENTS', act: () => g.gotoLeaderboard() },
      { label: 'SE DECONNECTER', act: () => this.run(o.signOut().then(() => 'DECONNECTE : TA PARTIE RESTE SUR CET APPAREIL')), color: '#ff8a9a' },
    ];
  }
  update(dt) {
    if (this.openOnStart && this.t > 0.15) { const k = this.openOnStart; this.openOnStart = null; this.form(k); }
    if (!this.baseUpdate(dt)) return;
    const v = this.game.view;
    optionList(this, this.items(), v.w / 2 + 10, this.listY(), Math.min(220, v.w / 2 - 20));
  }
  listY() { return this.game.online.user ? 96 : 120; }
  render(ctx) {
    const g = this.game, v = g.view, o = this.online, u = o.user;
    this.drawFrame(ctx, { keys: '↑/↓ : CHOISIR   SAUT/ENTREE : VALIDER   ECHAP : RETOUR', touch: 'TOUCHE UNE OPTION' });
    const lx = v.w / 4 + 4;
    drawKong(ctx, g, lx, 150, 4, this.t);
    ctx.fillStyle = 'rgba(10,13,36,0.4)'; ctx.fillRect(lx - 34, 150, 68, 4);
    const rx = v.w / 2 + 10, rw = Math.min(220, v.w / 2 - 20);
    if (u) {
      drawText(ctx, u.pseudo.toUpperCase(), lx, 168, { align: 'center', scale: 2, color: '#ffffff', outline: INK });
      if (u.estp) { panel(ctx, lx - 56, 188, 112, 13, 'rgba(255,200,61,0.2)', '#ffc83d'); drawText(ctx, 'LISTE SKINGKONG', lx, 191, { align: 'center', color: '#ffc83d' }); }
      drawText(ctx, 'CONNECTE', rx + rw / 2, 34, { align: 'center', color: '#5cff8a', outline: INK });
      drawText(ctx, modeShort(o), rx + rw / 2, 46, { align: 'center', color: '#9fb2ea', outline: INK });
      const ago = o.lastSync ? Math.max(0, Math.round((Date.now() - o.lastSync) / 60000)) : null;
      drawText(ctx, ago === null ? 'PAS ENCORE SYNCHRONISE' : ago < 1 ? 'SYNCHRONISE A L\'INSTANT' : `SYNCHRONISE IL Y A ${ago} MIN`, rx + rw / 2, 58, { align: 'center', color: '#7ee8ff', outline: INK });
      const q = o.queue().length;
      if (q) drawText(ctx, `${q} RESULTAT${q > 1 ? 'S' : ''} EN ATTENTE D'ENVOI`, rx + rw / 2, 70, { align: 'center', color: '#ffc83d', outline: INK });
    } else {
      drawText(ctx, 'INVITE', lx, 168, { align: 'center', scale: 2, color: '#cfe0ff', outline: INK });
      const lines = ['UN COMPTE, C\'EST :', '- TA PARTIE SUR TOUS TES APPAREILS', '- TES TEMPS ET TES DISTANCES AU CLASSEMENT', '- LE TAG LISTE SKINGKONG POUR LES MEMBRES'];
      lines.forEach((l, i) => drawText(ctx, l, rx, 34 + i * 11, { color: i ? '#cfe0ff' : '#ffc83d', outline: INK }));
      drawText(ctx, modeShort(o), rx + rw / 2, 96, { align: 'center', color: '#9fb2ea', outline: INK });
    }
    drawOptions(ctx, this, this.items(), rx, this.listY(), rw);
    if (this.msg) drawText(ctx, this.msg, v.w / 2, v.h - 26, { align: 'center', color: this.busy ? '#9fb2ea' : '#ffc83d', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Classements
// ---------------------------------------------------------------------------
export class LeaderboardScene extends MenuScene {
  constructor(game) {
    super(game, 'CLASSEMENTS', 'glacier');
    this.scope = 0;
    const stages = LEVELS.map((l) => l.id);
    this.levelIdx = Math.max(0, stages.indexOf(game.save.lastLevel || '1-1'));
    this.data = null; this.error = ''; this.reqId = 0;
    this.row = 0; this.holdT = 0; this.repT = 0; this.loadIn = 0;
    this.scroll = 0; this.vel = 0; this.drag = null; // défilement de la liste (pixels), élan, doigt posé
    game.input.wheel = 0;
    this.load();
  }
  get scopeId() { return SCOPES[this.scope].id; }
  load() {
    this.loadIn = 0;
    const id = ++this.reqId;
    this.data = null; this.error = '';
    this.scroll = 0; this.vel = 0; this.drag = null;
    this.game.online.board({ scope: this.scopeId, level: LEVELS[this.levelIdx].id, limit: 100 })
      .then((d) => { if (id === this.reqId) this.data = d; })
      .catch((e) => { if (id === this.reqId) this.error = String(e.message).toUpperCase(); });
  }
  /** Lignes réglables au clavier : onglet, niveau (vue PAR NIVEAU), puis la liste si elle dépasse de l'écran. */
  rows() { return ['scope', ...(this.scopeId === 'level' ? ['level'] : []), ...(this.list().max > 0 ? ['list'] : [])]; }
  /** Zone de la liste. Quand elle dépasse, la dernière ligne est réservée au joueur (affiché s'il est hors de vue). */
  list() {
    const v = this.game.view, w = Math.min(380, v.w - 16), top = 64, rowH = 13;
    const fit = Math.max(2, Math.floor((v.h - top - 34) / rowH));
    const n = this.data ? this.data.rows.length : 0, me = this.data && this.data.me;
    const over = n > fit || !!(me && !this.data.rows.some((r) => r.me));
    const shown = over && me ? fit - 1 : fit;
    return { x: v.w / 2 - w / 2, w, top, rowH, shown, h: shown * rowH, max: Math.max(0, (n - shown) * rowH) };
  }
  /** Défilement : doigt ou souris qui glisse (avec élan), molette, ↑/↓ au clavier ou à la manette. */
  scrollList(dt, keys) {
    const inp = this.game.input, L = this.list();
    const pt = inp.activePoints()[0];
    if (!pt) this.drag = null;
    else if (this.drag) {
      const dy = this.drag.y - pt.y;
      this.scroll += dy; this.drag.y = pt.y;
      if (dt > 0) this.vel = this.vel * 0.6 + (dy / dt) * 0.4;
    } else if (inp.tapIn(L.x, L.top, L.w, L.h)) { this.drag = { y: pt.y }; this.vel = 0; }
    if (!this.drag && this.vel) {
      this.scroll += this.vel * dt; this.vel *= Math.exp(-4 * dt);
      if (Math.abs(this.vel) < 5) this.vel = 0;
    }
    if (inp.wheel) { this.scroll += Math.sign(inp.wheel) * L.rowH * 3; this.vel = 0; inp.wheel = 0; }
    if (keys) { this.scroll += keys * 160 * dt; this.vel = 0; }
    const s = Math.max(0, Math.min(L.max, this.scroll));
    if (s !== this.scroll) { this.scroll = s; this.vel = 0; }
  }
  levelBox() { const v = this.game.view, w = Math.min(260, v.w - 16); return { x: v.w / 2 - w / 2, y: 46, w, h: 13, btn: 22 }; }
  update(dt) {
    if (!this.baseUpdate(dt)) return;
    const g = this.game, inp = g.input;
    const rows = this.rows();
    let changed = false, soon = false;
    // ↑/↓ : choisir la ligne ; ←/→ : changer sa valeur (dans les deux sens)
    if (inp.pressed.down && this.row < rows.length - 1) { this.row++; g.audio.play('move'); }
    // dans la liste, ↑ la remonte d'abord ; une fois en haut, il revient aux onglets
    if (inp.pressed.up && !inp.pressed.confirm && this.row > 0 && !(rows[this.row] === 'list' && this.scroll > 0)) { this.row--; g.audio.play('move'); }
    let d = inp.pressed.right ? 1 : inp.pressed.left ? -1 : 0;
    // niveau : flèche maintenue = défilement rapide
    const held = inp.held.right ? 1 : inp.held.left ? -1 : 0;
    if (rows[this.row] === 'level' && held && !d) { this.holdT += dt; if (this.holdT > 0.35) { this.repT -= dt; if (this.repT <= 0) { d = held; this.repT = 0.08; } } }
    else if (!held) { this.holdT = 0; this.repT = 0; }
    if (d) {
      const r = rows[this.row];
      if (r === 'scope' || r === 'list') { this.row = 0; this.scope = (this.scope + d + SCOPES.length) % SCOPES.length; }
      if (r === 'level') { this.stepLevel(d); soon = true; }
      changed = true;
    }
    // molette : sur le sélecteur de niveau, elle change de niveau ; ailleurs, elle fait défiler la liste
    const B = this.levelBox(), m = inp.mouse;
    if (inp.wheel && this.scopeId === 'level' && m && m.x >= B.x && m.x <= B.x + B.w && m.y >= B.y - 3 && m.y <= B.y + B.h + 3) { this.stepLevel(inp.wheel > 0 ? 1 : -1); soon = changed = true; inp.wheel = 0; }
    this.scrollList(dt, rows[this.row] === 'list' ? (inp.held.down ? 1 : 0) - (inp.held.up ? 1 : 0) : 0);
    // tactile / souris : onglets, filtres, boutons < > du niveau
    const tw = this.tabW();
    SCOPES.forEach((_, i) => { if (inp.tapIn(this.tabX() + i * tw, 26, tw - 2, 14)) { this.scope = i; this.row = 0; changed = true; } });
    if (this.scopeId === 'level') {
      const L = this.levelBox();
      if (inp.tapIn(L.x - 4, L.y - 3, L.btn + 30, L.h + 6)) { this.stepLevel(-1); this.row = 1; changed = soon = true; }
      else if (inp.tapIn(L.x + L.w - L.btn - 26, L.y - 3, L.btn + 30, L.h + 6)) { this.stepLevel(1); this.row = 1; changed = soon = true; }
    }
    if (this.row >= this.rows().length) this.row = this.rows().length - 1;
    if (changed) { g.audio.play('move'); if (soon) { this.data = null; this.error = ''; this.loadIn = 0.25; } else this.load(); }
    // défilement rapide : on attend que le niveau soit choisi avant de charger
    if (this.loadIn > 0 && (this.loadIn -= dt) <= 0) this.load();
  }
  stepLevel(d) { this.levelIdx = (this.levelIdx + d + LEVELS.length) % LEVELS.length; }
  tabW() { return Math.min(90, (this.game.view.w - 16) / SCOPES.length); }
  tabX() { return this.game.view.w / 2 - (this.tabW() * SCOPES.length) / 2; }
  render(ctx) {
    const g = this.game, v = g.view, o = g.online;
    const rowName = this.rows()[this.row];
    const what = { scope: 'CLASSEMENT', level: 'NIVEAU (MAINTENIR = RAPIDE)', list: 'CLASSEMENT' }[rowName];
    const L0 = this.list(), more = L0.max > 0;
    this.drawFrame(ctx, { keys: `↑/↓ : ${rowName === 'list' ? 'DEFILER' : 'LIGNE'}   ←/→ : ${what}   ECHAP : RETOUR`, touch: more ? 'GLISSE LA LISTE POUR LA FAIRE DEFILER' : this.scopeId === 'level' ? 'TOUCHE LES ONGLETS ET < > POUR CHANGER DE NIVEAU' : 'TOUCHE LES ONGLETS' });
    // ligne choisie au clavier : petite flèche clignotante à gauche
    if (!g.input.touchMode && Math.sin(this.t * 8) > -0.4) {
      const my = { scope: 30, level: 49, list: L0.top + 3 }[rowName];
      const mx = { scope: this.tabX(), level: this.levelBox().x, list: L0.x }[rowName] - 9;
      drawText(ctx, '>', mx, my, { color: '#ffc83d', outline: INK });
    }
    const tw = this.tabW();
    SCOPES.forEach((s, i) => {
      const x = this.tabX() + i * tw, on = i === this.scope;
      panel(ctx, x, 26, tw - 2, 14, on ? 'rgba(255,200,61,0.25)' : 'rgba(10,13,36,0.8)', on ? '#ffc83d' : '#2a3060');
      drawText(ctx, s.name, x + tw / 2 - 1, 30, { align: 'center', color: on ? '#ffd23f' : '#9fb2ea' });
    });
    const lvl = this.data ? this.data.level : (this.scopeId === 'level' ? LEVELS[this.levelIdx].id : null);
    const sub = { global: 'NIVEAUX TERMINES, PUIS SOMME DES MEILLEURS TEMPS', level: lvl ? levelLong(lvl) : '', daily: 'NIVEAU DU JOUR (PISTE GENEREE, NOUVELLE CHAQUE JOUR)', infinite: 'MODE INFINI : MEILLEURE DISTANCE' }[this.scopeId];
    if (this.scopeId === 'level') {
      // sélecteur de niveau : < NIVEAU >  (n / total)
      const L = this.levelBox(), on = rowName === 'level';
      panel(ctx, L.x, L.y, L.w, L.h, on ? 'rgba(255,200,61,0.18)' : 'rgba(10,13,36,0.75)', on ? '#ffc83d' : '#2a3060');
      panel(ctx, L.x, L.y, L.btn, L.h, 'rgba(255,200,61,0.3)', '#ffc83d');
      panel(ctx, L.x + L.w - L.btn, L.y, L.btn, L.h, 'rgba(255,200,61,0.3)', '#ffc83d');
      drawText(ctx, '<', L.x + L.btn / 2, L.y + 3, { align: 'center', color: '#ffffff' });
      drawText(ctx, '>', L.x + L.w - L.btn / 2, L.y + 3, { align: 'center', color: '#ffffff' });
      drawText(ctx, sub, v.w / 2, L.y + 3, { align: 'center', color: '#ffd23f' });
      drawText(ctx, `${this.levelIdx + 1}/${LEVELS.length}`, L.x + L.w - L.btn - 4, L.y + 3, { align: 'right', color: '#7f8cc8' });
    } else drawText(ctx, sub, v.w / 2, 49, { align: 'center', color: this.scopeId === 'global' ? '#9fb2ea' : '#ffc83d', outline: INK });
    const { x, w, top, rowH, shown, h, max } = L0;
    const center = (t, c = '#9fb2ea') => drawText(ctx, t, v.w / 2, top + 40, { align: 'center', color: c, outline: INK });
    if (!o.user) drawText(ctx, 'CONNECTE-TOI (MENU COMPTE) POUR APPARAITRE AU CLASSEMENT', v.w / 2, v.h - 24, { align: 'center', color: '#ffc83d', outline: INK });
    if (this.error) return center(this.error, '#ff8a9a');
    if (!this.data) return center('CHARGEMENT' + '.'.repeat(1 + Math.floor(this.t * 3) % 3));
    const rows = this.data.rows;
    if (!rows.length) return center('PERSONNE POUR L\'INSTANT : SOIS LE PREMIER !');
    const me = this.data.me;
    const drawRow = (r, y) => {
      const podium = ['#ffd23f', '#dfe6f2', '#e0a070'][r.rank - 1];
      panel(ctx, x, y, w, rowH - 1, r.me ? 'rgba(126,232,255,0.25)' : 'rgba(10,13,36,0.75)', r.me ? '#7ee8ff' : podium ? podium : '#2a3060');
      drawText(ctx, `${r.rank}`, x + 18, y + 3, { align: 'right', color: podium || '#9fb2ea' });
      const k = kongFor(r.skin || 'classic');
      ctx.drawImage(k.idle, 0, 0, 16, 10, x + 24, y + 1, 16, 10);
      drawText(ctx, r.pseudo.toUpperCase(), x + 44, y + 3, { color: r.me ? '#ffffff' : '#cfe0ff' });
      if (r.estp) drawText(ctx, 'SKINGKONG', x + 44 + r.pseudo.length * 6 + 6, y + 3, { color: '#ffc83d' });
      const val = this.scopeId === 'global' ? `${r.levels} NIV.   ${formatTime(r.time)}` : SCORE_MODES.includes(this.scopeId) ? `${Math.round(r.time)} M` : formatTime(r.time);
      drawText(ctx, val, x + w - 6, y + 3, { align: 'right', color: '#ffffff' });
    };
    const off = Math.round(Math.max(0, Math.min(max, this.scroll)));
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 2, top - 1, w + 4, h + 1); ctx.clip();
    for (let i = Math.floor(off / rowH); i < rows.length && i * rowH - off < h; i++) drawRow(rows[i], top + i * rowH - off);
    ctx.restore();
    // ma ligne, fixée en bas quand elle est hors de vue
    const mine = rows.findIndex((r) => r.me), my = mine * rowH - off;
    if (me && (mine < 0 || my < 0 || my + rowH > h)) drawRow(me, top + shown * rowH + 1);
    if (max > 0) {
      // barre de défilement
      const bh = Math.max(12, Math.round(h * h / (h + max)));
      ctx.fillStyle = 'rgba(10,13,36,0.75)'; ctx.fillRect(x + w + 3, top, 3, h);
      ctx.fillStyle = '#7ee8ff'; ctx.fillRect(x + w + 3, top + Math.round((h - bh) * off / max), 3, bh);
    }
    drawText(ctx, `${this.data.total} JOUEUR${this.data.total > 1 ? 'S' : ''}  -  ${modeLine(o)}`, v.w / 2, v.h - (o.user ? 24 : 35), { align: 'center', color: '#7f8cc8', outline: INK });
  }
}

// ---------------------------------------------------------------------------
// Profil joueur et amis
// ---------------------------------------------------------------------------
export class ProfileScene extends MenuScene {
  constructor(game) {
    super(game, 'PROFIL', 'night');
    this.index = 0; this.busy = false; this.msg = '';
  }
  items() {
    const o = this.game.online, g = this.game;
    if (!o.user) return [{ label: 'CREER UN COMPTE / SE CONNECTER', act: () => g.gotoAccount() }];
    return [{ label: 'CLASSEMENTS', act: () => g.gotoLeaderboard() }, { label: 'MON COMPTE', act: () => g.gotoAccount() }];
  }
  stats() {
    const g = this.game, s = g.save, st = s.stats || {};
    const stages = LEVELS.filter((l) => !l.boss);
    const done = LEVELS.filter((l) => s.best && s.best[l.id]).length;
    const stars = stages.reduce((a, l) => a + ((s.best && s.best[l.id] && s.best[l.id].stars) || []).filter(Boolean).length, 0);
    const pt = Math.floor(st.playTime || 0);
    return [
      ['NIVEAUX', `${done}/${LEVELS.length}`], ['ETOILES', `${stars}/${stages.length * 3}`],
      ['SUCCES', `${g.progress.unlockedCount}/${ACHIEVEMENTS.length}`], ['BOSS VAINCUS', `${LEVELS.filter((l) => l.boss && s.best && s.best[l.id]).length}/${LEVELS.filter((l) => l.boss).length}`],
      ['TEMPS DE JEU', `${Math.floor(pt / 3600)} H ${String(Math.floor(pt / 60) % 60).padStart(2, '0')}`], ['FORFAITS GAGNES', `${s.earned || 0}`],
      ['SAUTS', `${st.jumps || 0}`], ['CHUTES', `${st.deaths || 0}`],
      ['MONDE SECRET', `${WORLDS[SECRET_WORLD - 1].levels.filter((id) => isUnlocked(id, s)).length}/${WORLDS[SECRET_WORLD - 1].levels.length} OUVERTS`],
      ['ENNEMIS ECRASES', `${st.stomps || 0}`], ['MEILLEURE SERIE', `${st.bestStreak || 0} J`],
      ['OBJETS', `${(s.owned || []).length}`], ['VITESSE MAX', `${Math.round((st.topSpeed || 0) / 16 * 3.6)} KM/H`],
    ];
  }
  update(dt) {
    if (!this.baseUpdate(dt)) return;
    optionList(this, this.items(), this.listX(), 48, this.listW(), 14);
  }
  listX() { return this.game.view.w / 2 + 16; }
  listW() { return Math.min(200, this.game.view.w / 2 - 24); }
  render(ctx) {
    const g = this.game, v = g.view, o = g.online, u = o.user;
    this.drawFrame(ctx, { keys: '↑/↓ : CHOISIR   SAUT/ENTREE : VALIDER   ECHAP : RETOUR', touch: 'TOUCHE UNE LIGNE' });
    const lw = Math.min(250, v.w / 2 - 16), lx = v.w / 2 - 8 - lw;
    panel(ctx, lx, 28, lw, v.h - 52, 'rgba(10,13,36,0.78)', '#2a3060');
    drawKong(ctx, g, lx + 30, 74, 2, this.t);
    drawText(ctx, u ? u.pseudo.toUpperCase() : 'INVITE', lx + 54, 38, { scale: 2, color: '#ffffff' });
    drawText(ctx, u ? (u.estp ? 'LISTE SKINGKONG' : 'JOUEUR') : 'PAS DE COMPTE', lx + 54, 56, { color: u && u.estp ? '#ffc83d' : '#9fb2ea' });
    if (u) drawText(ctx, o.online ? 'COMPTE EN LIGNE' : 'COMPTE LOCAL', lx + 54, 66, { color: '#7f8cc8' });
    this.stats().forEach(([k, val], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = lx + 8 + col * (lw / 2), y = 86 + row * 22;
      drawText(ctx, k, x, y, { color: '#7f8cc8' });
      drawText(ctx, val, x, y + 9, { color: '#ffffff' });
    });
    const fx = this.listX(), fw = this.listW();
    drawText(ctx, 'ALLER A', fx + fw / 2, 32, { align: 'center', color: '#7ee8ff', outline: INK });
    drawOptions(ctx, this, this.items(), fx, 48, fw, 14);
    if (this.msg) drawText(ctx, this.msg, v.w / 2, v.h - 22, { align: 'center', color: '#ffc83d', outline: INK });
  }
}

export { drawIcon };
