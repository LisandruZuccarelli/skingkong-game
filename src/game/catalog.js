import { ART } from './skin-art.js';

// Boutique : skins de Kong (palettes), accessoires (pixel art posé sur la tête), traînées de vitesse, effets de saut.
// Module pur (pas de DOM au chargement) : testable sous Node.

const P = (F, f, S, s, G, L, ski = '#ffc83d', skiD = '#b07a10', W = '#ffffff') => ({ K: '#0a0d24', F, f, S, s, G, L, W, ski, skiD });

// Prix (refonte) : grille du moins cher au plus cher ; les nouveaux skins (formes animales, luge) parmi les plus chers.
// Les objets déjà achetés restent acquis (la sauvegarde mémorise les identifiants, jamais les prix).
// shape : tête du sprite (voir buildKong) ; sled : luge à la place des skis.
// Skins dessinés d'un bloc (skin.pdf, voir skin-art.js) ; prix multipliés par 5 par rapport à l'ancienne grille.
const IMG = (id) => ({ ...ART[id].pal, ski: '#ffc83d', skiD: '#b07a10' });
export const SKINS = [
  { id: 'gaston', name: 'Gaston', price: 0, desc: 'Le gorille de la liste SkingKong, offert.', img: ART.gaston.rows, pal: IMG('gaston') },
  { id: 'chimpanzini', name: 'Chimpanzini', price: 1500, desc: 'Le petit cousin qui grimpe partout.', img: ART.chimpanzini.rows, pal: IMG('chimpanzini') },
  { id: 'vache', name: 'Vache', price: 2250, desc: 'Meuh. Elle a pardonne a Kong pour le monde 5.', img: ART.vache.rows, pal: IMG('vache') },
  { id: 'kongor', name: 'Kong d\'or', price: 3000, desc: 'Pour les vrais rois de la station.', img: ART.kongor.rows, pal: IMG('kongor') },
  { id: 'skiprout', name: 'Hello Skiprout', price: 3750, desc: 'Tout blanc, un noeud rose, et des griffes bien cachees.', img: ART.skiprout.rows, pal: IMG('skiprout') },
  { id: 'skinosaure', name: 'Skinosaure', price: 4750, desc: 'Un dino en combinaison. Petits bras, grand style.', img: ART.skinosaure.rows, pal: IMG('skinosaure') },
  { id: 'renardBizarre', name: 'Renard bizarre', price: 6250, desc: 'Personne ne sait ce qu\'il a sur la joue.', img: ART.renard.rows, pal: IMG('renard') },
  { id: 'salopard', name: 'Salopard', price: 7500, desc: 'Tachete, ruse, et pas commode.', img: ART.salopard.rows, pal: IMG('salopard') },
];
/** Anciens skins retirés de la boutique : remboursés une fois (prix payé) aux joueurs qui les possédaient. */
export const RETIRED_SKINS = { 'classic': 0, 'estp': 150, 'chantier': 250, 'moniteur': 300, 'pingouin': 400, 'dj': 450, 'pirate': 500, 'ninja': 600, 'noel': 650, 'astronaute': 750, 'yeti': 850, 'neon': 950, 'cristal': 1100, 'luge': 1250, 'renard': 1350, 'dino': 1450, 'or': 1500, 'leopard': 1650, 'chat': 1800 };

