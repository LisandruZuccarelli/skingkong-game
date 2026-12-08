"""Monde secret — un niveau par monde, débloqué en ramassant TOUTES les étoiles de ce monde. Niveaux exigeants
qui mélangent les mécaniques de toute l'aventure. Le boss secret (Gaston, vraie forme, src/levels/b7.js) s'ouvre
quand toutes les étoiles du jeu sont réunies."""
import random
from builder import Level
from kit import rooftops, street, pipe_room, gblock, tower, hooks, mixers


def gauntlet(L, r, mobs, n=4):
    """Enchaînement exigeant : trous, pics par paires, glace friable, ennemis."""
    for i in range(n):
        L.pit(r.randint(3, 5))
        s = L.run(r.randint(6, 9))
        if i % 2 == 0:
            L.on(s + 2, '^'); L.on(s + 3, '^')
        else:
            L.on(s + 4, r.choice(mobs))
        if i % 3 == 2:
            L.crumble(4)


def l7_1():
    L = Level('7-1', 'Le sommet interdit', 'secret', 80, comment='Secret du monde 1 : pentes, glace friable et tyroliennes, sans répit.')
    r = random.Random(71)
    L.run(3); L.on(3, 'P')
    L.run(6); L.slope_down(6); L.run(2); L.pit(5)
    gauntlet(L, r, 'mc')
    s = L.run(6); L.on(s + 3, 'z'); L.pit(20); L.down(2); s = L.run(5); L.on(s + 1, 'z')
    p = L.pit(5); L.girder(p + 1, L.g - 6, 3); L.set(p + 2, L.g - 7, '*')
    s = L.run(8); L.on(s + 4, 'C')
    L.crumble(6); L.run(2); L.crumble(6); L.run(3)
    gauntlet(L, r, 'mcr')
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(8); L.block(s + 2, L.g - 13, 1, 10, '#'); L.block(s + 5, L.g - 12, 1, 9, '#'); L.set(s + 3, L.g - 13, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l7_2():
    L = Level('7-2', 'La foret maudite', 'secret', 85, dark=0.4, comment='Secret du monde 2 : vent, hiboux et clé bien cachée.')
    r = random.Random(72)
    L.run(3); L.on(3, 'P')
    w0 = L.x
    gauntlet(L, r, 'ro', 3)
    L.wind(w0, L.x, -110)
    s = L.run(16); pipe_room(L, s + 3, 'K')
    # pas de hibou devant la porte : on y repasse deux fois (aller chercher la clé dans le tuyau, revenir)
    s = L.run(12); L.door(s + 10)
    p = L.pit(6); L.girder(p + 2, L.g - 6, 2); L.set(p + 2, L.g - 7, '*')
    s = L.run(8); L.on(s + 4, 'C')
    w0 = L.x
    gauntlet(L, r, 'urm', 4)
    L.wind(w0, L.x, 90)
    s = L.run(10); L.block(s + 1, L.g - 5, 5, 1, '#'); L.set(s + 3, L.g - 6, '*'); L.on(s + 7, 'u')
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l7_3():
    L = Level('7-3', 'Le glacier noir', 'secret', 80, comment='Secret du monde 3 : glace, eau glacée, plateformes verticales.')
    r = random.Random(73)
    L.run(3); L.on(3, 'P')
    L.ice(10); L.pit(4, water=True); L.ice(14); L.on(L.x - 11, 'c')
    p = L.pit(10, water=True); L.set(p + 3, L.g - 1, 'V')
    L.up(4); s = L.run(6); L.set(s + 3, L.g - 7, '*'); L.girder(s + 2, L.g - 6, 3)
    gauntlet(L, r, 'cr', 3)
    s = L.run(8); L.on(s + 4, 'C')
    L.ice(12); L.on(L.x - 6, 'm'); L.pit(5, water=True); L.ice(6)
    p = L.pit(10, water=True); L.set(p + 3, L.g, 'M'); L.set(p + 5, L.g - 4, '*')
    gauntlet(L, r, 'cur', 3)
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l7_4():
    L = Level('7-4', 'L\'after secret', 'secret', 85, dark=0.5, comment='Secret du monde 4 : lasers et fêtards dans le noir.')
    r = random.Random(74)
    L.run(3); L.on(3, 'P')
    s = L.run(12); L.on(s + 2, 'L'); L.set(s + 6, L.g - 6, 'j'); L.on(s + 9, 'f')
    gauntlet(L, r, 'fu', 3)
    s = L.run(14); L.set(s + 3, L.g - 6, 'j'); L.set(s + 8, L.g - 6, 'j'); L.on(s + 12, 'L')
    p = L.pit(5); L.girder(p + 1, L.g - 6, 3); L.set(p + 2, L.g - 7, '*')
    s = L.run(8); L.on(s + 4, 'C')
    gauntlet(L, r, 'fcr', 4)
    s = L.run(10); L.block(s + 2, L.g - 12, 1, 9, '#'); L.block(s + 5, L.g - 11, 1, 8, '#'); L.set(s + 3, L.g - 12, '*')
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


def l7_5():
    L = Level('7-5', 'Les egouts', 'secret', 80, rise={'speed': 24, 'gap': 9, 'start': 6},
              comment='Secret du monde 5 : les égouts débordent, grimpe vite.')
    tower(L, 24, random.Random(75), mobs='mcu')
    L.no_mobs = True
    return L


def l7_6():
    L = Level('7-6', 'La grue fantome', 'secret', 90, comment='Secret du monde 6 : crochets, bétonnières et Gaston.')
    r = random.Random(76)
    L.run(3); L.on(3, 'P')
    s = L.run(8); gblock(L, s + 4)
    hooks(L, 3, r)
    mixers(L, 2, r, gap=8)
    L.set(L.x - 6, L.g - 8, '*')
    gauntlet(L, r, 'ucr', 3)
    s = L.run(8); L.on(s + 4, 'C')
    hooks(L, 4, r)
    s = L.run(16); pipe_room(L, s + 3, '*')
    s = L.run(6); L.on(s + 2, 'S'); L.block(s + 4, L.g - 9, 5, 1, '#'); L.set(s + 6, L.g - 10, '*')
    L.run(4)
    s = L.run(6); L.on(s + 3, 'G')
    L.finish()
    return L


LEVELS = [l7_1, l7_2, l7_3, l7_4, l7_5, l7_6]
