// Noyau : canvas responsive, boucle à pas variable, gestion des scènes, transitions, sauvegarde locale.
import { Input } from '../engine/input.js';
import { AudioEngine } from '../engine/audio.js';
import { Music } from '../engine/music.js';
import { buildSprites, buildKong, ghostPalette } from '../engine/sprites.js';
import { drawText } from '../engine/font.js';
import { panel, drawFsIcon } from './hud.js';
import { showIosFullscreenHint } from './ios-hint.js';
import { BugReporter } from './bugs.js';
import { STORY, CutsceneScene, StoryMenuScene } from './story.js';
import { STORY_ON } from './title.js';

// version du jeu (commit + date de construction), injectée par vite.config.js
export const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
import { TitleScene } from './title.js';
import { LevelScene } from './level.js';
import { getLevel, nextLevelId, LEVELS } from '../levels/index.js';
import { Progress } from './progress.js';
import { ShopScene, AchievementsScene, ChallengesScene, OptionsScene, drawIcon } from './menus.js';
import { WorldMapScene } from './worldmap.js';
import { AccountScene, LeaderboardScene, ProfileScene } from './online-menus.js';
import { BonusScene } from './bonus-menus.js';
import { EditorScene } from '../modes/editor.js';
import { Online } from '../online/service.js';
import { Replays } from '../modes/replays.js';
import { browserStorage } from '../online/local.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../online/config.js';

const SAVE_KEY = 'skingkong.save.v1';
const BASE_H = 270;
const MIN_W = 360;

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && typeof s === 'object') return { best: {}, settings: {}, totalCoins: 0, ...s };
  } catch (_) { /* stockage indisponible : on joue sans sauvegarde */ }
  return { best: {}, settings: {}, totalCoins: 0 };
}

