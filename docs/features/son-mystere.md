# Son mystère

Mode de jeu `mystery` (epic SCRUM-132) : à chaque manche, un joueur imite un son secret et les autres devinent lequel c'était parmi plusieurs propositions.

## Flux d'une manche

1. `wheel`, seulement si l'hôte a activé la roue : elle tire la règle de la manche, l'écran affiche l'imitateur.
2. `loading`, `listening`, `imitating` : seul l'imitateur charge, écoute puis imite le son. Les devineurs voient qui joue et les sons proposés, jamais le son lui-même.
3. `guessing` (25 s) : la prise de l'imitateur est servie à tous, chaque devineur envoie `guess` (une seule réponse). La phase se termine quand tous ont répondu ou au délai.
4. `results` : bonne réponse, réponse de chacun et points de la manche.

Règles :

- 3 joueurs minimum, une manche par joueur dans l'ordre d'arrivée (`start_game.rounds` est ignoré). La manche d'un imitateur parti est sautée.
- 4 propositions : le son de la manche et 3 leurres tirés dans le catalogue de la partie, sauf les sons déjà joués. Le son d'une manche à venir peut servir de leurre : un son vu comme leurre peut être la réponse plus tard.
- Devineur : de 100 points (réponse immédiate) à 50 points (au délai) pour une bonne réponse, 0 sinon.
- Imitateur : 100 points multipliés par la part des devineurs présents qui ont trouvé.
- La roue s'applique aux points : « double » les double, « bonus » ajoute 50 points à un joueur qui a marqué.
- Sans prise enregistrée (délai de chargement ou d'imitation dépassé, imitateur parti dès la roue) ou sans devineur restant, la manche passe aux résultats sans points.

## Côté back

Transitions dans `src/game/core/mystery-steps.ts`, lecture d'état dans `mystery-selectors.ts`, points dans `mystery-scoring.ts`, message par joueur dans `src/ws/mystery-messages.ts`. Voir [son-mystere.md du back](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/son-mystere.md).

## Côté front

Vue de manche dans `src/lib/lobby/round-view.ts` (`mysteryWaiting`), textes et lignes de résultat dans `src/lib/mystery/mystery-view.ts`, écrans dans `src/components/custom/mystery/`, envoi de la réponse dans `src/hooks/lobby/use-lobby-guess.ts`.

Voir aussi le [protocole](../protocole/websocket.md) et l'[ADR 0003](../adr/0003-son-mystere-prise-enregistree.md).
