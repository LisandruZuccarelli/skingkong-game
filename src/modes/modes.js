// Mini-jeux : chaque mode est un objet branché sur LevelScene (opts.mode) qui personnalise
// l'arrivée, les chutes, l'affichage et la navigation. Voir les hooks dans src/game/level.js.
import { LevelScene } from '../game/level.js';
import { LEVELS, getLevel } from '../levels/index.js';
import { generateLevel } from './generator.js';
import { utcDay } from '../online/rules.js';
import { THEME_ORDER } from '../game/themes.js';
import { drawText } from '../engine/font.js';
import { formatTime } from '../engine/util.js';
import { panel } from '../game/hud.js';
import { levelLong } from '../game/labels.js';

const T = 16;
const bonus = (g) => (g.save.bonus = g.save.bonus || {});
const hudBox = (ctx, v, lines, y = 50) => {
  const w = Math.max(...lines.map(([t]) => t.length)) * 6 + 16;
  const sr = v.sr || 0;
  panel(ctx, v.w - w - 6 - sr, y, w, lines.length * 10 + 6, 'rgba(10,13,36,0.8)', '#7ee8ff');
  lines.forEach(([t, c], i) => drawText(ctx, t, v.w - 14 - sr, y + 4 + i * 10, { align: 'right', color: c || '#ffffff' }));
};
const start = (g, data, mode) => g.goto(() => new LevelScene(g, data, { mode }));

