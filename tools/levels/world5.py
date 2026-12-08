"""Monde 5 — La ville sous la neige : toits, rues, métro, grand magasin, inondation, pont des lumières.
Nouveautés : tuyaux vers des salles secrètes, blocs de Gaston (monture), montée des eaux, ennemis urbains
(livreurs à trottinette, pigeons, rats, ouvriers lanceurs) ; boss : la Vache (src/levels/b5.js)."""
import random
from builder import Level
from kit import rooftops, street, pipe_room, gblock, tower


def l5_1():
    L = Level('5-1', 'Les toits de la ville', 'city', 60, comment='Sauts de toit en toit, premier bloc de Gaston.')
    r = random.Random(51)
    L.run(3); L.on(3, 'P')
    s = L.run(8); L.sign(s + 2, 'BLOC GASTON : COGNE-LE PAR EN DESSOUS. EN SELLE, GASTON MANGE LES ENNEMIS ET TE PROTEGE D\'UN COUP')
    gblock(L, s + 6)
    street(L, 12, r, mobs='c')
    rooftops(L, 4, r, gap=(3, 4), dh=(0, 2), mob='m')
    # étoile 1 : enseigne en hauteur, au-dessus d'une rue (double saut)
    p = L.pit(4); L.set(p + 2, L.g - 7, '*'); L.coins(p, L.g - 5, 4)
    s = L.run(8); L.on(s + 4, 'C')
    rooftops(L, 3, r, gap=(3, 4), dh=(-2, 0), mob='c')
    street(L, 14, r, mobs='u')
    L.up(2); L.run(4); L.up(2); s = L.run(6)
    # étoile 2 : au bout d'un toit qui dépasse, sous une corniche
    L.block(s + 1, L.g - 5, 5, 1, '#'); L.set(s + 3, L.g - 1, '$'); L.set(s + 4, L.g - 6, '*')
    rooftops(L, 4, r, gap=(3, 4), dh=(-1, 1), mob='m')
    L.down(2); street(L, 10, r, mobs='c')
    # étoile 3 : derrière un tuyau, dans la cave d'un immeuble
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l5_2():
    L = Level('5-2', 'Le metro', 'city', 65, dark=0.35, comment='Tunnels sombres, rames inondées, salle secrète.')
    r = random.Random(52)
    L.run(3); L.on(3, 'P')
    s = L.run(10); L.on(s + 3, 'L'); L.on(s + 8, 'm')
    # tunnel 1 : plafond bas, pigeons et rats
    s = L.run(18); L.roof(s, 18, 4); L.on(s + 5, 'm'); L.on(s + 12, 'L')
    L.pit(4, water=True); s = L.run(8); L.roof(s, 8, 4)
    L.pit(5, water=True); L.coins(L.x - 4, L.g - 4, 3)
    s = L.run(10); L.on(s + 2, 'L'); L.on(s + 6, 'c')
    # étoile 1 : quai du haut (saut mural contre le pilier)
    L.block(s + 8, L.g - 9, 1, 9, '#'); L.girder(s + 5, L.g - 9, 3); L.set(s + 6, L.g - 10, '*')
    s = L.run(8); L.on(s + 4, 'C')
    s = L.run(20); L.roof(s, 20, 5); gblock(L, s + 4); L.on(s + 10, 'u'); L.on(s + 16, 'm')
    L.pit(4, water=True); L.run(3); L.pit(4, water=True); L.coins(L.x - 3, L.g - 4, 2)
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(8); L.on(s + 3, 'r')
    # étoile 3 : au-dessus des rails, entre deux pigeons
    p = L.pit(6, water=True); L.girder(p + 1, L.g - 4, 4); L.set(p + 2, L.g - 5, '*')
    s = L.run(12); L.on(s + 6, 'c'); L.on(s + 2, 'L')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l5_3():
    L = Level('5-3', 'Embouteillage', 'city', 70, comment='Rues encombrées, livreurs, clé cachée derrière un tuyau.')
    r = random.Random(53)
    L.run(3); L.on(3, 'P')
    street(L, 14, r, mobs='c')
    # voitures (blocs) à franchir
    for i in range(3):
        s = L.run(3); L.block(s, L.g - 2, 3, 2, '#'); L.coins(s, L.g - 3, 3); L.run(4)
    s = L.run(6); L.on(s + 3, 'u')
    # la clé est cachée : tuyau sous une enseigne, la salle a un parcours
    s = L.run(18); pipe_room(L, s + 4, 'K'); L.on(s + 1, 'N')
    s = L.run(8); L.on(s + 4, 'C')
    s = L.run(6); L.door(s + 3)
    street(L, 12, r, mobs='cu')
    # étoile 1 : sur le toit d'un bus (ressort)
    s = L.run(4); L.on(s + 1, 'S'); L.block(s + 4, L.g - 7, 6, 1, '#'); L.set(s + 6, L.g - 8, '*')
    L.run(6)
    rooftops(L, 3, r, gap=(3, 4), dh=(0, 2), mob='m')
    s = L.run(10); gblock(L, s + 3); L.on(s + 8, 'c')
    # étoile 2 : sous un pont, entre deux pics
    L.down(2); s = L.run(8); L.on(s + 2, '^'); L.on(s + 4, '*', 2); L.on(s + 6, '^')
    street(L, 12, r, mobs='u')
    # étoile 3 : haut d'un échafaudage de façade
    s = L.run(10); L.girder(s + 2, L.g - 3, 3); L.girder(s + 5, L.g - 6, 3); L.girder(s + 2, L.g - 9, 3); L.set(s + 3, L.g - 10, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l5_4():
    L = Level('5-4', 'Le grand magasin', 'city', 70, comment='Escalators (pentes), ascenseurs, rayons pleins de clients pressés.')
    r = random.Random(54)
    L.run(3); L.on(3, 'P')
    s = L.run(8); L.on(s + 4, 'L')
    # chargeur loin du trou : il ne doit pas coincer Kong qui attend l'ascenseur
    L.slope_up(4); s = L.run(14); L.on(s + 3, 'c')
    p = L.pit(10); L.set(p + 3, L.g - 1, 'V'); L.coins(p + 3, L.g - 7, 3)
    L.up(4); s = L.run(8); L.on(s + 3, 'u')
    # étoile 1 : rayon du haut, accessible par l'ascenseur
    L.girder(s + 4, L.g - 6, 4); L.set(s + 6, L.g - 7, '*')
    L.slope_down(6); s = L.run(12); gblock(L, s + 3); L.on(s + 9, 'm')
    s = L.run(8); L.on(s + 4, 'C')
    p = L.pit(10); L.set(p + 3, L.g, 'M'); L.coins(p + 3, L.g - 3, 4)
    L.slope_up(3); s = L.run(10); L.on(s + 5, 'c')
    # étoile 2 : cabine d'essayage (passage secret)
    L.up(3); s = L.run(10); L.block(s, L.g + 2, 10, 2, '.'); L.block(s, L.g + 2, 1, 2, 'H'); L.block(s + 9, L.g + 2, 1, 2, 'H'); L.set(s + 5, L.g + 3, '*')
    L.down(3); street(L, 12, r, mobs='u')
    L.slope_down(4); s = L.run(10); L.on(s + 4, 'm')
    p = L.pit(10); L.set(p + 3, L.g - 2, 'V')
    L.up(3); s = L.run(12); pipe_room(L, s + 3, '$')
    # étoile 3 : au sommet de la vitrine (saut mural)
    s = L.run(8); L.block(s + 2, L.g - 12, 1, 9, '#'); L.block(s + 5, L.g - 11, 1, 8, '#'); L.set(s + 3, L.g - 12, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l5_5():
    L = Level('5-5', 'Inondation', 'city', 75, rise={'speed': 20, 'gap': 10, 'start': 6},
              comment='Niveau vertical : l\'eau monte, grimpe sans traîner (elle ne te rattrape que sur une erreur).')
    tower(L, 18, random.Random(55), mobs='mu')
    L.no_mobs = True
    return L


def l5_6():
    L = Level('5-6', 'Le pont des lumieres', 'city', 75, wind=None, comment='Pont suspendu : tyroliennes, vent et livreurs.')
    r = random.Random(56)
    L.extra.pop('wind', None)
    L.run(3); L.on(3, 'P')
    street(L, 10, r, mobs='c')
    s = L.run(6); L.on(s + 3, 'z')
    L.pit(20); L.coins(L.x - 16, L.g - 4, 3)
    L.down(2); s = L.run(6); L.on(s + 2, 'z')
    s = L.run(4); L.on(s + 1, 'N')
    # étoile 1 : lâcher la tyrolienne sur une poutrelle
    L.pit(18); L.down(2); L.girder(L.x - 10, L.g - 5, 3); L.set(L.x - 9, L.g - 6, '*')
    s = L.run(8); L.on(s + 4, 'C')
    w0 = L.x
    rooftops(L, 4, r, gap=(3, 4), dh=(-1, 1), mob='c')
    L.wind(w0, L.x, -90)
    s = L.run(10); gblock(L, s + 3); L.on(s + 8, 'u')
    s = L.run(5); L.on(s + 2, 't')
    L.pit(16); L.up(6); s = L.run(5); L.on(s + 2, 't')
    # étoile 2 : sur le hauban (pilier du pont)
    s = L.run(10); L.block(s + 4, L.g - 9, 2, 9, '#'); L.set(s + 4, L.g - 10, '*')
    L.slope_down(6); street(L, 12, r, mobs='m')
    # étoile 3 : caisson sous le tablier (tuyau)
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


LEVELS = [l5_1, l5_2, l5_3, l5_4, l5_5, l5_6]
