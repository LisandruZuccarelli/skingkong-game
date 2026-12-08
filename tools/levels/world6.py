"""Monde 6 — Le chantier ESTP : grues qui bougent (crochets en pendule), échafaudages, bétonnières, fouilles inondées.
Boss final de l'histoire : Gaston (src/levels/b6.js)."""
import random
from builder import Level
from kit import rooftops, street, pipe_room, gblock, tower, hooks, mixers


def l6_1():
    L = Level('6-1', 'Les fondations', 'site', 60, comment='Bétonnières, poutrelles et premier crochet de grue.')
    r = random.Random(61)
    L.run(3); L.on(3, 'P')
    s = L.run(8); L.sign(s + 2, 'BETONNIERE : ELLE CRACHE DU BETON DES DEUX COTES QUAND ELLE TREMBLE. POSE-TOI DESSUS OU PASSE VITE')
    mixers(L, 2, r)
    L.pit(4); s = L.run(8); L.on(s + 4, 'u')
    s = L.run(6); L.sign(s + 2, 'CROCHET DE GRUE : SAUTE SUR LA DALLE QUAND ELLE ARRIVE VERS TOI')
    hooks(L, 1, r)
    s = L.run(10); gblock(L, s + 3); L.on(s + 8, 'c')
    # étoile 1 : sur une palette de parpaings (saut mural)
    s = L.run(8); L.block(s + 2, L.g - 10, 1, 7, '#'); L.block(s + 5, L.g - 9, 1, 6, '#'); L.set(s + 3, L.g - 10, '*')
    s = L.run(8); L.on(s + 4, 'C')
    mixers(L, 2, r, gap=10)
    L.pit(4); L.up(2); s = L.run(8); L.on(s + 4, 'm')
    # étoile 2 : dans la fosse de la grue (tuyau)
    s = L.run(16); pipe_room(L, s + 3, '*')
    hooks(L, 2, r)
    # étoile 3 : au bout d'une poutrelle en porte-à-faux
    s = L.run(10); L.girder(s + 6, L.g - 4, 4); L.girder(s + 9, L.g - 7, 3); L.set(s + 10, L.g - 8, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l6_2():
    L = Level('6-2', 'Les grues', 'site', 70, comment='Crochets de grue qui se balancent au-dessus du vide.')
    r = random.Random(62)
    L.run(3); L.on(3, 'P')
    s = L.run(8); gblock(L, s + 4)
    hooks(L, 2, r)
    s = L.run(8); L.on(s + 4, 'c')
    hooks(L, 3, r)
    # étoile 1 : au-dessus du dernier crochet
    L.set(L.x - 5, L.g - 9, '*')
    s = L.run(8); L.on(s + 4, 'C')
    mixers(L, 1, r)
    L.up(2); hooks(L, 2, r); L.down(2)
    s = L.run(10); L.on(s + 3, 'u'); L.on(s + 8, 'm')
    # étoile 2 : tuyau dans la base de la grue
    s = L.run(16); pipe_room(L, s + 3, '*')
    hooks(L, 3, r)
    # étoile 3 : ressort vers la cabine du grutier
    s = L.run(6); L.on(s + 2, 'S'); L.block(s + 4, L.g - 9, 5, 1, '#'); L.set(s + 6, L.g - 10, '*')
    L.run(4)
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l6_3():
    L = Level('6-3', 'Les echafaudages', 'site', 80, comment='Escalade sur les poutrelles, clé derrière un tuyau, porte de chantier.')
    r = random.Random(63)
    L.run(3); L.on(3, 'P')
    s = L.run(16); pipe_room(L, s + 3, 'K')
    for k in range(3):
        s = L.run(10); L.girder(s + 1, L.g - 3, 4); L.girder(s + 5, L.g - 6, 4)
        L.up(5); L.run(1)
    s = L.run(8); L.on(s + 4, 'm')
    # étoile 1 : niveau supérieur de l'échafaudage
    L.girder(s + 1, L.g - 4, 3); L.girder(s + 4, L.g - 7, 3); L.set(s + 5, L.g - 8, '*')
    s = L.run(6); L.door(s + 3)
    s = L.run(8); L.on(s + 4, 'C')
    mixers(L, 1, r)
    L.down(6); s = L.run(10); gblock(L, s + 3); L.on(s + 8, 'c')
    hooks(L, 2, r)
    # étoile 2 : planche entre deux échafaudages (double saut)
    p = L.pit(6); L.girder(p + 2, L.g - 6, 2); L.set(p + 2, L.g - 7, '*')
    s = L.run(10); L.on(s + 5, 'u')
    for k in range(2):
        s = L.run(8); L.girder(s + 2, L.g - 3, 4)
        L.up(3); L.run(1)
    # étoile 3 : derrière la bâche (faux mur)
    s = L.run(10); L.block(s + 6, L.g - 3, 1, 3, 'H'); L.block(s + 6, L.g - 10, 1, 7, '#'); L.set(s + 8, L.g - 1, '*')
    L.run(4)
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l6_4():
    L = Level('6-4', 'Les fouilles inondees', 'site', 85, rise={'speed': 22, 'gap': 10, 'start': 6},
              comment='Niveau vertical : la fouille se remplit d\'eau ; grimpe sans traîner.')
    tower(L, 22, random.Random(64), mobs='mcu')
    L.no_mobs = True
    return L


def l6_5():
    L = Level('6-5', 'La coulee', 'site', 55, avalanche={'speed': 118, 'lag': 260},
              comment='Le béton frais dévale le chantier : fonce !')
    r = random.Random(65)
    L.run(3); L.on(3, 'P')
    L.run(8); L.slope_down(4); L.run(3); L.pit(3); L.run(5)
    mixers(L, 1, r)
    L.slope_down(5); L.run(2); L.pit(4); s = L.run(6); L.on(s + 3, 'm')
    # étoile 1 : poutrelle haute au-dessus d'un trou
    p = L.pit(5); L.girder(p + 1, L.g - 6, 3); L.set(p + 2, L.g - 7, '*')
    s = L.run(6); L.on(s + 3, 'C')
    L.crumble(5); L.run(3); L.slope_down(6); L.run(3); L.pit(5); L.coins(L.x - 4, L.g - 4, 3)
    s = L.run(8); gblock(L, s + 3)
    L.run(4); L.up(2); L.run(4); L.up(2); s = L.run(6)
    # étoile 2 : en haut d'un tas de sable (ressort)
    L.on(s + 1, 'S'); L.girder(s + 3, L.g - 9, 3); L.set(s + 4, L.g - 10, '*')
    L.slope_down(8); L.run(2); L.pit(6); L.run(3); L.on(L.x - 1, 'c')
    L.crumble(4); L.run(2); L.crumble(4); L.run(4)
    # étoile 3 : entre deux pics, sur la route
    s = L.run(6); L.on(s + 1, '^'); L.on(s + 2, '*', 3); L.on(s + 3, '^')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l6_6():
    L = Level('6-6', 'Le sommet de la tour', 'site', 85, comment='Ascension finale : crochets, télésiège de chantier, Gaston.')
    r = random.Random(66)
    L.run(3); L.on(3, 'P')
    s = L.run(8); gblock(L, s + 4)
    s = L.run(5); L.on(s + 2, 't')
    L.pit(16); L.up(8); s = L.run(5); L.on(s + 2, 't')
    s = L.run(8); L.on(s + 4, 'u')
    hooks(L, 2, r)
    # étoile 1 : sur le contrepoids de la grue
    L.set(L.x - 4, L.g - 9, '*')
    s = L.run(8); L.on(s + 4, 'C')
    mixers(L, 2, r)
    for k in range(2):
        s = L.run(8); L.girder(s + 2, L.g - 3, 4)
        L.up(3); L.run(1)
    s = L.run(10); L.on(s + 5, 'c')
    hooks(L, 3, r)
    # étoile 2 : salle des machines (tuyau)
    s = L.run(16); pipe_room(L, s + 3, '*')
    # étoile 3 : antenne au sommet (saut mural)
    s = L.run(8); L.block(s + 2, L.g - 12, 1, 9, '#'); L.block(s + 5, L.g - 11, 1, 8, '#'); L.set(s + 3, L.g - 12, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


LEVELS = [l6_1, l6_2, l6_3, l6_4, l6_5, l6_6]
