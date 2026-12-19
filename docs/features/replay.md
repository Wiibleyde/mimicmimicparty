# Fin de partie : titres et replay (SCRUM-222, SCRUM-223, SCRUM-225, SCRUM-226)

À l'entrée en `finished`, le serveur envoie dans l'ordre `phase_changed`, `leaderboard`, `favorites`, `titles` et `replay_takes`. L'écran de fin montre le classement, un titre à côté de chaque joueur titré, et les meilleures imitations à réécouter. Messages dans [websocket.md](../protocole/websocket.md).

## Titres

1. À chaque prise soumise, le back garde ses sous-scores (mélodie, rythme) et son retard moyen.
2. En fin de partie, il calcule les titres après le vote du plus drôle, un par joueur au plus.
3. Le front affiche les badges un par un. Il porte les libellés et les icônes, et ignore un `id` qu'il ne connaît pas.

## Replay

```mermaid
sequenceDiagram
    participant H as Hôte
    participant S as Serveur
    participant I as Invités
    Note over S: results : garde les 2 meilleures prises du round
    S->>H: replay_takes
    S->>I: replay_takes
    H->>S: replay_control { prise, positionMs, playing: true }
    S->>H: replay_state { startAt }
    S->>I: replay_state { startAt }
    Note over H,I: son original puis imitation à startAt
```

- En [Son mystère](son-mystere.md), les prises ne sont pas notées : aucune n'est conservée, et seul le titre du plus drôle peut être décerné.
- Chaque joueur peut aussi écouter seul, sans message au serveur.
- `startAt` est dans l'horloge du serveur, comme pour l'écoute d'une manche ([synchro-horloge.md](synchro-horloge.md), [lecture-synchronisee.md](lecture-synchronisee.md)). Un client en retard rejoint la lecture en cours.

## Conservation des enregistrements

| Prise                        | Supprimée                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| Non retenue                  | À la fin de la manche (`results`)                                                            |
| Parmi les meilleures         | Au retour au lobby, à la fermeture de la salle, au départ du joueur ou à sa demande          |
| Jointe à un signalement      | Copiée dans Garage et gardée pour la modération, voir [admin.md](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/admin.md) |

Les prises restent en mémoire du serveur et ne sont jamais écrites dans le stockage objet, sauf signalement. Elles ne sont conservées que si le joueur l'a accepté (SCRUM-254) : le lobby l'annonce avec une case « Garder mes meilleures imitations pour le replay », décochée par défaut, qui envoie `keep_takes { keep: true }`. Sans ce message, rien n'est gardé. Retirer l'accord (case décochée, ou « Supprimer mes imitations » à l'écran de fin) supprime les prises déjà gardées. L'accord disparaît au départ du joueur et à la fermeture de la salle ; il n'est pas redemandé après `play_again`. Si personne n'a accepté, l'écran de fin l'indique à la place de la liste.

## Back

[`game-phases.md`](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/game-phases.md#titres-automatiques-scrum-222) (règles des titres) et [`takes.md`](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/takes.md#replay-des-meilleures-prises-scrum-225) (sélection, conservation, synchronisation).

## Front

[`classement-final.md`](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/classement-final.md#titres-scrum-223) (écran de fin) et [`replay.md`](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/replay.md) (lecteur).
