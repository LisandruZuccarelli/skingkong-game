// Pixel art généré par code : chaque sprite est une grille de caractères + palette.
import { makeCanvas } from './util.js';

export function makeSprite(rows, pal) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const [c, g] = makeCanvas(w, h);
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const ch = r[x];
      if (ch === '.' || ch === ' ' || !pal[ch]) continue;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

export const KONG_PALETTES = {
  classic: { K: '#0a0d24', F: '#2b3c94', f: '#4d6ad6', S: '#dbe8ff', s: '#9fb2ea', G: '#1767ff', L: '#7ee8ff', W: '#ffffff', ski: '#ffc83d', skiD: '#b07a10' },
};

// Kong (refonte) : arcade sourcilière, reflet sur les lunettes, museau en relief, narines, bouche expressive.
// D = fourrure sombre et E = reflet du museau sont calculés depuis la palette du skin (voir buildKong).
const HEAD = [
  '.....KKKKKK.....',
  '....KFFfFFDK....',
  '...KFfFFFFFDK...',
  '..KDGGGGGGGGDK..',
  '..KGLLWGGLLWGK..',
  '..KGLLLGGLLLGK..',
  '..KDGGGDDGGGDK..',
  '..KFSSESSSSSFK..',
  '..KFSKSSSSKSFK..',
  '...KSSDKKDSSK...',
];
const HEAD_OPEN = HEAD.slice();
HEAD_OPEN[8] = '..KFSKSSSSKSFK..';
HEAD_OPEN[9] = '...KSSKWWKSSK...';
const HEAD_DEAD = HEAD.slice();
HEAD_DEAD[4] = '..KGKLKGGKLKGK..';
HEAD_DEAD[5] = '..KGLKLGGLKLGK..';
HEAD_DEAD[9] = '...KSKSSSSKSK...';
const HEAD_HAPPY = HEAD.slice();
HEAD_HAPPY[8] = '..KFSSSSSSSSFK..';
HEAD_HAPPY[9] = '...KSKWWWWKSK...';

// Têtes des skins animaux (le corps reste celui de Kong, en costume) : chat à nœud, dino, renard, léopard.
const SHAPES = {
  cat: [
    '..KK.......KK...',
    '..KFK.....KGGK..',
    '..KFFKKKKKGWGGK.',
    '..KFFFFFFFFGGK..',
    '..KFFKFFFFKFFK..',
    '..KFFLFFFFLFFK..',
    '.KKFFFFsFFFFFKK.',
    '..KFFFFFFFFFFK..',
    '...KFFFFFFFFK...',
    '....KKKKKKKK....',
  ],
  dino: [
    '....K.K.KKKK....',
    '...KLKLKFFFFK...',
    '....KFFFFWKFFK..',
    '...KFFFFFKKFFFK.',
    '...KFFfFFFFFFFFK',
    '...KFFfFFSSSSSSK',
    '..KLFFFFFKSKSKSK',
    '..KLFFFFFFFFFFK.',
    '...KFFFFFFFFK...',
    '....KKKKKKKK....',
  ],
  fox: [
    '..K.........K...',
    '..KK.......KK...',
    '..KDK.....KDK...',
    '..KFFKKKKKFFK...',
    '..KFFFFFFFFFK...',
    '..KFKWFFFKWFK...',
    '..KFSSSFSSSSK...',
    '...KSSSKSSSSKK..',
    '....KSSSSSSK....',
    '.....KKKKKK.....',
  ],
  leopard: [
    '..KK.......KK...',
    '..KDK.....KDK...',
    '..KFFKKKKKFFK...',
    '..KFDFFFFDFFK...',
    '..KFFKFFFKFFK...',
    '..KFFLFFFLFDK...',
    '..KDFSSKSSFFK...',
    '...KFSKKKSFK....',
    '....KFSSSFK.....',
    '.....KKKKK......',
  ],
};