// ---------------------------------------------------------------------------
// Infini : piste générée sans fin, fuir l'avalanche. Règle (refonte) : l'avalanche va toujours moins vite
// que Kong (110 → 135 px/s contre 150 en course) ; elle ne rattrape que sur des erreurs, qui réduisent la
// distance de sécurité (coup d'un ennemi ou d'un piège, chute dans un trou, mur percuté) ; une course propre
// la reconstitue. Difficulté en crescendo à partir de 550 m (densité d'ennemis, pièges, plateformes).
// ---------------------------------------------------------------------------
export const INF = { runSpeed: 150, minSpeed: 110, maxSpeed: 135, maxGap: 320, hit: 110, fall: 170, wall: 45, crescendo: 550 };
/** Vitesse de l'avalanche à une distance donnée (m) : toujours < course de Kong. */
export const avalancheSpeed = (m) => Math.min(INF.maxSpeed, INF.minSpeed + m / 40);
export function infiniteLevel(seed) {
  const gen = generateLevel({ seed, length: 4000, checkpoints: 0, finish: false, maxCoins: Infinity, ramp: INF.crescendo, hard: true, hardFrom: INF.crescendo, crescendoFrom: INF.crescendo });
  return {
    id: 'INF', label: 'INFINI', name: 'Fuis l\'avalanche !', theme: THEME_ORDER[seed % THEME_ORDER.length],
    height: gen.height, parTime: 9999, endless: true, chunks: gen.chunks, signs: [], avalanche: { speed: INF.minSpeed, lag: INF.maxGap, accel: 0 },
  };
}
export function startInfinite(g, seed = (Date.now() >>> 0) % 100000) { start(g, infiniteLevel(seed), infiniteMode(g, seed)); }
/** Sonde de test : niveau + mode Infini sans changer de scène. */
export const infiniteFor = (g, seed) => ({ data: infiniteLevel(seed), mode: infiniteMode(g, seed) });
function infiniteMode(g, seed) {
  let x0 = 0;
  const dist = (lvl) => Math.max(0, Math.floor((lvl.player.cx - x0) / T));
  const error = (lvl, px, label) => {
    const p = lvl.player, a = lvl.avalanche;
    if (a && a.active) a.penalty(px, p.cx);
    lvl.errors = (lvl.errors || 0) + 1;
    lvl.flashNow('#ff4f5e', 0.35);
    lvl.camera.shake(0.3);
    g.audio.play('bonk'); g.audio.play('crumble');
    lvl.popup(p.cx, p.y - 10, `${label} -${Math.round(px / T)} M`, '#ff8a9a');
    lvl.errorMsgT = 1.4; lvl.errorMsg = `${label} : L'AVALANCHE SE RAPPROCHE !`;
  };
  return {
    id: 'infinite', ghostKey: null, exitLabel: 'MINI-JEUX',
    setup(lvl) {
      x0 = lvl.player.cx; lvl.maxDist = 0; lvl.errors = 0; lvl.safe = { x: lvl.player.x, y: lvl.player.y };
      if (lvl.avalanche) { lvl.avalanche.maxSpeed = INF.minSpeed; lvl.avalanche.maxGap = INF.maxGap; }
    },
    update(lvl, dt) {
      const p = lvl.player;
      if (p.dead || lvl.over) return;
      lvl.maxDist = Math.max(lvl.maxDist, dist(lvl));
      if (lvl.errorMsgT > 0) lvl.errorMsgT -= dt;
      const a = lvl.avalanche;
      if (a) { a.speed = avalancheSpeed(lvl.maxDist); a.maxSpeed = a.speed; }
      // dernier sol sûr (retour après une chute) : posé, hors glace friable, hors pente
      lvl.safeT = (lvl.safeT || 0) - dt;
      if (p.grounded && !p.riding && p.groundChar === '#' && lvl.safeT <= 0) { lvl.safe = { x: p.x, y: p.y }; lvl.safeT = 0.2; }
      // mur percuté en pleine course : petite erreur
      lvl.wallCool = Math.max(0, (lvl.wallCool || 0) - dt);
      if (p.grounded && (lvl.prevVx || 0) > 120 && Math.abs(p.vx) < 5 && g.input.held.right && lvl.wallCool <= 0) { error(lvl, INF.wall, 'MUR'); lvl.wallCool = 1.2; }
      lvl.prevVx = p.vx;
    },
    /** Coups et chutes = erreurs (l'avalanche se rapproche) ; seule l'avalanche met fin à la course. */
    intercept(lvl, cause) {
      if (cause === 'avalanche' || lvl.over) return false;
      const p = lvl.player;
      if (cause === 'fall' || cause === 'water') {
        error(lvl, INF.fall, 'CHUTE');
        p.x = lvl.safe.x; p.y = lvl.safe.y; p.vx = 0; p.vy = 0; p.riding = null;
        lvl.invulnT = 1.2; lvl.camera.fast = 0.2;
        lvl.particles.burst(p.cx, p.y + 7, 10, { color: ['#ffffff', '#eef6ff'], speed: 70, life: 0.4, size: 2, drag: 4 });
        return true;
      }
      if (lvl.invulnT > 0) return true;
      error(lvl, INF.hit, { enemy: 'TOUCHE', spike: 'PICS', laser: 'LASER', icicle: 'STALACTITE' }[cause] || 'AIE');
      p.vy = -260; p.vx = -p.facing * 120; p.grounded = false;
      lvl.invulnT = 1.2; lvl.stunT = 0.45;
      return true;
    },
    onDeath(lvl, cause) {
      const d = lvl.maxDist;
      const pr = g.progress;
      const b = bonus(g);
      const record = !lvl.assisted && d > (b.infinite || 0);
      if (record) b.infinite = d;
      const reward = lvl.coins + Math.floor(d / 25);
      pr.earn(reward);
      pr.max('bestDistance', d);
      pr.inc('infiniteRuns');
      pr.check(); pr.flush();
      g.persist();
      const why = cause === 'avalanche' ? `RATTRAPE APRES ${lvl.errors} ERREUR${lvl.errors > 1 ? 'S' : ''}` : 'CHUTE !';
      // classement INFINI : meilleure distance (en ligne si connecté)
      const on = g.online;
      let online = null;
      if (lvl.assisted) online = { msg: 'MODE ASSISTE : HORS CLASSEMENT' };
      else if (on && !on.user) online = { msg: 'CONNECTE-TOI POUR LE CLASSEMENT INFINI' };
      else if (on && !g.probe && d > 0) {
        online = { msg: 'ENVOI AU CLASSEMENT INFINI...' };
        on.submitScore({ mode: 'infinite', score: d, time: lvl.time }).then((r) => {
          if (lvl.results) lvl.results.online = r.error ? { msg: r.error.toUpperCase() } : { msg: `CLASSEMENT INFINI : ${r.rank}${r.rank === 1 ? 'ER' : 'E'} SUR ${r.of}` };
        });
      }
      lvl.endRun({
        online,
        title: record ? 'NOUVEAU RECORD !' : 'FIN DE LA COURSE',
        titleColor: record ? '#ffd23f' : '#ff8a9a',
        lines: [[why, '#ff8a9a'], [`${d} M`, '#ffffff', 3], ['', null], [`RECORD : ${b.infinite} M`, '#9fb2ea'], [`TEMPS ${formatTime(lvl.time)}   FORFAITS ${lvl.coins}`, '#cfe0ff'], [`+${reward} FORFAITS`, '#ffc83d']],
        prompt: 'SAUT / R : NOUVELLE COURSE   ECHAP : MINI-JEUX',
      });
    },
    hud(ctx, lvl, v) {
      const sr = v.sr || 0;
      hudBox(ctx, v, [[`${lvl.maxDist || 0} M`, '#ffd23f'], [`RECORD ${bonus(g).infinite || 0} M`, '#9fb2ea']]);
      // jauge de distance de sécurité : verte = loin, rouge = l'avalanche est sur toi
      const a = lvl.avalanche;
      if (a && a.active) {
        const k = Math.max(0, Math.min(1, (lvl.player.cx - a.x) / INF.maxGap));
        const w = 90, x = v.w - w - 6 - sr, y = 78;
        panel(ctx, x, y, w, 16, 'rgba(10,13,36,0.8)', a.hitT > 0 && Math.sin(lvl.game.time * 30) > 0 ? '#ff4f5e' : '#7ee8ff');
        ctx.fillStyle = k > 0.5 ? '#5cff8a' : k > 0.25 ? '#ffc83d' : '#ff4f5e';
        ctx.fillRect(x + 3, y + 10, Math.round((w - 6) * k), 3);
        drawText(ctx, 'AVALANCHE', x + w / 2, y + 2, { align: 'center', color: '#cfe0ff' });
      }
      if (lvl.errorMsgT > 0 && Math.sin(lvl.game.time * 14) > -0.3) drawText(ctx, lvl.errorMsg, v.w / 2, 64, { align: 'center', color: '#ff8a9a', outline: '#0a0d24' });
    },
    next() { startInfinite(g); },
    restart() { startInfinite(g); return false; },
    exit() { g.gotoBonus(); },
  };
}

