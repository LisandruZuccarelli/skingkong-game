"""Applique la règle du drapeau unique (checkpoints.py) au niveau 1-1, écrit à la main en JS.
Les morceaux du 1-1 n'ont pas tous la même hauteur (lignes vides du haut omises) : on reconstruit la grille
comme parseLevel (tilemap.js), puis on ne réécrit que les caractères modifiés, à leur place."""
import os
import re
import sys
sys.path.insert(0, os.path.dirname(__file__))
from checkpoints import place_single, populate  # noqa: E402

path = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'levels', 'w1-1.js')
src = open(path, encoding='utf-8').read()
H = int(re.search(r'height:\s*(\d+)', src).group(1))
pat = re.compile(r'(String\.raw`\n)(.*?)(\n`)', re.S)
chunks = []  # (lignes d'origine, largeur, décalage x)
x0 = 0
grid = [''] * H
for m in pat.finditer(src):
    lines = [l for l in m.group(2).split('\n') if l.strip()]
    w = max(len(l) for l in lines)
    full = [''] * (H - len(lines)) + lines
    for y in range(H):
        grid[y] += full[y].ljust(w, '.')
    chunks.append((m.group(2).split('\n'), w, x0, len(lines)))
    x0 += w
cols = [[grid[y][x] for y in range(H)] for x in range(len(grid[0]))]
before = [r[:] for r in cols]
x = place_single(cols)
# deux marmottes pour découvrir les nouveaux ennemis (une seule fois : le fichier est réécrit à chaque build)
if not any(ch in 'mcru' for c in cols for ch in c):
    populate(cols, 'm', 2)
changes = [(cx, cy, cols[cx][cy]) for cx in range(len(cols)) for cy in range(H) if cols[cx][cy] != before[cx][cy]]
new_bodies = []
for raw, w, ox, n in chunks:
    lines = raw[:]
    top = H - n  # rangée de la première ligne non vide du morceau
    for cx, cy, ch in changes:
        if not (ox <= cx < ox + w):
            continue
        assert cy >= top, '1-1 : drapeau à placer dans une zone omise du morceau'
        idx = [i for i, l in enumerate(lines) if l.strip()][cy - top]
        l = lines[idx].ljust(cx - ox + 1, '.')
        lines[idx] = l[:cx - ox] + ch + l[cx - ox + 1:]
    new_bodies.append('\n'.join(lines))
it = iter(new_bodies)
src = pat.sub(lambda m: m.group(1) + next(it) + m.group(3), src)
open(path, 'w', encoding='utf-8').write(src)
print('1-1 : drapeau en colonne', x, 'sur', len(cols))
