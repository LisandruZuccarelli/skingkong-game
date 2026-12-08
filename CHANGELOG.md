# Changelog

## Skins dessinés et nouvelle icône
- Les skins de la boutique sont remplacés par les 8 skins de `skin.pdf` (Chimpanzini, Vache, Kong d'or, Hello Skiprout, Skinosaure, Renard bizarre, Salopard, Gaston), dessinés d'un bloc ; Kong classique reste offert.
- Prix des skins x5 (1 500 à 9 000 forfaits). Les anciens skins achetés sont remboursés une fois au prix payé.
- Nouveaux accessoires : masque de ski bleu, masque en or, chapka bleue (même effet que la chapka) ; la chapka prend le dessin du PDF.
- Nouvelle icône (écran d'accueil, onglet).

## Liste d'améliorations (lots 1 à 6)

### Lot 1 : sensations de jeu
- Le saut n'est plus perdu pendant un gel d'impact (hit-stop) : il part dans le tampon de saut. Plus de gel à la collecte.
- Carte des mondes : les flèches de changement de monde ont leur propre colonne.

### Lot 2 : classements et règles
- Classements Général, Par niveau, Du jour et Infini (puis Horde au lot 5).
- Chrono remis à 0 à chaque chute : un temps compté depuis le drapeau est partiel (ni record, ni classement).
- Compteur de chutes permanent dans le HUD ; un seul drapeau par niveau.
- « Modes bonus » devient « Mini-jeux » ; Speedrun supprimé ; système d'amis supprimé.
- Tag en base pour Mayo et Ritonlekong (`supabase/v2.sql`).

### Lot 3 : ennemis et modes
- Nouveaux ennemis : marmotte, chargeur, plongeur, lanceur (look selon le thème), placés automatiquement.
- Niveau du jour plus exigeant (validé sur 400 jours).
- Infini : l'avalanche va moins vite que Kong et ne rattrape que sur les erreurs ; jauge ; crescendo après 550 m.

### Lot 4 : boss et apparence
- Le Léopard des neiges remplace le Yéti au monde 1.
- Sprite de Kong refait ; skins chat, dino, renard, léopard, luge ; Chapka (vent −35 %) et Bob (voile du blizzard −50 %).
- Prix revus à la hausse (achats conservés) ; gorilles sur les crêtes du décor.

### Lot 5 : nouveaux mondes, histoire, mini-jeux
- **Mondes 5 (Ville), 6 (Chantier ESTP) et 7 (secret)** : 18 niveaux et 3 boss.
  - Mécaniques : tuyaux, blocs de Gaston et monture, crochets de grue, bétonnières, montée des eaux.
  - Boss : la Vache folle (charges, ruades, bouses), Gaston (bonds, parpaings, frappe au sol), Gaston vraie forme (plus grand, plus rapide, 9 coups).
  - Les ennemis placés automatiquement évitent les bords de vide dans les mondes 5 à 7 ; trois ennemis posés à la main ont été déplacés (5-4, 7-2, 7-3).
- **Clés cachées** dans des salles sous le sol (tuyau) en 2-3, 2-6, 3-6, 4-4 et 4-6 ; blocs de Gaston en 1-2, 2-2, 3-2 et 4-1.
- **Histoire** en 7 chapitres : cinématique après chaque boss, bouton PASSER, menu HISTOIRE, `save.story`.
- **Monde secret** : étoiles par monde sur la carte, monde 7 caché tant qu'il est fermé, ce qu'il faut réunir affiché sur chaque niveau secret, ligne « monde secret » dans le profil.
- **Mini-jeux** : « 1 gorille vs 100 humains » (vagues, une vie, classement Horde) et « 1 gorille vs 1 humain » (duel contre le Rival).

### Lot 6 : validation
- Zone protégée de 3 cases autour du départ et du drapeau : les ennemis qui marchent y font demi-tour. Avant, en 3-6, 4-1, 4-6, 5-1, 5-3, 5-6, 7-4 et 7-5, un ennemi en patrouille pouvait tuer Kong en boucle à la réapparition.
- Horde : un humain écrasé ne compte qu'une fois ; plus de points au temps (le camping bloquait les vagues tout en rapportant des points).
- Duel : le Rival ne blesse au contact que quand il fonce en ski ; ses boules de neige ont le rythme des parpaings de Gaston.
- Le bot peut jouer les mini-jeux (`level=DUEL`, `level=HORDE`).
- Tests : 683 au vert (physique, accessibilité de chaque niveau, boss, histoire, mini-jeux, anti-triche).
- Bot étendu aux mondes 5 à 7 : tuyaux et clés enterrées, temps plus long pour les boss.

### Choix d'interprétation
- Suppression complète du système d'amis.
- Temps partiel depuis le drapeau.
- Effets de la Chapka (vent −35 %) et du Bob (voile du blizzard −50 %).
- Mayo et Ritonlekong sont traités comme des pseudos (tag en base).
- Pas de nouveaux morceaux de musique : les mondes 5 à 7 réutilisent les musiques existantes.
- Certains niveaux du monde 4, déjà chargés, ne reçoivent pas d'ennemi ajouté.
- Histoire : la trahison est annoncée à la fin du monde 5 et Gaston est le boss du monde 6.
- Horde : 10 points par humain + 20 par vague nettoyée, rien au temps (sinon on gagne des points en campant) ; 100 humains au total.

### Limites connues
- Le bot de test ne sait pas encore utiliser les crochets de grue, la montée des eaux ni la monture, ni franchir les piques des salles à clé : ces niveaux sont validés par l'analyse d'accessibilité (`reach.mjs`), pas par une partie automatique.
- 2-3, 2-6, 3-6, 4-4 et 4-6 sont plus longs : leurs anciens records et fantômes ne sont plus comparables.

### À exécuter dans Supabase après la fusion
1. `supabase/v2.sql` (scores, classements, suppression des amis, tags).
2. `supabase/levels.sql` (limites anti-triche des 49 niveaux).