// Accessoires : petites grilles posées au-dessus de la tête (16 colonnes, alignées sur le sprite de Kong).
// dy : décalage vertical par rapport au haut du sprite.
export const HATS = [
  { id: 'none', name: 'Aucun', price: 0, desc: 'Tete nue, cheveux au vent.' },
  { id: 'chapka', name: 'Chapka', price: 400, desc: 'Fourrure et oreillettes. Effet : le vent te pousse 35 % moins fort.', effect: 'wind', dy: -2, rows: ART.chapka.rows.map((r) => '.' + r + '.'), pal: ART.chapka.pal },
  { id: 'chapkaBleue', name: 'Chapka bleue', price: 400, desc: 'La meme, aux couleurs de la liste. Effet : le vent te pousse 35 % moins fort.', effect: 'wind', dy: -2, rows: ART.chapkaBlue.rows.map((r) => '.' + r + '.'), pal: ART.chapkaBlue.pal },
  { id: 'masque', name: 'Masque de ski', price: 250, desc: 'Le masque bleu de la liste SkingKong.', dy: 3, rows: ART.goggles.rows.map((r) => '...' + r + '...'), pal: ART.goggles.pal },
  { id: 'masqueOr', name: 'Masque en or', price: 900, desc: 'Ca brille plus que la neige au soleil.', dy: 3, rows: ART.gogglesGold.rows.map((r) => '...' + r + '...'), pal: ART.gogglesGold.pal },
  { id: 'beanie', name: 'Bonnet a pompon', price: 100, desc: 'Le classique des pistes.', dy: -3, rows: [
    '.......WW.......',
    '......WRRW......',
    '....KRRRRRRK....',
    '...KWWWWWWWWK...',
  ], pal: { K: '#0a0d24', R: '#e8455a', W: '#ffffff' } },
  { id: 'helmet', name: 'Casque de chantier', price: 150, desc: 'Norme EPI, valide par l\'ESTP.', dy: -3, rows: [
    '.....KKKKKK.....',
    '....KYYYYWYK....',
    '...KYYYYYYYYK...',
    '..KKKKKKKKKKKK..',
  ], pal: { K: '#0a0d24', Y: '#ffd23f', W: '#fff3a0' } },
  { id: 'headphones', name: 'Casque audio', price: 220, desc: 'Pour skier en rythme.', dy: 0, rows: [
    '....KKKKKKKK....',
    '...K........K...',
    '..K..........K..',
    '.KPK........KPK.',
    '.KPK........KPK.',
    '.KKK........KKK.',
  ], pal: { K: '#0a0d24', P: '#ff4fd8' } },
  { id: 'pirate', name: 'Chapeau de pirate', price: 260, desc: 'Avec tete de mort reglementaire.', dy: -2, rows: [
    '......KKKK......',
    '....KKBBBBKK....',
    '...KBBBWWBBBK...',
    '.KKBBBBBBBBBBKK.',
    'KBBBBBBBBBBBBBBK',
  ], pal: { K: '#0a0d24', B: '#1a1a24', W: '#ffffff' } },
  { id: 'santa', name: 'Bonnet de Noel', price: 260, desc: 'Ho ho ho, schuss !', dy: -4, rows: [
    '..........KWW...',
    '........KRRKW...',
    '......KRRRRK....',
    '....KRRRRRRRK...',
    '...KWWWWWWWWWK..',
  ], pal: { K: '#0a0d24', R: '#d81e2c', W: '#ffffff' } },
  { id: 'viking', name: 'Cornes de viking', price: 320, desc: 'Pour les descentes barbares.', dy: -3, rows: [
    '.KW..........WK.',
    '.KWW..KKKK..WWK.',
    '..KWWKGGGGKWWK..',
    '...KGGGGGGGGK...',
  ], pal: { K: '#0a0d24', W: '#fff3dc', G: '#8a93b8' } },
  { id: 'antenna', name: 'Antenne alien', price: 360, desc: 'Capte la 5G au sommet.', dy: -5, rows: [
    '.......KK.......',
    '.......GG.......',
    '........K.......',
    '........K.......',
    '.......KKK......',
    '......KSSSK.....',
  ], pal: { K: '#0a0d24', G: '#5cff8a', S: '#8a93b8' } },
  { id: 'crown', name: 'Couronne', price: 700, desc: 'Roi (ou reine) de l\'afterski.', dy: -1, rows: [
    '...K.K..K..K.K..',
    '...KYKKYKKYKYK..',
    '...KYYYRYYYYYK..',
    '...KKKKKKKKKKK..',
  ], pal: { K: '#0a0d24', Y: '#ffd23f', R: '#e8455a' } },
  { id: 'bob', name: 'Bob', price: 420, desc: 'Le bob de l\'afterski. Effet : il protege des flocons, le blizzard gene moins la vue.', effect: 'blizzard', dy: -3, rows: [
    '.....KKKKKK.....',
    '....KRRWRRRK....',
    '...KRRRRRRRRK...',
    '.KKRRRRRRRRRRKK.',
    'KRRRRRRRRRRRRRRK',
  ], pal: { K: '#0a0d24', R: '#2a8ad8', W: '#ffffff' } },
  { id: 'shades', name: 'Lunettes de star', price: 180, desc: 'Le soleil tape fort a 3000 m.', dy: 4, rows: [
    '..KKKKKKKKKKKK..',
    '..KPPPKKKKPPPK..',
    '...KPK....KPK...',
  ], pal: { K: '#0a0d24', P: '#ff4fd8' } },
];