// ---------------------------------------------------------------------------
// Défi : un niveau déjà terminé avec des contraintes, récompense multipliée
// ---------------------------------------------------------------------------
export const MODS = [
  { id: 'onelife', name: 'UNE SEULE VIE', desc: 'La moindre chute met fin au defi.' },
  { id: 'nodouble', name: 'SANS DOUBLE SAUT', desc: 'Le double saut est desactive.' },
  { id: 'dark', name: 'NUIT NOIRE', desc: 'On n\'y voit presque rien.' },
  { id: 'turbo', name: 'TURBO', desc: 'Tout va 30 % plus vite.' },
];
export const challengeReward = (mods, coins = 0) => Math.round(coins * (1 + mods.length * 0.5) + 40 * mods.length);

export function startChallenge(g, levelId, mods) { start(g, getLevel(levelId), challengeMode(g, levelId, mods)); }
function challengeMode(g, levelId, mods) {
  const has = (m) => mods.includes(m);
  const key = levelId + ':' + mods.slice().sort().join('+');
  const fail = (lvl) => {
    g.progress.flush();
    lvl.endRun({ title: 'DEFI RATE', titleColor: '#ff8a9a', lines: [['UNE SEULE VIE : TU ES TOMBE !', '#ff8a9a'], ['', null], [mods.map((m) => MODS.find((x) => x.id === m).name).join(' + '), '#9fb2ea']], prompt: 'SAUT / R : REESSAYER   ECHAP : MINI-JEUX' });
  };
  return {
    id: 'challenge', ghostKey: null, exitLabel: 'MINI-JEUX', speed: has('turbo') ? 1.3 : 0, mods,
    setup(lvl) {
      lvl.banners[0].title = 'DEFI : ' + levelLong(levelId);
      lvl.banners[0].sub = mods.map((m) => MODS.find((x) => x.id === m).name).join(' + ') || 'SANS CONTRAINTE';
      if (has('nodouble')) lvl.player.canDouble = false;
      if (has('dark')) lvl.darkAmount = 0.9;
    },
    onDeath(lvl) { if (has('onelife')) fail(lvl); },
    next(lvl) { if (lvl.over) startChallenge(g, levelId, mods); else g.gotoBonus(); },
    onWin(lvl) {
      const pr = g.progress;
      const reward = challengeReward(mods, lvl.coins);
      pr.earn(reward);
      pr.inc('challengeWins'); pr.max('challengeMax', mods.length);
      const b = (bonus(g).challenges = bonus(g).challenges || {});
      const record = !lvl.assisted && (!b[key] || lvl.time < b[key]);
      if (record) b[key] = lvl.time;
      pr.check(); pr.flush();
      lvl.results = { custom: true, rating: 0, title: 'DEFI REUSSI !', lines: [[formatTime(lvl.time), '#ffffff', 2], [record ? 'MEILLEUR TEMPS POUR CE DEFI !' : `MEILLEUR TEMPS : ${formatTime(b[key])}`, record ? '#ffd23f' : '#9fb2ea'], ['', null], [mods.map((m) => MODS.find((x) => x.id === m).name).join(' + ') || 'SANS CONTRAINTE', '#7ee8ff'], [`CHUTES ${lvl.deaths}   FORFAITS ${lvl.coins}`, '#cfe0ff'], [`+${reward} FORFAITS`, '#ffc83d']], prompt: 'SAUT : MINI-JEUX   R : REJOUER' };
    },
    restart() { startChallenge(g, levelId, mods); return false; },
    exit() { g.gotoBonus(); },
  };
}

