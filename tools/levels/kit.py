"""Boîte à outils des mondes 5 à 7 (Ville, Chantier, Monde secret) : segments réutilisables posés avec le builder.
Chaque fonction avance le curseur du niveau (comme les segments de builder.py) sauf mention contraire."""
import random


def rooftops(L, n, rnd, gap=(3, 5), dh=(-2, 2), width=(6, 10), lamp=True, mob=None):
    """Toits d'immeubles séparés par des rues (trous) : sauter de toit en toit."""
    for i in range(n):
        L.pit(rnd.randint(*gap))
        d = rnd.randint(*dh)
        if d > 0:
            L.up(min(d, 2))
        elif d < 0:
            L.down(-d)
        s = L.run(rnd.randint(*width))
        if lamp and i % 2 == 0:
            L.on(s + 1, 'N' if rnd.random() < 0.5 else 'L')
        if mob and i % 2 == 1:
            L.on(s + 3, mob)


def street(L, w, rnd, mobs='cu', lamps=True):
    """Rue plate avec réverbères et un ou deux ennemis."""
    s = L.run(w)
    if lamps:
        for x in range(s + 2, s + w - 2, 7):
            L.on(x, 'L')
    if mobs:
        L.on(s + w // 2, rnd.choice(mobs))
    return s


def pipe_room(L, x, content='K', course=True):
    """Tuyau posé sur le sol en colonne x, menant à une salle secrète creusée sous le sol (parcours dédié),
    avec un tuyau de sortie pour remonter. Le contenu (clé, étoile...) est au bout du parcours.
    Indice discret : une petite traînée de forfaits qui « tombe » vers le tuyau (et la flèche du tuyau)."""
    g = L.ground(x)
    L.set(x, g - 1, 'Q')
    L.set(x - 2, g - 2, '$'); L.set(x - 3, g - 3, '$')
    top, floor = g + 4, g + 9
    for i in range(-3, 15):
        for r in range(top, floor):
            L.set(x + i, r, '.')
    # sortie (tuyau d'arrivée en bas à gauche de la salle) et parcours : pics + poutrelle, puis le contenu
    L.set(x - 1, floor - 1, 'q')
    if course:
        L.set(x + 4, floor - 1, '^'); L.set(x + 5, floor - 1, '^')
        L.girder(x + 3, floor - 3, 4)
        L.set(x + 8, floor - 1, '^')
    for i in range(3):
        L.set(x + 1 + i, floor - 2, '$')
    L.set(x + 12, floor - 1, content)
    L.set(x + 10, floor - 2, '$'); L.set(x + 11, floor - 3, '$')


def gblock(L, x, dy=4):
    """Bloc de Gaston au-dessus du sol (à cogner par en dessous)."""
    L.set(x, L.ground(x) - dy, 'Y')


def hooks(L, n, rnd, gap=7):
    """Trou franchi par n crochets de grue qui se balancent (sauter de dalle en dalle)."""
    p = L.pit(n * gap + 2)
    for i in range(n):
        L.set(p + 3 + i * gap, L.g - 1 - rnd.randint(0, 1), 'W')
    L.coins(p + 2, L.g - 6, 3)
    return p


def mixers(L, n, rnd, gap=9):
    """Plat avec n bétonnières qui crachent du béton (préavis : le tambour tremble)."""
    s = L.run(n * gap + 4)
    for i in range(n):
        L.on(s + 4 + i * gap, 'B')
    return s


def tower(L, floors, rnd, mobs='mu', wide=24):
    """Tour verticale (montée des eaux) : planchers tous les 3 rangs, ouverture en alternance à gauche et
    à droite, poutrelles traversables par en dessous. Écrit directement la grille du niveau."""
    H = floors * 3 + 14
    W = wide + 4
    cols = [['.'] * H for _ in range(W)]
    for x in range(W):
        for y in range(H - 2, H):
            cols[x][y] = '#'
    for y in range(H):
        for x in (0, 1, W - 2, W - 1):
            cols[x][y] = '#'
    cols[4][H - 3] = 'P'
    stars = 0
    for f in range(1, floors + 1):
        y = H - 2 - f * 3
        left = f % 2 == 1
        hole = list(range(2, 7)) if left else list(range(W - 7, W - 2))
        for x in range(2, W - 2):
            if x in hole:
                continue
            cols[x][y] = '-' if rnd.random() < 0.75 else '#'
        # forfaits, ennemis, pièges
        for x in range(8, W - 8, 4):
            if rnd.random() < 0.4 and cols[x][y - 1] == '.':
                cols[x][y - 1] = '$'
        if f % 3 == 0 and f < floors - 1:
            mx = rnd.randint(9, W - 10)
            cols[mx][y - 1] = rnd.choice(mobs)
        if f % 4 == 2:
            sx = rnd.randint(9, W - 10)
            if cols[sx][y - 1] == '.':
                cols[sx][y - 1] = '^'
        # étoiles dans des recoins (au bout du plancher, côté fermé)
        if f in (floors // 4, floors // 2, (3 * floors) // 4) and stars < 3:
            sx = W - 4 if left else 3
            cols[sx][y - 1] = '*'
            stars += 1
        if f == floors // 2:
            cx = W // 2
            cols[cx][y - 1] = 'C' if cols[cx][y] in '#-' else cols[cx][y - 1]
    # sommet : plancher complet et arrivée
    y = H - 2 - (floors + 1) * 3
    for x in range(2, W - 2):
        cols[x][y] = '#'
    for x in range(2, 7):
        cols[x][y] = '-'
    cols[W // 2][y - 1] = 'G'
    L.cols = cols
    L.H = H
    return L