// Traînées : couleur(s) des « fantômes » laissés à grande vitesse.
export const TRAILS = [
  { id: 'ice', name: 'Givre', price: 0, desc: 'La trainee bleutee d\'origine.', colors: ['#8fe6ff'] },
  { id: 'none', name: 'Aucune', price: 0, desc: 'Discret comme un ninja.', colors: [] },
  { id: 'fire', name: 'Feu', price: 150, desc: 'Ca chauffe sur la piste.', colors: ['#ff8a2a', '#ff4f5e', '#ffd23f'] },
  { id: 'pink', name: 'Neon rose', price: 220, desc: 'Le style afterski.', colors: ['#ff4fd8'] },
  { id: 'gold', name: 'Or', price: 380, desc: 'Chaque descente vaut de l\'or.', colors: ['#ffd23f', '#fff3a0'] },
  { id: 'rainbow', name: 'Arc-en-ciel', price: 550, desc: 'Toutes les couleurs de la station.', colors: ['#ff2a3a', '#ff8a1a', '#ffe02a', '#3ae86a', '#2ab8ff', '#8a4aff'], stripes: true },
  { id: 'shadow', name: 'Ombre', price: 280, desc: 'Laisse ton double derriere toi.', colors: ['#3a2c70'] },
];

// Effets de saut : particules au saut et au double saut.
export const EFFECTS = [
  { id: 'snow', name: 'Neige', price: 0, desc: 'Une gerbe de poudreuse.', colors: ['#ffffff', '#eef6ff', '#cfe0ff'], shape: 'sq' },
  { id: 'stars', name: 'Etoiles', price: 110, desc: 'Tu brilles a chaque saut.', colors: ['#ffe066', '#ffffff'], shape: 'spark', additive: true },
  { id: 'confetti', name: 'Confettis', price: 180, desc: 'C\'est la fete a chaque bond.', colors: ['#ff4f5e', '#ffd23f', '#5cff8a', '#7ee8ff', '#ff4fd8'], shape: 'sq', g: 300 },
  { id: 'flames', name: 'Flammes', price: 280, desc: 'Decollage reacteur.', colors: ['#ff8a2a', '#ff4f5e', '#ffd23f'], shape: 'sq', g: -200, additive: true },
  { id: 'crystal', name: 'Cristaux', price: 330, desc: 'Eclats de glace eternelle.', colors: ['#bff3ff', '#7ee8ff', '#ffffff'], shape: 'spark', additive: true, ring: '#7ee8ff' },
  { id: 'passes', name: 'Pluie de forfaits', price: 450, desc: 'Pour montrer que tu es riche.', colors: ['#ffc83d', '#7ee8ff', '#ffffff'], shape: 'sq', g: 400 },
];

export const CATEGORIES = [
  { id: 'skin', name: 'SKINS', items: SKINS },
  { id: 'hat', name: 'ACCESSOIRES', items: HATS },
  { id: 'trail', name: 'TRAINEES', items: TRAILS },
  { id: 'effect', name: 'EFFETS DE SAUT', items: EFFECTS },
];
export const DEFAULT_EQUIP = { skin: 'gaston', hat: 'none', trail: 'ice', effect: 'snow' };
/** Objets possédés dès le départ (gratuits). */
export const FREE = CATEGORIES.flatMap((c) => c.items.filter((i) => i.price === 0).map((i) => `${c.id}:${i.id}`));

export const findItem = (cat, id) => (CATEGORIES.find((c) => c.id === cat) || { items: [] }).items.find((i) => i.id === id);

/**
 * Luge (skin « Kong en luge ») à la place des skis, origine aux pieds de Kong : patins recourbés à l'avant,
 * planches en bois ; elle tangue un peu quand elle glisse vite (animation de glisse).
 */
export function drawSled(ctx, facing, wood, woodD, t = 0, speed = 0) {
  const rock = speed > 40 ? Math.round(Math.sin(t * 22) * 0.6) : 0;
  const f = facing > 0 ? 1 : -1;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? x : -x - w, y + rock, w, h); };
  R(-13, -5, 26, 4, '#0a0d24'); R(-12, -4, 24, 2, wood); R(-12, -3, 24, 1, woodD);
  // patins + pointe recourbée à l'avant
  R(-13, -1, 27, 2, '#0a0d24'); R(-12, -1, 25, 1, '#c0c8dc');
  R(12, -5, 3, 5, '#0a0d24'); R(13, -4, 1, 3, '#c0c8dc');
  for (const x of [-9, 0, 8]) R(x, -2, 2, 1, '#0a0d24');
}

/** Dessine un accessoire (grille + palette) dans un contexte déjà placé sur le coin haut-gauche du sprite de Kong. */
export function drawHatRows(ctx, hat, x, y, s = 1) {
  if (!hat || !hat.rows) return;
  hat.rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = hat.pal[r[i]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x + i * s, y + (j + hat.dy) * s, s, s);
    }
  });
}