// ---------------------------------------------------------------------------
// Niveau du jour : piste générée, la même pour tout le monde, classement du jour
// ---------------------------------------------------------------------------
/** Réglages du générateur pour le niveau du jour (exportés pour les tests de faisabilité). */
export const dailyOpts = (day) => ({ seed: day * 7919 + 13, length: 240, checkpoints: 120, maxCheckpoints: 1, finish: true, maxCoins: 80, ramp: 160, base: 0.55, hard: true });
export function dailyLevel(day) {
  // niveau du jour exigeant : difficulté de base 0,55, segments difficiles et nouveaux ennemis, un seul drapeau au milieu
  const gen = generateLevel(dailyOpts(day));
  const d = new Date(day * 86400000);
  const date = `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
  return { id: 'DAY', label: 'NIVEAU DU JOUR', name: `Piste du ${date}`, theme: THEME_ORDER[day % THEME_ORDER.length], height: gen.height, parTime: Math.round(gen.width / 6), chunks: gen.chunks, signs: [], coins: gen.coins };
}
export function startDaily(g) { const day = utcDay(); start(g, dailyLevel(day), dailyMode(g, day)); }
function dailyMode(g, day) {
  return {
    id: 'daily', ghostKey: 'DAY-' + day, exitLabel: 'MINI-JEUX',
    hud(ctx, lvl, v) { const b = (bonus(g).daily || {}); if (b.day === day) hudBox(ctx, v, [[`MEILLEUR ${formatTime(b.time)}`, '#9fb2ea']]); },
    onWin(lvl) {
      const pr = g.progress;
      const b = bonus(g);
      const first = !b.daily || b.daily.day !== day;
      const record = lvl.timeValid && (first || lvl.time < b.daily.time);
      if (record) b.daily = { day, time: lvl.time };
      const reward = lvl.coins + (first ? 40 : 0);
      pr.earn(reward);
      if (first) pr.inc('dailyWins');
      pr.check(); pr.flush();
      lvl.results = { custom: true, rating: 0, title: record ? 'MEILLEUR TEMPS DU JOUR !' : 'ARRIVEE !', lines: [[formatTime(lvl.time), '#ffffff', 2], [b.daily && b.daily.day === day ? `TON MEILLEUR AUJOURD'HUI : ${formatTime(b.daily.time)}` : 'TEMPS NON RETENU (MODE ASSISTE OU DEPUIS LE DRAPEAU)', '#9fb2ea'], ['', null], [`CHUTES ${lvl.deaths}   FORFAITS ${lvl.coins}/${lvl.totalCoins}`, '#cfe0ff'], [`+${reward} FORFAITS${first ? ' (DONT 40 DE BONUS DU JOUR)' : ''}`, '#ffc83d'], ['UNE NOUVELLE PISTE CHAQUE JOUR A MINUIT (UTC)', '#7f8cc8']], prompt: 'SAUT : MINI-JEUX   R : REJOUER' };
      const on = g.online;
      if (lvl.assisted) lvl.results.online = { msg: 'MODE ASSISTE : HORS CLASSEMENT' };
      else if (!lvl.timeValid) lvl.results.online = { msg: 'TEMPS DEPUIS LE DRAPEAU : HORS CLASSEMENT' };
      else if (on && on.user && !g.probe) {
        lvl.results.online = { msg: 'ENVOI AU CLASSEMENT DU JOUR...' };
        on.submit({ level: 'DAY', time: lvl.time, coins: lvl.coins, deaths: lvl.deaths }).then((r) => {
          lvl.results.online = r.error ? { msg: r.error.toUpperCase() } : { msg: `CLASSEMENT DU JOUR : ${r.rank}${r.rank === 1 ? 'ER' : 'E'} SUR ${r.of}` };
        });
      } else if (on && !on.user) lvl.results.online = { msg: 'CONNECTE-TOI POUR LE CLASSEMENT DU JOUR' };
    },
    next() { g.gotoBonus(); },
    exit() { g.gotoBonus(); },
  };
}