const BODY = {
  idle: [
    '..KFFFFFFFFFFK..',
    '.KFDfSSSSSSfDFK.',
    '.KFDfSSESSSfDFK.',
    '.KSKFFFFFFFFKSK.',
    '..K.KDFFFFDK.K..',
    '....KFFKKFFK....',
    '....KKK..KKK....',
  ],
  run1: [
    '..KFFFFFFFFFFK..',
    '.KFFfSSSSSSfFFK.',
    'KSKFfSSSSSSfFFK.',
    'KKKFFFFFFFFFKSK.',
    '...KFFFFFFFK.KK.',
    '...KFFK.KFFK....',
    '...KKK...KKKK...',
  ],
  run2: [
    '..KFFFFFFFFFFK..',
    '.KFFfSSSSSSfFFK.',
    '.KFFfSSSSSSfFKSK',
    '.KSKFFFFFFFFFKKK',
    '.KK.KFFFFFFFK...',
    '....KFFK.KFFK...',
    '...KKKK...KKK...',
  ],
  jump: [
    'KSKKFFFFFFFFKKSK',
    'KFFFfSSSSSSfFFFK',
    '.KKFfSSSSSSfFKK.',
    '...KFFFFFFFFK...',
    '...KFFKKKKFFK...',
    '...KKK....KKK...',
  ],
  fall: [
    '..KFFFFFFFFFFK..',
    'KKFFfSSSSSSfFFKK',
    'SKFFfSSSSSSfFFKS',
    '...KFFFFFFFFK...',
    '...KFFK..KFFK...',
    '...KFFK..KFFK...',
    '...KKKK..KKKK...',
  ],
  wall: [
    '..KFFFFFFFFFFK..',
    '.KFFfSSSSSSfFKSK',
    '.KFFfSSSSSSfFKSK',
    '.KFFFFFFFFFFFK..',
    '..KFFFFFFFFK....',
    '..KFFK.KFFK.....',
    '..KKKK.KKKK.....',
  ],
  skid: [
    '...KFFFFFFFFFFK.',
    '..KFFfSSSSSSfFFK',
    '.KSKfSSSSSSfFFK.',
    'KSK.KFFFFFFFFK..',
    '....KFFFFFFFK...',
    '...KFFK..KFFK...',
    '..KKKK...KKKK...',
  ],
  crouch: [
    '.KFFfSSSSSSfFFK.',
    'KSKFFFFFFFFFFKSK',
    '.KKKKKKKKKKKKKK.',
  ],
};

