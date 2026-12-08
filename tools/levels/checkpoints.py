"""Un seul drapeau de contrôle (C) par niveau, placé au milieu du niveau sur un endroit sûr.

Règle : on retire tous les drapeaux, puis on cherche la colonne la plus proche du milieu qui :
 - a un sol plat et ferme (neige, roche ou glace, pas de glace friable ni d'eau) sur 5 colonnes ;
 - a au moins 4 cases libres au-dessus (pas dans un tunnel étroit) ;
 - n'a ni piège ni ennemi à moins de 4 colonnes (on ne réapparaît jamais dans le danger).
On garde d'abord le drapeau du level design le plus proche du milieu s'il est à moins de 20 % du milieu ;
sinon on cherche dans le quart central ; repli : le drapeau d'origine le plus proche du milieu.
"""
SOLID = set('#=xHO')
GROUND = set('#=')
DANGER = set('^eopfIljmcrbuTYQWA')  # pièges, ennemis (anciens et nouveaux), stalactites, lasers
FREE = set('.$?')  # forfaits et panneaux n'empêchent pas de réapparaître


def ground_row(c):
    r = len(c) - 1
    while r >= 0 and c[r] in '#=x/\\Ow':
        r -= 1
    return r + 1


def safe(cols, x):
    W, H = len(cols), len(cols[0])
    if x < 8 or x > W - 9:
        return False
    g = ground_row(cols[x])
    if g >= H or g < 7:
        return False
    for i in range(x - 2, x + 3):
        c = cols[i]
        if ground_row(c) != g or c[g] not in GROUND:
            return False
        if any(c[r] not in FREE for r in range(g - 4, g)):
            return False
    for i in range(max(0, x - 4), min(W, x + 5)):
        if any(cols[i][r] in DANGER for r in range(max(0, g - 6), min(H, g + 1))):
            return False
    return True


def place_single(cols):
    old = [(x, y) for x, c in enumerate(cols) for y, ch in enumerate(c) if ch == 'C']
    if not old:
        return None
    for x, y in old:
        cols[x][y] = '.'
    W = len(cols)
    mid = W // 2
    # un drapeau du level design proche du milieu est gardé : il précède en général un passage difficile
    x, y = min(old, key=lambda o: abs(o[0] - mid))
    if abs(x - mid) <= W * 0.2:
        cols[x][y] = 'C'
        return x
    for d in range(0, W // 4):
        for x in (mid - d, mid + d):
            if 0 <= x < W and cols[x][ground_row(cols[x]) - 1] == '.' and safe(cols, x):
                cols[x][ground_row(cols[x]) - 1] = 'C'
                return x
    x, y = min(old, key=lambda o: abs(o[0] - mid))
    cols[x][y] = 'C'
    return x


# ---------------------------------------------------------------------------
# Ennemis ajoutés automatiquement (refonte : plus d'ennemis, nouveaux types)
# ---------------------------------------------------------------------------
KEEP_AWAY = set('PCG^eopfIljmcruSK*OzVMt?D')


def _flat(cols, x, g, half):
    for i in range(x - half, x + half + 1):
        if i < 0 or i >= len(cols):
            return False
        c = cols[i]
        if ground_row(c) != g or c[g] not in GROUND:
            return False
        if any(c[r] not in FREE for r in range(g - 3, g)):
            return False
    return True


def _clear(cols, x, g, dist, away=KEEP_AWAY):
    H = len(cols[0])
    for i in range(max(0, x - dist), min(len(cols), x + dist + 1)):
        if any(cols[i][r] in away for r in range(max(0, g - 7), min(H, g + 1))):
            return False
    return True


REQ = {'m': (2, 5), 'u': (3, 6), 'c': (4, 5)}  # demi-largeur de sol plat, écart minimal aux dangers


def _open(cols, x, g, half, rows):
    """Zone dégagée : aucune case pleine (mur, plafond, porte) sur `rows` cases au-dessus du sol, sur ±half colonnes.
    On ne place jamais d'ennemi là où Kong doit s'arrêter, grimper ou sauter contre un mur."""
    for i in range(x - half, x + half + 1):
        if i < 0 or i >= len(cols):
            return False
        if any(cols[i][r] in '#=xHO-' for r in range(max(0, g - rows), g)):
            return False
    return True


def _edge_safe(cols, x, g, r=8):
    """Pas de trou, d'eau ni de plateforme mobile à moins de r colonnes : un ennemi ne doit pas coincer Kong
    au bord d'un vide pendant qu'il attend une plateforme."""
    for c in range(max(0, x - r), min(len(cols), x + r + 1)):
        col = cols[c]
        if any(ch in 'wVH' for ch in col):
            return False
        if abs(ground_row(col) - g) > 3:
            return False
    return True


def _spot(cols, x, kind, edges=False):
    H = len(cols[0])
    g = ground_row(cols[x])
    if g >= H or g < 11:
        return None
    if edges and not _edge_safe(cols, x, g):
        return None
    if kind == 'r':
        # oiseau : sol plat dessous et grand ciel dégagé (il pique sur Kong après son cri)
        if not _flat(cols, x, g, 3) or not _open(cols, x, g, 5, 11):
            return None
        return g if _clear(cols, x, g, 6) else None
    half, dist = REQ[kind]
    if not _open(cols, x, g, half + 3, 8):
        return None
    return g if _flat(cols, x, g, half) and _clear(cols, x, g, dist) else None


def populate(cols, kinds, count, edges=False):
    """Ajoute `count` ennemis répartis le long du niveau (types `kinds` en alternance ; si un type ne trouve pas
    de place près de sa cible, on essaie les autres), sur des endroits sûrs : sol plat, ciel dégagé pour les
    oiseaux, loin du départ, du drapeau, de l'arrivée, des pièges et des autres ennemis (14 colonnes au moins).
    Déterministe : même niveau = mêmes placements. Renvoie la liste des (x, type) posés."""
    W = len(cols)
    placed = []
    for i in range(count):
        target = int(W * (i + 1) / (count + 1))
        order = kinds[i % len(kinds):] + kinds[:i % len(kinds)]
        found = None
        for kind in order:
            for d in range(0, W // (count + 1)):
                for x in (target - d, target + d):
                    if x < 16 or x > W - 16 or any(abs(x - px) < 14 for px, _ in placed):
                        continue
                    g = _spot(cols, x, kind, edges)
                    if g is not None:
                        found = (x, g, kind)
                        break
                if found:
                    break
            if found:
                break
        if not found:
            continue
        x, g, kind = found
        cols[x][g - 7 if kind == 'r' else g - 1] = kind
        placed.append((x, kind))
    # seconde passe : au moins 2 ennemis ajoutés par niveau (marmottes, les moins dangereuses : préavis long)
    x = 20
    while len(placed) < min(2, count) and x < W - 20:
        g = ground_row(cols[x])
        if (g < len(cols[0]) and g >= 11 and not any(abs(x - px) < 14 for px, _ in placed)
                and _flat(cols, x, g, 2) and _open(cols, x, g, 3, 5) and _clear(cols, x, g, 4, '^eopfIljmcruPCGOK')):
            cols[x][g - 1] = 'm'
            placed.append((x, 'm'))
            x += 30
        x += 1
    return placed