// ---------------------------------------------------------------------------
// Test d'un niveau de l'éditeur
// ---------------------------------------------------------------------------
export function startCustom(g, data, back) { start(g, data, customMode(g, data, back)); }
function customMode(g, data, back) {
  return {
    id: 'custom', ghostKey: null, exitLabel: 'RETOUR A L\'EDITEUR',
    onWin(lvl) {
      g.progress.inc('customWins'); g.progress.check(); g.progress.flush();
      lvl.results = { custom: true, rating: 0, title: 'NIVEAU TERMINE !', lines: [[formatTime(lvl.time), '#ffffff', 2], ['', null], [`CHUTES ${lvl.deaths}   FORFAITS ${lvl.coins}/${lvl.totalCoins}`, '#cfe0ff'], ['TON NIVEAU EST FAISABLE : PARTAGE-LE !', '#5cff8a']], prompt: 'SAUT : RETOUR A L\'EDITEUR   R : REJOUER' };
    },
    next() { back(); },
    exit() { back(); },
  };
}

export { LEVELS };

// ---------------------------------------------------------------------------
// « 1 gorille vs 100 humains » : arène, vagues d'humains (chargeurs et lanceurs) de plus en plus serrées.
// Une seule vie. 10 points par humain écrasé, + 20 points par vague nettoyée (pas de points au temps : camper ne
// rapporte rien) ; les 100 écrasés = victoire.
// Score envoyé au classement « horde ».
// ---------------------------------------------------------------------------
export const HORDE = { total: 100, perStomp: 10, perWave: 20, waveGap: 9, maxAlive: 7 };
/** Composition de la vague n (1, 2, ...) : nombre d'humains, part de lanceurs. */
export const hordeWave = (n) => ({ count: Math.min(3 + n, 12), throwers: Math.min(0.5, 0.1 + n * 0.05), gap: Math.max(0.35, 1.1 - n * 0.07) });
export function hordeLevel() {
  const base = getLevel('5-B');
  return { ...base, id: 'HORDE', label: 'MINI-JEU', name: '1 gorille vs 100 humains', boss: undefined, parTime: 9999, endless: true, signs: [] };
}
export function startHorde(g) { start(g, hordeLevel(), hordeMode(g)); }
export const hordeFor = (g) => ({ data: hordeLevel(), mode: hordeMode(g) });
function hordeMode(g) {
  const score = (lvl) => (lvl.stomped || 0) * HORDE.perStomp + (lvl.cleared || 0) * HORDE.perWave;
  const spawnOne = (lvl) => {
    // entrée du côté opposé à Kong (jamais sur lui)
    const side = lvl.player.cx < 20 * T ? 32 : 7;
    const type = Math.random() < hordeWave(lvl.wave).throwers ? 'u' : 'c';
    const e = lvl.spawnEnemy(type, side, 14);
    if (e) { e.horde = true; e.dir = side < 20 ? 1 : -1; e.vx = Math.abs(e.vx || 30) * e.dir; e.awake = true; }
    lvl.spawned++;
    lvl.particles.burst(side * T + 8, 14 * T + 8, 10, { color: ['#ffffff', '#ff4f5e'], speed: 70, life: 0.4, size: 2 });
  };
  const end = (lvl, won) => {
    const b = bonus(g);
    const sc = score(lvl);
    const record = !lvl.assisted && sc > (b.horde || 0);
    if (record) b.horde = sc;
    const reward = lvl.stomped * 2 + (won ? 200 : 0);
    g.progress.earn(reward); g.progress.check(); g.progress.flush(); g.persist();
    const on = g.online;
    let online = null;
    if (lvl.assisted) online = { msg: 'MODE ASSISTE : HORS CLASSEMENT' };
    else if (on && !on.user) online = { msg: 'CONNECTE-TOI POUR LE CLASSEMENT' };
    else if (on && !g.probe && sc > 0) {
      online = { msg: 'ENVOI AU CLASSEMENT...' };
      on.submitScore({ mode: 'horde', score: sc, time: lvl.time }).then((r) => {
        if (lvl.results) lvl.results.online = r.error ? { msg: r.error.toUpperCase() } : { msg: `CLASSEMENT : ${r.rank}${r.rank === 1 ? 'ER' : 'E'} SUR ${r.of}` };
      });
    }
    lvl.endRun({
      online,
      title: won ? 'LES 100 HUMAINS SONT K.O. !' : record ? 'NOUVEAU RECORD !' : 'KONG EST SUBMERGE',
      titleColor: won || record ? '#ffd23f' : '#ff8a9a',
      lines: [[`${lvl.stomped} / ${HORDE.total} HUMAINS ECRASES`, '#ffffff'], [`${sc} POINTS`, '#ffd23f', 3], ['', null], [`RECORD : ${b.horde || 0} POINTS`, '#9fb2ea'], [`VAGUE ${lvl.wave}   TEMPS ${formatTime(lvl.time)}`, '#cfe0ff'], [`+${reward} FORFAITS`, '#ffc83d']],
      prompt: 'SAUT / R : REJOUER   ECHAP : MINI-JEUX',
    });
    // classement dédié, affiché sur l'écran de fin
    if (on && on.board) on.board({ scope: 'horde', limit: 3 }).then((r) => {
      if (!lvl.results || !r.rows.length) return;
      lvl.results.lines.push(['TOP : ' + r.rows.slice(0, 3).map((x) => `${x.rank}. ${String(x.pseudo).toUpperCase()} ${Math.round(x.time)}`).join('   '), '#7ee8ff']);
    }).catch(() => {});
  };
  return {
    id: 'horde', ghostKey: null, exitLabel: 'MINI-JEUX', noShare: true,
    setup(lvl) { lvl.cleared = 0; lvl.stomped = 0; lvl.spawned = 0; lvl.wave = 0; lvl.waveT = 1.5; lvl.queue = 0; lvl.spawnT = 0; },
    update(lvl, dt) {
      if (lvl.player.dead || lvl.over || lvl.state !== 'play' || !lvl.timerOn) return;
      const alive = lvl.entities.filter((e) => e.horde && !e.dead && !e.counted).length;
      lvl.waveT -= dt;
      // vague suivante : quand la précédente est finie ou après un délai
      if (lvl.queue === 0 && lvl.wave > 0 && alive === 0 && !lvl.waveDone) { lvl.waveDone = true; lvl.cleared++; lvl.popup(lvl.player.cx, lvl.player.y - 14, `VAGUE NETTOYEE +${HORDE.perWave}`, '#7ee8ff'); }
      if (lvl.queue === 0 && lvl.spawned < HORDE.total && (alive === 0 || lvl.waveT <= 0)) {
        lvl.wave++; lvl.waveDone = false; lvl.queue = Math.min(hordeWave(lvl.wave).count, HORDE.total - lvl.spawned); lvl.waveT = HORDE.waveGap; lvl.spawnT = 0;
        lvl.banners.push({ title: `VAGUE ${lvl.wave}`, sub: `${lvl.queue} HUMAINS`, t: 0, dur: 1.2 });
        g.audio.play('roar', 1.6);
      }
      lvl.spawnT -= dt;
      if (lvl.queue > 0 && lvl.spawnT <= 0 && alive < HORDE.maxAlive) { spawnOne(lvl); lvl.queue--; lvl.spawnT = hordeWave(lvl.wave).gap; }
      if (lvl.stomped >= HORDE.total) end(lvl, true);
    },
    // un humain ne compte qu'une fois (il reste dans la scène le temps de son animation de chute)
    onStomp(lvl, e) { if (e.horde && !e.counted) { e.counted = true; lvl.stomped++; lvl.popup(e.x + 6, e.y - 6, `+${HORDE.perStomp}`, '#ffd23f'); } },
    onDeath(lvl) { end(lvl, false); },
    hud(ctx, lvl, v) {
      hudBox(ctx, v, [[`${score(lvl)} PTS`, '#ffd23f'], [`${lvl.stomped || 0} / ${HORDE.total}`, '#ffffff'], [`VAGUE ${lvl.wave || 0}`, '#9fb2ea'], [`RECORD ${bonus(g).horde || 0}`, '#9fb2ea']]);
    },
    next() { startHorde(g); },
    restart() { startHorde(g); return false; },
    exit() { g.gotoBonus(); },
  };
}