const hex2 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c, t, k) => { const a = hex2(c), b = hex2(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

/** Sprites de Kong pour une palette ; shape : 'kong' (défaut) ou tête animale (cat, dino, fox, leopard). */
export function buildKong(pal, shape = 'kong', img = null) {
  if (img) return buildImageSkin(pal, img);
  // teintes dérivées : fourrure sombre (ombres, sangle des lunettes) et reflet du museau
  const full = { D: mix(pal.F, '#000000', 0.35), E: mix(pal.S, '#ffffff', 0.6), ...pal };
  const animal = SHAPES[shape];
  const H = animal || HEAD;
  const mk = (head, body) => makeSprite((animal || head).concat(body), full);
  return {
    idle: mk(H, BODY.idle),
    run1: mk(H, BODY.run1),
    run2: mk(H, BODY.run2),
    jump: mk(HEAD_OPEN, BODY.jump),
    fall: mk(HEAD_OPEN, BODY.fall),
    crouch: mk(H, BODY.crouch),
    wall: mk(H, BODY.wall),
    skid: mk(HEAD_OPEN, BODY.skid),
    dead: animal ? makeSprite(animal.concat(BODY.jump), { ...full, L: '#0a0d24' }) : mk(HEAD_DEAD, BODY.jump),
    win: mk(HEAD_HAPPY, BODY.jump),
    ski: pal.ski,
    skiD: pal.skiD,
  };
}

/**
 * Skin dessiné d'un bloc (grille complète, 14 colonnes, voir skin-art.js) : la même image pour toutes les poses,
 * centrée sur 16 colonnes comme Kong ; en course, l'image monte d'un pixel une image sur deux (petit rebond).
 */
function buildImageSkin(pal, rows) {
  const pad = rows.map((r) => '.' + r + '.');
  const still = makeSprite(pad, pal);
  const up = makeSprite(pad.concat(['']), pal);
  // glissade : image écrasée (une ligne sur deux, sauf les pieds), aussi basse que Kong accroupi
  const h = pad.length, low = makeSprite(pad.filter((r, i) => i >= h - 3 || i % 2 === 0), pal);
  return { idle: still, run1: up, run2: still, jump: up, fall: still, crouch: low, wall: still, skid: still, dead: still, win: up, ski: pal.ski, skiD: pal.skiD };
}

export function ghostPalette(color) {
  return { K: color, F: color, f: color, S: color, s: color, G: color, L: color, W: color, ski: color, skiD: color };
}

const SNOWMAN = [
  '....KKKK....',
  '...KHHHHK...',
  '..KHHHHHHK..',
  '..KWWWWWWK..',
  '.KWKWWWKWWK.',
  '.KWWWOOOWWK.',
  '..KWWWWWWK..',
  '.KYYYYYYYYK.',
  'KWWWWKWWWWWK',
  'KWWWWWWWWWWK',
  'KWWWWKWWWWWK',
  'KwWWWWWWWWwK',
  '.KwwWWWWwwK.',
  '..KKKKKKKK..',
];
const SNOWMAN_SQUASH = [
  '..KKKKKKKK..',
  '.KHHHHHHHHK.',
  'KWKKWWWKKWWK',
  'KYYYYYYYYYYK',
  'KwWWWWWWWWwK',
  '.KKKKKKKKKK.',
];
const PASS = [
  'KKKKKKKKKK',
  'KBBBBBBBBK',
  'KBWWBBBBBK',
  'KWWWWWWWWK',
  'KWYYWKKWWK',
  'KWYYWWWWWK',
  'KWWWWKKKWK',
  'KKKKKKKKKK',
];
const STAR = [
  '.....K.....',
  '....KYK....',
  '....KYK....',
  'KKKKYYYKKKK',
  'KYYYYWYYYYK',
  '.KYYYYYYYK.',
  '..KYYYYYK..',
  '..KYYKYYK..',
  '.KYYK.KYYK.',
  '.KYK...KYK.',
  'KKK.....KKK',
];
const SPRING = [
  'KKKKKKKKKKKKKKKK',
  'KRRRRRRRRRRRRRRK',
  'KKKKKKKKKKKKKKKK',
  '...KGK....KGK...',
  '....KGK..KGK....',
  '...KGK....KGK...',
  'KKKKKKKKKKKKKKKK',
  'KDDDDDDDDDDDDDDK',
];
const SPRING_UP = [
  'KKKKKKKKKKKKKKKK',
  'KRRRRRRRRRRRRRRK',
  'KKKKKKKKKKKKKKKK',
  '...KGK....KGK...',
  '....KGK..KGK....',
  '...KGK....KGK...',
  '....KGK..KGK....',
  '...KGK....KGK...',
  '....KGK..KGK....',
  '...KGK....KGK...',
  'KKKKKKKKKKKKKKKK',
  'KDDDDDDDDDDDDDDK',
];
const SIGN = [
  'KKKKKKKKKKKKKK',
  'KYYYYYKKYYYYYK',
  'KYYYYKYYKYYYYK',
  'KYYYYYYYKYYYYK',
  'KYYYYYYKYYYYYK',
  'KYYYYYKYYYYYYK',
  'KYYYYYYYYYYYYK',
  'KYYYYYKYYYYYYK',
  'KKKKKKKKKKKKKK',
  '......KK......',
  '......KK......',
  '......KK......',
  '......KK......',
  '....KKKKKK....',
];
const SPIKES = [
  '...K.......K....',
  '..KWK.....KWK...',
  '..KWK..K..KWK..K',
  '.KWsK.KWK.KWsK.K',
  '.KWsKKWWsKKWsKKW',
  'KWWssKWssKWWssKW',
  'KKKKKKKKKKKKKKKK',
];

function snowmanFrame(up) {
  const rows = SNOWMAN.map((r) => '.' + r + '.');
  const set = (y, x, c) => { const a = [...rows[y]]; a[x] = c; rows[y] = a.join(''); };
  if (up) { set(6, 0, 'T'); set(7, 1, 'T'); set(6, 13, 'T'); set(7, 12, 'T'); set(5, 0, 'T'); set(5, 13, 'T'); }
  else { set(9, 1, 'T'); set(10, 0, 'T'); set(9, 12, 'T'); set(10, 13, 'T'); set(11, 0, 'T'); set(11, 13, 'T'); }
  return rows;
}

const OWL = [
  '.KK......KK.',
  '.KBK....KBK.',
  '.KBBKKKKBBK.',
  'KBBWWBBWWBBK',
  'KBWKYBBYKWBK',
  'KBBWWOOWWBBK',
  'KBBBBOOBBBBK',
  '.KBbbbbbbbK.',
  '.KBbBbbBbBK.',
  '..KBBBBBBK..',
  '...KO..OK...',
];
const PENGUIN = [
  '....KKKK....',
  '...KBBBBK...',
  '..KBWBBWBK..',
  '..KBKBBKBK..',
  '..KBBOOBBK..',
  '.KBBWOOWBBK.',
  '.KBWWWWWWBK.',
  'KBBWWWWWWBBK',
  'KBBWWWWWWBBK',
  '.KBWWWWWWBK.',
  '..KWWWWWWK..',
  '..KKKKKKKK..',
  '..KOO..OOK..',
];
const FETARD = [
  '....KKKK....',
  '...KRRRRK...',
  '..KRRRRRRK..',
  '..KWWWWWWK..',
  '..KSSSSSSK..',
  '..KSKSSKSK..',
  '..KSSSSSSK..',
  '...KSKKSK...',
  '..KPPPPPPK..',
  '.KPPPPPPPPK.',
  'KSKPPPPPPKSK',
  '.KKPPPPPPKK.',
  '...KDDDDK...',
  '...KD..DK...',
  '...KD..DK...',
  '..KKK..KKK..',
];
const FETARD2 = FETARD.slice();
FETARD2[9] = 'KSKPPPPPPKSK';
FETARD2[10] = '.KKPPPPPPKK.';
FETARD2[11] = '..KPPPPPPK..';
FETARD2[13] = '..KD....DK..';
FETARD2[14] = '.KD......DK.';
FETARD2[15] = 'KKK......KKK';
const KEY = [
  '.KKK........',
  'KYYYK.......',
  'KYKYKKKKKKK.',
  'KYYYYYYYYYYK',
  'KYKYKKKYKYK.',
  'KYYYK..K.K..',
  '.KKK........',
];

export function buildSprites() {
  const pal = { K: '#0a0d24', W: '#eef6ff', w: '#b9cdf5', H: '#e8455a', O: '#ff8a2a', Y: '#ffc83d', B: '#2f6bff', R: '#ff4f5e', G: '#b8c4e0', D: '#3a4270', s: '#9fb2ea' };
  return {
    kong: buildKong(KONG_PALETTES.classic),
    kongGhost: buildKong(ghostPalette('#8fe6ff')),
    snowman: makeSprite(snowmanFrame(false), { ...pal, T: '#6b4a2a' }),
    snowman2: makeSprite(snowmanFrame(true), { ...pal, T: '#6b4a2a' }),
    snowmanSquash: makeSprite(SNOWMAN_SQUASH, pal),
    pass: makeSprite(PASS, pal),
    star: makeSprite(STAR, { ...pal, Y: '#ffe066' }),
    starGrey: makeSprite(STAR, { K: '#0a0d24', Y: '#3a4270', W: '#545e94' }),
    spring: makeSprite(SPRING, pal),
    springUp: makeSprite(SPRING_UP, pal),
    sign: makeSprite(SIGN, { K: '#0a0d24', Y: '#ffc83d' }),
    spikes: makeSprite(SPIKES, { K: '#0a0d24', W: '#e6f0ff', s: '#8fa3e0' }),
    owl: makeSprite(OWL, { K: '#0a0d24', B: '#7a6a58', b: '#e2d6c0', W: '#ffffff', Y: '#ffd23f', O: '#ff9a2a' }),
    penguin: makeSprite(PENGUIN, { K: '#0a0d24', B: '#1b2240', W: '#f4f8ff', O: '#ff9a2a' }),
    fetard: makeSprite(FETARD, { K: '#0a0d24', R: '#4ff0ff', W: '#ffffff', S: '#ffd9b8', P: '#ff4fd8', D: '#2a2f66' }),
    fetard2: makeSprite(FETARD2, { K: '#0a0d24', R: '#4ff0ff', W: '#ffffff', S: '#ffd9b8', P: '#ff4fd8', D: '#2a2f66' }),
    key: makeSprite(KEY, { K: '#0a0d24', Y: '#ffd23f' }),
  };
}
