# Mode Téléphone sans fil (SCRUM-130)

Le joueur A imite le son, B imite l'imitation de A, C celle de B, etc. À la fin, on réécoute la chaîne dans l'ordre et on voit la dérive de chaque maillon par rapport à l'original.

Tickets : SCRUM-133 (configurer), SCRUM-134 (jouer un maillon), SCRUM-135 (relayer les enregistrements), SCRUM-136 (révéler la chaîne).

## Flux

```mermaid
sequenceDiagram
    participant H as Hôte
    participant S as Serveur
    participant A as Joueur actif
    participant O as Autres joueurs
    H->>S: update_settings { mode: "telephone" }
    S-->>H: settings_updated (toute la salle)
    H->>S: start_game (3 joueurs minimum)
    S-->>A: phase_changed wheel (ordre de la chaîne)
    loop Chaque maillon
        S-->>A: phase_changed loading (chain.activePlayerId, chain.sourceUrl)
        A->>S: GET sourceUrl (original ou prise précédente)
        A->>S: ready
        S-->>A: phase_changed listening (startAt)
        S-->>A: phase_changed imitating
        A->>S: POST .../take puis imitation_submitted
        S-->>O: écran d'attente à chaque phase_changed
    end
    S-->>A: phase_changed reveal (un maillon par étape, dans l'ordre)
    S-->>O: phase_changed results
```

1. **Lobby** : l'hôte choisit le mode, diffusé à toute la salle dans `settings_updated`. `start_game` est refusé avec `NOT_ENOUGH_PLAYERS` sous 3 joueurs ; le front grise le bouton avant.
2. **Roue** : facultative, comme dans les autres modes. L'ordre de la chaîne est tiré au hasard à chaque manche et affiché dès la roue, ou dès le premier maillon sans elle.
3. **Maillons** : un seul joueur joue à la fois (`round.chain.activePlayerId`), en `loading`, `listening` puis `imitating`. Il écoute `round.chain.sourceUrl` : le son original pour le premier maillon, la prise du dernier maillon dont l'audio est stocké pour les suivants. Les autres voient un écran d'attente avec la chaîne et le compte à rebours, sans jamais charger la source.
4. **Relais** : la prise est envoyée en HTTP comme en classique, puis `imitation_submitted` passe au maillon suivant. Le serveur sert la prise source au maillon suivant pendant son tour ; les prises sont supprimées à l'entrée en `results`.
5. **Reveal** : une étape par maillon réussi, dans l'ordre de la chaîne. À la première étape, le front joue l'original puis la prise. Chaque maillon révélé montre son score par rapport à l'original et au maillon écouté, et la courbe de dérive.
6. **Résultats** : le classement compte le score de chaque maillon par rapport à ce que le joueur a écouté, règle de la roue appliquée.

Maillon manqué (pas prêt, pas de prise, joueur parti) : le joueur suivant écoute la même source. Un maillon soumis sans audio stocké est révélé avec son score seul et ne sert pas de source.

Messages et champs (`round.mode`, `round.chain`, `NOT_ENOUGH_PLAYERS`, `NOT_YOUR_TURN`) : [websocket.md](../protocole/websocket.md).

## Back

Règles, phases et format de `round.chain` : [`telephone-arabe.md`](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/telephone-arabe.md). Relais des prises : [`takes.md`](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/takes.md#téléphone-arabe-scrum-135).

## Front

Choix du mode, écrans d'attente et de reveal, lecture des sources : [`telephone-arabe.md`](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/telephone-arabe.md).