/** Identifiant de cet appareil (porte-monnaie par appareil, voir src/online/merge.js) */
function deviceId() {
  try {
    let id = localStorage.getItem('skingkong.device');
    if (!id) { id = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('skingkong.device', id); }
    return id;
  } catch (_) { return 'local'; }
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.view = { w: 480, h: BASE_H, scale: 1, dpr: 1 };
    this.audio = new AudioEngine();
    this.input = new Input(this);
    this.sprites = buildSprites();
    this.save = loadSave();
    this.settings = { reduceFx: false, musicVol: 1, sfxVol: 0.8, ...this.save.settings };
    // v2 du son : MUSIQUE devient un volume général (100 % par défaut), dosé ensuite par écran (carte 50 %, niveaux 20 %)
    if (!this.settings.audioV2) {
      if (this.settings.musicVol === 0) this.settings.musicOn = false;
      this.settings.musicVol = 1;
      this.settings.audioV2 = true;
    }
    this.save.settings = this.settings;
    this.input.loadBindings(this.settings.bindings);
    // progression : porte-monnaie, objets, succès, défis ; série de connexion versée au lancement
    this.progress = new Progress(this.save, LEVELS, () => this.persist(), undefined, deviceId());
    this.ghosts = new Map();
    this.applyLook();
    // en ligne : serveur Supabase si configuré, sinon comptes et classements sur l'appareil
    this.online = new Online(this, { storage: browserStorage(), levels: LEVELS, url: SUPABASE_URL, key: SUPABASE_ANON_KEY });
    this.replays = new Replays(browserStorage());
    // surveillance des bugs : envois anonymes vers le serveur (voir bugs.js)
    this.bugs = new BugReporter({ send: (p) => this.online.reportBug(p), storage: browserStorage(), version: BUILD, context: () => this.bugContext() });
    setTimeout(() => this.bugs.flush().catch(() => {}), 4000);
    this.progress.login();
    this.progress.flush();
    if (this.online.user) this.online.sync();
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.online.pushNow().catch(() => {}); });
    this.flushT = 0;
    this.music = new Music(this.audio);
    this.applyVolumes();
    this.debug = false;
    this.time = 0;
    this.fps = 60; this.lastDt = 1 / 60;
    this.fade = 1; this.fadeDir = -1; this.pending = null;
    this.text = drawText;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 100));
    // arrière-plan (autre appli, onglet fermé, écran éteint) : plus aucun son, et la partie se met en pause
    // Le son est d'abord baissé en fondu (0,08 s), puis coupé : couper net fait un bruit sourd sur mobile.
    let cutT = null;
    const hide = () => {
      this.audio.setSlide(0);
      if (cutT === null && !this.audio.hidden) {
        this.audio.fadeMaster(0, 0.08);
        cutT = setTimeout(() => { cutT = null; if (document.hidden) { this.music.suspend(); this.audio.suspend(); } else this.audio.fadeMaster(this.audio.volumes.master, 0.2); }, 120);
      }
      const sc = this.scene;
      if (sc instanceof LevelScene && sc.state === 'play') { sc.state = 'paused'; sc.pauseIndex = 0; this.music.muffle(true); }
    };
    const show = () => { if (cutT !== null) { clearTimeout(cutT); cutT = null; } this.audio.resume(); this.music.resume(); };
    document.addEventListener('visibilitychange', () => (document.hidden ? hide() : show()));
    window.addEventListener('pagehide', hide);
    window.addEventListener('blur', () => { if (document.hidden) hide(); });
    window.addEventListener('focus', () => { if (!document.hidden) show(); });
    this.scene = new TitleScene(this);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(window.innerWidth * dpr);
    const ch = Math.floor(window.innerHeight * dpr);
    this.canvas.width = cw;
    this.canvas.height = ch;
    // Portrait (téléphone à la verticale) : le jeu tient dans une bande paysage MIN_W × BASE_H (la plus petite
    // mise en page prévue), placée en haut avec les commandes tactiles dessous dans les niveaux, centrée ailleurs.
    if (window.innerHeight > window.innerWidth * 1.15) {
      const scale = cw / MIN_W;
      const safe = this.safeArea();
      this.view = { w: MIN_W, h: BASE_H, scale, dpr, ox: 0, oy: 0, portrait: true, fullH: ch / scale, safeTop: safe.top * dpr / scale, safeBottom: safe.bottom * dpr / scale, sl: 0, sr: 0 };
      this.placeBand();
    } else {
      let scale = ch / BASE_H;
      let w = cw / scale;
      let h = BASE_H;
      if (w < MIN_W) { scale = cw / MIN_W; w = MIN_W; h = ch / scale; }
      // Marges gauche/droite (encoche, coins arrondis du téléphone en paysage), en unités du jeu :
      // les boutons collés aux bords (RETOUR, porte-monnaie, chrono...) sont décalés d'autant.
      const safe = this.safeArea();
      const corner = this.isPhone ? 10 : 0;
      const sl = Math.max(corner, safe.left * dpr / scale), sr = Math.max(corner, safe.right * dpr / scale);
      this.view = { w, h, scale, dpr, ox: 0, oy: 0, portrait: false, sl, sr };
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Marges de l'encoche et de la barre d'accueil (iPhone en plein écran), en pixels CSS. */
  safeArea() {
    try {
      if (!this.safeProbe) {
        const d = (this.safeProbe = document.createElement('div'));
        d.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';
        document.body.appendChild(d);
      }
      const cs = getComputedStyle(this.safeProbe);
      return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0, right: parseFloat(cs.paddingRight) || 0 };
    } catch (_) { return { top: 0, bottom: 0, left: 0, right: 0 }; }
  }

  /** Position verticale de la bande : en haut quand la scène a des commandes tactiles dessous, centrée sinon. */
  placeBand() {
    const v = this.view;
    if (!v.portrait) return;
    const pad = !!(this.scene && this.scene.usesPad);
    // hauteur fixe BASE_H : les cartes des niveaux sont dessinées pour cette hauteur (plus haut, on verrait sous la piste)
    const top = Math.max(v.safeTop + 8, Math.min(40, v.fullH * 0.05));
    const tall = !pad && !!(this.scene && this.scene.portraitTall);
    v.h = tall ? Math.round(Math.max(BASE_H, Math.min(640, v.fullH - top - v.safeBottom - 16))) : BASE_H;
    const y = pad ? top : tall ? top : (v.fullH - v.h) / 2;
    v.oy = Math.round(y * v.scale);
    v.pad = pad;
  }

  /** Portrait : fond hors de la bande, puis découpe pour que la scène ne déborde pas. */
  beginBand(ctx) {
    const v = this.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grd = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    grd.addColorStop(0, '#141e66'); grd.addColorStop(1, '#070918');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, v.oy, this.canvas.width, Math.round(v.h * v.scale)); ctx.clip();
  }

  endBand(ctx) {
    const v = this.view;
    ctx.restore();
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
    // filets lumineux au bord de la bande
    ctx.fillStyle = '#2a3a9a'; ctx.fillRect(0, -2, v.w, 2); ctx.fillRect(0, v.h, v.w, 2);
    if (v.pad && this.scene.drawPad) this.scene.drawPad(ctx, v);
    else if (v.fullH - v.h > 120) {
      const ex = this.portraitExtraH();
      if (ex && this.scene.drawPortraitExtra) this.scene.drawPortraitExtra(ctx, v, v.h + 8);
      const fb = this.fsButton();
      if (fb) {
        panel(ctx, fb.x, fb.y, fb.w, fb.h, 'rgba(255,200,61,0.18)', '#ffc83d');
        drawFsIcon(ctx, fb.x + 18, fb.y + fb.h / 2);
        drawText(ctx, 'PLEIN ECRAN', fb.x + fb.w / 2 + 10, fb.y + 9, { align: 'center', color: '#ffd23f' });
      }
      const yb = fb ? fb.y + fb.h + 22 : v.h + ex + Math.min(60, (v.fullH - v.h) / 4);
      drawText(ctx, 'ASTUCE : TOURNE TON TELEPHONE', v.w / 2, yb, { align: 'center', color: '#545e94' });
      drawText(ctx, 'POUR UN ECRAN PLUS GRAND', v.w / 2, yb + 11, { align: 'center', color: '#545e94' });
    }
  }

  toLogical(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * this.canvas.width;
    const y = ((clientY - r.top) / r.height) * this.canvas.height;
    return { x: (x - (this.view.ox || 0)) / this.view.scale, y: (y - (this.view.oy || 0)) / this.view.scale };
  }

  applyVolumes() {
    const s = this.settings;
    this.audio.volumes.music = s.musicOn === false ? 0 : s.musicVol;
    this.audio.volumes.sfx = s.sfxOn === false ? 0 : s.sfxVol;
    this.audio.applyVolumes();
  }

  persist() {
    this.save.updatedAt = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (_) { /* quota / mode privé */ }
    if (this.online) this.online.markDirty();
  }

  goto(factory) {
    if (this.pending) return;
    this.pending = factory;
    this.fadeDir = 1;
  }

  /** Applique le skin, l'accessoire, la traînée et l'effet de saut équipés. */
  applyLook() {
    const pr = this.progress;
    this.look = { skin: pr.equipped('skin'), hat: pr.equipped('hat'), trail: pr.equipped('trail'), effect: pr.equipped('effect') };
    this.sprites.kong = buildKong(this.look.skin.pal, this.look.skin.shape, this.look.skin.img);
    if (this.look.hat.id === 'none') this.look.hat = null;
    // le skin du profil (visible au classement) suit la tenue équipée
    const u = this.online && this.online.user;
    if (u && u.skin !== this.look.skin.id) this.online.updateProfile({ skin: this.look.skin.id }).catch(() => {});
  }
  /** Traînée d'une liste de couleurs : unie (une couleur par fantôme) ou rayée (toutes les bandes sur chaque fantôme). */
  trailGhost(trail, n) { return trail.stripes ? this.ghostStripes(trail.colors) : this.ghostFor(trail.colors[n % trail.colors.length]); }
  /** Fantômes rayés horizontalement (arc-en-ciel), mis en cache. */
  ghostStripes(colors) {
    const key = 'stripes:' + colors.join();
    if (this.ghosts.has(key)) return this.ghosts.get(key);
    const base = this.ghostFor('#ffffff');
    const out = {};
    for (const [name, fr] of Object.entries(base)) {
      if (!fr || !fr.getContext) { out[name] = fr; continue; }
      const c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height;
      const g = c.getContext('2d');
      g.drawImage(fr, 0, 0);
      g.globalCompositeOperation = 'source-atop'; // peint seulement sur la silhouette, sans effacer les autres bandes
      const band = fr.height / colors.length;
      colors.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, Math.floor(i * band), fr.width, Math.ceil(band)); });
      out[name] = c;
    }
    out.ski = colors[colors.length - 1]; out.skiD = colors[colors.length - 1];
    this.ghosts.set(key, out);
    return out;
  }
  /** Sprites « fantômes » d'une couleur (traînées), mis en cache. */
  ghostFor(color) {
    if (!this.ghosts.has(color)) this.ghosts.set(color, buildKong(ghostPalette(color)));
    return this.ghosts.get(color);
  }
  gotoShop() { this.goto(() => new ShopScene(this)); }
  gotoAchievements() { this.goto(() => new AchievementsScene(this)); }
  gotoChallenges() { this.goto(() => new ChallengesScene(this)); }
  gotoOptions() { this.goto(() => new OptionsScene(this)); }
  gotoBonus() { this.goto(() => new BonusScene(this)); }
  gotoEditor() { this.goto(() => new EditorScene(this)); }
  gotoAccount(opts) { this.goto(() => new AccountScene(this, opts)); }
  gotoLeaderboard() { this.goto(() => new LeaderboardScene(this)); }
  gotoProfile() { this.goto(() => new ProfileScene(this)); }

  gotoTitle() { this.goto(() => new TitleScene(this, { skipIntro: true })); }
  gotoMap(levelId) { this.goto(() => new WorldMapScene(this, { levelId })); }
  startLevel(id) { this.save.lastLevel = id; this.persist(); this.goto(() => new LevelScene(this, getLevel(id))); }
  nextLevel(id) {
    const go = () => { const n = nextLevelId(id, this.save); if (n) this.startLevel(n); else this.gotoMap(id); };
    // boss battu pour la première fois : cinématique de l'histoire avant la suite
    if (STORY_ON && STORY[id] && !(this.save.story || {})[id]) { this.goto(() => new CutsceneScene(this, id, go)); return; }
    go();
  }
  gotoStory() { this.goto(() => new StoryMenuScene(this)); }

  /** Sortie du plein écran par ÉCHAP sur les navigateurs sans Keyboard Lock (Firefox, Safari) : la partie se met en pause. */
  watchFullscreen() {
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) return;
      try { navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (_) { /* non supporté */ }
      this.pauseLevel();
    });
  }

  /** Met la partie en pause (menu pause ouvert) si un niveau est en cours. */
  pauseLevel() {
    const sc = this.scene;
    if (sc instanceof LevelScene && sc.state === 'play') { sc.state = 'paused'; sc.pauseIndex = 0; this.audio.setSlide(0); this.music.muffle(true); }
  }

  /** Le navigateur sait-il passer en plein écran ? (non sur iPhone : il faut ajouter le jeu à l'écran d'accueil) */
  get canFullscreen() {
    const d = document, el = d.documentElement;
    return !!((d.fullscreenEnabled || d.webkitFullscreenEnabled) && (el.requestFullscreen || el.webkitRequestFullscreen));
  }

  /** Téléphone ou tablette (écran tactile principal), connu dès le lancement sans attendre un toucher. */
  get isPhone() {
    if (this.input.touchMode) return true;
    try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)); } catch (_) { return false; }
  }

  /** Portrait : hauteur réservée sous la bande par la scène (ex. piste du jour sur l'écran titre), si la place le permet. */
  portraitExtraH() {
    const v = this.view, sc = this.scene;
    if (!v.portrait || v.pad || !sc || !sc.portraitExtraH) return 0;
    const h = sc.portraitExtraH(v);
    return h && v.fullH - v.h - h >= 120 ? h : 0;
  }

  /** Zone du bouton plein écran commun : sous la bande, en portrait, sur les écrans sans commandes de jeu. */
  fsButton() {
    const v = this.view;
    if (!v.showFs || !v.portrait || v.pad || v.fullH - v.h < 110) return null;
    const y = v.h + this.portraitExtraH() + Math.min(34, (v.fullH - v.h) / 6);
    return { x: v.w / 2 - 75, y, w: 150, h: 26 };
  }

  get isStandalone() {
    try { return !!(navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches); } catch (_) { return false; }
  }

  get isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  toggleFullscreen() {
    const d = document;
    if (this.isFullscreen) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    if (!this.canFullscreen) {
      // iPhone / iPad : pas de plein écran pour les pages web, seulement en « app » sur l'écran d'accueil.
      // Tuto unique (un nouveau toucher ne l'empile pas) ; la partie en cours se met en pause dessous.
      this.input.releaseAll();
      this.pauseLevel();
      showIosFullscreenHint();
      return;
    }
    this.requestFullscreen();
    // sur écran tactile, le navigateur n'accepte la demande qu'au relâchement du doigt : on réessaie à ce moment-là
    this.fsPending = true;
  }

  requestFullscreen() {
    const el = document.documentElement;
    try {
      const req = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      // Chrome / Edge : on garde ÉCHAP pour le jeu (RETOUR / PAUSE) ; maintenir ÉCHAP quitte le plein écran.
      Promise.resolve(req).then(() => { this.fsPending = false; if (navigator.keyboard && navigator.keyboard.lock) return navigator.keyboard.lock(['Escape']); }).catch(() => {});
    } catch (_) { /* refusé : on réessaiera au prochain relâchement */ }
  }

  start() {
    this.watchFullscreen();
    let last = performance.now();
    const loop = (now) => {
      // dt variable, plafonné pour éviter les sauts énormes après un onglet en arrière-plan.
      const raw = (now - last) / 1000;
      last = now;
      const dt = Math.min(Math.max(raw, 0), 1 / 20);
      this.lastDt = dt;
      if (raw > 0) this.fps += (1 / raw - this.fps) * 0.05;
      // appareil lent : après 5 s sous 40 images/s en jeu, on réduit les effets une fois (réversible dans les options)
      if (!this.settings.reduceFx && !this.settings.autoFxDone && this.scene instanceof LevelScene && this.scene.state === 'play' && !document.hidden) {
        this.slowT = this.fps < 40 ? (this.slowT || 0) + dt : 0;
        if (this.slowT > 5) {
          this.settings.reduceFx = true; this.settings.autoFxDone = true; this.persist();
          this.progress.toasts.push({ title: 'EFFETS REDUITS', sub: 'POUR UN JEU PLUS FLUIDE (OPTIONS)', icon: 'flame', t: 0 });
        }
      }
      this.time += dt;
      try { this.frame(dt); } catch (err) { this.crash(err); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** Une erreur imprévue ne fige pas le jeu : on sauvegarde, on revient au menu et on prévient. */
  crash(err) {
    console.error(err);
    try { this.bugs.capture(err, 'crash'); } catch (_) { /* jamais bloquant */ }
    const now = performance.now();
    this.crashes = (this.crashes || []).filter((t) => now - t < 3000).concat(now);
    try { this.persist(); } catch (_) { /* sauvegarde impossible */ }
    if (this.crashes.length > 3) {
      // erreurs en boucle (même au menu) : écran fixe plutôt qu'une image noire
      const ctx = this.ctx, v = this.view;
      ctx.setTransform(v.scale, 0, 0, v.scale, v.ox || 0, v.oy || 0);
      ctx.fillStyle = '#0a0d24'; ctx.fillRect(0, 0, v.w, v.h);
      drawText(ctx, 'OUPS, KONG A CHUTE HORS PISTE', v.w / 2, v.h / 2 - 16, { align: 'center', color: '#ffc83d', scale: 2 });
      drawText(ctx, 'TA PROGRESSION EST SAUVEGARDEE. RECHARGE LA PAGE (F5).', v.w / 2, v.h / 2 + 8, { align: 'center', color: '#ffffff' });
      drawText(ctx, String(err && err.message || err).toUpperCase().slice(0, 70), v.w / 2, v.h / 2 + 24, { align: 'center', color: '#7f8cc8' });
      return;
    }
    this.progress.toasts.push({ title: 'OUPS, PETIT BUG', sub: 'RETOUR AU MENU (PROGRESSION SAUVEGARDEE)', icon: 'flame', t: 0 });
    this.fade = 0; this.fadeDir = 0;
    this.scene = new TitleScene(this, { skipIntro: true });
  }

  /** Nom lisible de l'écran en cours (les noms de classes sont raccourcis dans la version en ligne). */
  sceneName(s = this.scene) {
    if (!s) return '?';
    if (s instanceof LevelScene) return `niveau ${s.data && s.data.id}${s.mode ? ' (' + (s.mode.id || 'mini-jeu') + ')' : ''}`;
    const names = [[TitleScene, 'titre'], [WorldMapScene, 'carte'], [ShopScene, 'boutique'], [AchievementsScene, 'succes'], [ChallengesScene, 'defis'], [OptionsScene, 'options'], [AccountScene, 'compte'], [LeaderboardScene, 'classements'], [ProfileScene, 'profil']];
    for (const [C, n] of names) if (C && s instanceof C) return n;
    return s.label || 'autre';
  }

  /** Situation jointe aux rapports de bug : écran, niveau, position, appareil (rien de personnel). */
  bugContext() {
    const s = this.scene, v = this.view, c = {};
    c.scene = this.sceneName(s);
    if (s instanceof LevelScene) {
      c.state = s.state; c.t = Math.round((s.time || 0) * 10) / 10; c.deaths = s.deaths;
      if (s.player) { c.x = Math.round(s.player.x); c.y = Math.round(s.player.y); }
    }
    c.device = {
      ua: navigator.userAgent.slice(0, 160),
      screen: `${innerWidth}x${innerHeight}@${Math.round((devicePixelRatio || 1) * 10) / 10}`,
      portrait: !!v.portrait, touch: !!this.input.touchMode, fs: this.isFullscreen, app: this.isStandalone,
      fps: Math.round(this.fps || 0), fx: this.settings.reduceFx ? 'reduits' : 'normaux',
    };
    c.online = this.online.mode + (this.online.user ? ' connecte' : ' invite');
    return c;
  }

  frame(dt) {
    {
      const sig = this.sceneName() + (this.scene && this.scene.state ? ' ' + this.scene.state : '');
      if (sig !== this.lastSig) { this.lastSig = sig; this.bugs.crumb(sig); }
      this.input.update();
      if (this.input.pressed.fullscreen) this.toggleFullscreen();
      this.updateFade(dt);
      this.scene.update(dt);
      // bouton plein écran sur téléphone, sauf si le jeu est déjà en plein écran ou lancé comme une appli (écran d'accueil)
      this.view.showFs = this.isPhone && !this.isFullscreen && !this.isStandalone;
      // bouton plein écran commun (sous la bande en portrait) : le toucher est consommé avant la scène
      const fb = this.fsButton();
      if (fb && this.input.tapIn(fb.x, fb.y, fb.w, fb.h)) {
        this.input.taps = this.input.taps.filter((t) => !(t.x >= fb.x && t.x <= fb.x + fb.w && t.y >= fb.y && t.y <= fb.y + fb.h));
        this.audio.play('select');
        this.toggleFullscreen();
      }
      const band = this.view.portrait;
      if (band) { this.placeBand(); this.beginBand(this.ctx); }
      this.scene.render(this.ctx);
      this.drawFade();
      if (band) this.endBand(this.ctx);
      // temps de jeu, sauvegarde régulière, notifications (succès, défis, série)
      if (this.scene instanceof LevelScene && this.scene.state === 'play') this.progress.inc('playTime', dt);
      this.flushT += dt;
      if (this.flushT > 10) { this.flushT = 0; this.progress.check(); this.progress.flush(); }
      this.online.tick(dt);
      this.drawToasts(dt);
    }
  }

  drawToasts(dt) {
    const q = this.progress.toasts;
    if (!q.length) return;
    const t0 = q[0];
    if (t0.t === 0) this.audio.play(t0.icon === 'trophy' ? 'powerup' : t0.icon === 'coin' ? 'coin' : 'checkpoint');
    t0.t += dt;
    const D = 3.2;
    const ctx = this.ctx, v = this.view;
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox || 0, v.oy || 0);
    const k = Math.min(1, t0.t / 0.25, (D - t0.t) / 0.3);
    const ease = 1 - Math.pow(1 - Math.max(0, k), 3);
    const w = Math.min(v.w - 16, Math.max(220, Math.max(t0.title.length, t0.sub.length) * 6 + 40));
    const x = v.w / 2 - w / 2, y = -30 + ease * 38;
    ctx.fillStyle = '#0a0d24'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, 28);
    ctx.fillStyle = 'rgba(14,22,80,0.96)'; ctx.fillRect(Math.round(x), Math.round(y), w, 26);
    ctx.fillStyle = '#ffc83d'; ctx.fillRect(Math.round(x), Math.round(y) + 25, Math.round(w * Math.max(0, 1 - t0.t / D)), 1);
    const shine = (t0.t * 300) % (w + 60) - 30;
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(Math.round(x + shine), Math.round(y), 12, 26);
    drawIcon(ctx, t0.icon, x + 8, y + 8);
    drawText(ctx, t0.title, x + 24, y + 5, { color: '#ffc83d' });
    drawText(ctx, t0.sub, x + 24, y + 15, { color: '#ffffff' });
    if (t0.t >= D) q.shift();
  }

  updateFade(dt) {
    if (this.fadeDir > 0) {
      this.fade = Math.min(1, this.fade + dt * 4.5);
      if (this.fade >= 1 && this.pending) {
        const f = this.pending;
        this.pending = null;
        this.audio.setSlide(0);
        this.scene = f();
        this.fadeDir = -1;
      }
    } else this.fade = Math.max(0, this.fade - dt * 3.5);
  }

  drawFade() {
    if (this.fade <= 0) return;
    const ctx = this.ctx;
    const v = this.view;
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox || 0, v.oy || 0);
    // Transition en "volets" diagonaux pixelisés
    const bands = 12;
    const bh = v.h / bands;
    ctx.fillStyle = '#0a0d24';
    for (let i = 0; i < bands; i++) {
      const k = Math.min(1, Math.max(0, this.fade * 1.6 - (i / bands) * 0.6));
      const w = (v.w + 40) * k;
      if (i % 2) ctx.fillRect(0, Math.floor(i * bh), Math.ceil(w), Math.ceil(bh) + 1);
      else ctx.fillRect(v.w - w, Math.floor(i * bh), Math.ceil(w), Math.ceil(bh) + 1);
    }
  }
}
