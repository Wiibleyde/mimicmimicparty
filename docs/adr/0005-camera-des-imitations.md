# 0005 - Caméra des imitations : un seul joueur montré, choisi par le back

## Contexte

Voir un joueur imiter ajoute au jeu (SCRUM-240 à SCRUM-242), mais la caméra passe par le même salon LiveKit que la voix ([ADR 0004](0004-chat-vocal-livekit.md)). Elle ne doit ni rouvrir le micro pendant une prise, ni donner la réponse d'un Son mystère, ni montrer un joueur à des inconnus.

## Décision

- **Le back désigne un seul joueur** (`cameraPlayerId`) et donne le droit par source (`canPublishSources`). Micro et caméra ne sont jamais permis en même temps.
- **Reveal, plus l'imitation en Téléphone arabe.** En Classic et en Vote du public, tous imitent en même temps : la caméra du joueur révélé, pas de mosaïque. En Son mystère, aucune.
- **Joueurs du vocal seulement** : ni spectateurs, ni overlay. Le réglage `off`, une coupure par l'hôte et une sanction valent aussi pour la caméra.
- **Signalement sans image**, dans la file existante, par une colonne booléenne `camera` : l'ancienne version du back lit encore la table après un retour en arrière.

## Alternatives écartées

- Mosaïque de toutes les caméras pendant l'imitation : jusqu'à 7 vidéos reçues par joueur, et l'attention quitte la prise.
- Un salon LiveKit séparé pour la vidéo : deux connexions et deux jeux de droits à tenir.
- Nouvelle valeur d'enum pour le signalement : illisible par le back précédent.
- Joindre une capture au signalement : une preuve, mais un enregistrement de l'image d'un joueur.

## Conséquences

- Un modérateur juge un signalement de caméra sans preuve.
- LiveKit n'impose ni définition ni cadence : 480p et 15 images par seconde ne tiennent que pour notre client.
- La première image arrive une fraction de seconde après le début du tour, le temps que le droit soit appliqué.