// ---------------------------------------------------------------------------
// « 1 gorille vs 1 humain » : duel contre le Rival (IA, voir Rival dans bosses.js). Meilleur temps gardé.
// ---------------------------------------------------------------------------
export function duelLevel() {
  const base = getLevel('2-B');
  return { ...base, id: 'DUEL', label: 'MINI-JEU', name: '1 gorille vs 1 humain', boss: 'rival', theme: 'city', parTime: 60, signs: [] };
}
export function startDuel(g) { start(g, duelLevel(), duelMode(g)); }
function duelMode(g) {
  return {
    id: 'duel', ghostKey: null, exitLabel: 'MINI-JEUX', noShare: true,
    onWin(lvl) {
      const b = bonus(g);
      const record = !lvl.assisted && (!b.duel || lvl.time < b.duel);
      if (record) b.duel = lvl.time;
      const reward = 60 + (lvl.deaths === 0 ? 40 : 0);
      g.progress.earn(reward); g.progress.check(); g.progress.flush();
      lvl.endRun({
        title: record ? 'NOUVEAU RECORD !' : 'LE RIVAL EST BATTU !', titleColor: '#ffd23f',
        lines: [[formatTime(lvl.time), '#ffffff', 3], ['', null], [`RECORD : ${formatTime(b.duel)}`, '#9fb2ea'], [`CHUTES ${lvl.deaths}`, '#cfe0ff'], [`+${reward} FORFAITS`, '#ffc83d']],
        prompt: 'SAUT / R : REVANCHE   ECHAP : MINI-JEUX',
      });
    },
    next() { startDuel(g); },
    restart() { startDuel(g); return false; },
    exit() { g.gotoBonus(); },
  };
}
