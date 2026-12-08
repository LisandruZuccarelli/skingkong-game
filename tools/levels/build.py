"""Génère src/levels/wX-Y.js et src/levels/index.js. Usage : python3 tools/levels/build.py [--show 1-2]"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import world1  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'levels')
MODULES = [world1]
for name in ('world2', 'world3', 'world4', 'world5', 'world6', 'world7'):
    try:
        MODULES.append(__import__(name))
    except ImportError:
        pass

levels = [fn() for m in MODULES for fn in m.LEVELS]
# Temps cibles calibrés sur le bot de test (tools/levels/pars.json), voir README.
PARS = json.load(open(os.path.join(os.path.dirname(__file__), 'pars.json'), encoding='utf-8'))
for L in levels:
    L.par = PARS.get(L.id, L.par)
# Ennemis ajoutés à chaque niveau (types du monde, en alternance) : marmotte m, chargeur c, plongeur r, lanceur u
MOBS = {1: ('mc', 4), 2: ('rmu', 5), 3: ('cru', 5), 4: ('urc', 5), 5: ('crmu', 6), 6: ('ucrm', 6), 7: ('mcru', 6)}
for L in levels:
    if L.world in MOBS and not getattr(L, 'no_mobs', False):
        L.mob_plan = MOBS[L.world]
show = sys.argv[sys.argv.index('--show') + 1] if '--show' in sys.argv else None
for L in levels:
    if show and L.id != show:
        continue
    if show:
        print('\n'.join(L.rows()))
    print(L.write(OUT), len(L.cols), 'x', L.H)

# le niveau 1-1 est écrit à la main : on lui applique la même règle du drapeau unique
if not show:
    import fix_1_1  # noqa: E402,F401

# ---------- index.js ----------
WORLDS = [
    (1, "L'aube sur la station", 'dawn'),
    (2, 'La forêt dans la tempête', 'storm'),
    (3, 'Les glaciers éternels', 'glacier'),
    (4, "L'afterski sous les étoiles", 'night'),
    (5, 'La ville sous la neige', 'city'),
    (6, 'Le chantier ESTP', 'site'),
    (7, 'Le monde secret', 'secret'),
]
SECRET = 7
if not show:
    ids = ['1-1'] + [L.id for L in levels]
    ids.sort(key=lambda i: tuple(int(p) for p in i.split('-')))
    var = lambda i: 'w' + i.replace('-', '_')
    lines = ['// Généré par tools/levels/build.py : liste des niveaux, des mondes et règles de déblocage.']
    # un boss (src/levels/bN.js, écrit à la main) clôt chaque monde
    order = []
    for n, _, _ in WORLDS:
        order += [i for i in ids if i.startswith(f'{n}-')] + [f'{n}-B']
    var = lambda i: f'b{i[0]}' if i.endswith('-B') else 'w' + i.replace('-', '_')
    path = lambda i: f'./b{i[0]}.js' if i.endswith('-B') else f'./w{i}.js'
    lines += [f"import {var(i)} from '{path(i)}';" for i in order]
    lines.append('')
    lines.append(f"export const LEVELS = [{', '.join(var(i) for i in order)}];")
    ids = order
    lines.append('export const WORLDS = [')
    for n, name, theme in WORLDS:
        lv = [i for i in ids if i.startswith(f'{n}-')]
        if lv:
            lv_js = ', '.join(f"'{i}'" for i in lv)
            lines.append(f"  {{ n: {n}, name: {json.dumps(name, ensure_ascii=False)}, theme: '{theme}', levels: [{lv_js}] }},")
    lines.append('];')
    lines.append('''export const getLevel = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];
/** Monde secret (7) : un niveau par monde, ouvert quand toutes les étoiles de ce monde sont réunies. */
export const SECRET_WORLD = 7;
const stagesOf = (n) => LEVELS.filter((l) => l.world === n && !l.boss);
const starsOf = (save, l) => ((save.best || {})[l.id] && (save.best || {})[l.id].stars || []).filter(Boolean).length;
/** Étoiles d'un monde (ou de tout le jeu si n est omis) : { got, total }. */
export function starProgress(save, n) {
  const ls = n ? stagesOf(n) : LEVELS.filter((l) => !l.boss);
  return { got: ls.reduce((a, l) => a + starsOf(save, l), 0), total: ls.length * 3 };
}
/** Toutes les étoiles du monde n réunies ? */
export const worldComplete = (save, n) => { const p = starProgress(save, n); return p.total > 0 && p.got >= p.total; };
function secretOpen(id, save) {
  if (save.unlockAll) return true;
  if (id === SECRET_WORLD + '-B') { const p = starProgress(save); return p.got >= p.total; }
  return worldComplete(save, +id.split('-')[1]);
}
/** Niveau suivant dans l'ordre de la campagne (null après le dernier, ou si le suivant est un niveau secret fermé). */
export function nextLevelId(id, save = null) {
  const i = LEVELS.findIndex((l) => l.id === id);
  const n = i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
  if (!n) return null;
  if (n.world === SECRET_WORLD && (!save || !secretOpen(n.id, save))) return null;
  return n.id;
}
/**
 * Un niveau est ouvert si c'est le premier, si le précédent de la campagne est terminé,
 * ou si un niveau plus loin a déjà été terminé (sauvegardes d'avant l'ajout des boss).
 * Monde secret : voir secretOpen.
 */
export function isUnlocked(id, save) {
  if (save.unlockAll) return true;
  if (String(id).startsWith(SECRET_WORLD + '-')) return secretOpen(id, save);
  const i = LEVELS.findIndex((l) => l.id === id);
  const best = save.best || {};
  return i <= 0 || !!best[LEVELS[i - 1].id] || LEVELS.slice(i).some((l) => l.world !== SECRET_WORLD && best[l.id]);
}
/** Un monde est ouvert dès que son premier niveau l'est (monde secret : dès qu'un de ses niveaux l'est). */
export function worldUnlocked(n, save) {
  const w = WORLDS[n - 1];
  if (!w) return false;
  return n === SECRET_WORLD ? w.levels.some((id) => isUnlocked(id, save)) : isUnlocked(w.levels[0], save);
}
''')
    lines.append("export { default as DEMO_FX } from './demo-fx.js';\n")
    with open(os.path.join(OUT, 'index.js'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    print('index.js', len(ids), 'niveaux')
