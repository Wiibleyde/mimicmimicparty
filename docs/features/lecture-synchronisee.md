# Lecture synchronisée du son (SCRUM-39)

Le serveur fixe une heure de lecture commune pour que le son démarre au même instant chez tous les joueurs. Chaque client la convertit en heure locale grâce à son décalage d'horloge (voir [synchro-horloge.md](synchro-horloge.md)) et planifie la lecture.

## Heure de départ, côté back (SCRUM-84)

Au démarrage du round (tous les joueurs prêts ou délai de chargement dépassé, voir [chargement-manche.md](chargement-manche.md)), le serveur calcule :

```
startAt = Date.now() du serveur + ROUND_START_DELAY_MS
```

et diffuse `round_started { roundId, startAt }`. `startAt` est en millisecondes Unix, heure du serveur. Logique dans `src/game/runtime/room-manager.ts`, messages dans `src/ws/handler.ts`.

La marge laisse à `round_started` le temps d'arriver chez tous les joueurs avant `startAt`. Elle doit couvrir le RTT du joueur le plus lent.

| Variable               | Défaut | Rôle                                            |
| ---------------------- | ------ | ----------------------------------------------- |
| `ROUND_START_DELAY_MS` | `2000` | Marge entre le démarrage du round et la lecture |

## Planification, côté front (SCRUM-85)

Quand une manche passe en phase `listening`, le front affiche l'écran d'écoute G-1 (`RoundListeningScreen`, voir `manche-g1-g2.md` du front pour le branchement des écrans de manche) et planifie la lecture.

`src/hooks/audio/use-round-playback.ts` (`useRoundPlayback`) reçoit la manche en écoute (`round.startAt`, en ms Unix, heure serveur) et `serverNow()` :

1. Le son est récupéré via `soundLoader` : déjà en cache depuis le préchargement de la phase `loading` (`useSoundPreload`), le second appel résout immédiatement.
2. `délai = (startAt - serverNow()) / 1000`, puis la lecture est planifiée avec `source.start(audioContext.currentTime + délai - latence)`, où `latence` vient de `audioContext.outputLatency` (ou `baseLatency` si absent), pour compenser le délai entre la commande et le son réellement audible.
3. Un délai négatif (le message est arrivé après `startAt`) ne bloque pas : la lecture démarre immédiatement (`Math.max(audioContext.currentTime, …)`), avec un léger retard.
4. Une manche sans son (`soundUrl` à `null`) passe directement à l'état `playing`.

La lecture est replanifiée quand la manche, le son ou `startAt` changent : la source précédente est arrêtée et un chargement en cours est abandonné au profit du nouveau. Ce cycle couvre aussi le double montage de `StrictMode` en dev (SCRUM-429). Un callback `serverNow` recréé à chaque rendu n'interrompt pas une lecture déjà planifiée.

En plus du statut, le hook expose `duration` (durée du son décodé, 0 tant qu'il n'est pas chargé), `currentTime` (progression depuis `startAt`, mise à jour toutes les 100 ms tant que `playing`, plafonnée à `duration`) et `peaks` (pics normalisés entre 0 et 1, via `peaksFromBuffer`, voir `src/lib/audio/audio-peaks.ts`), pour alimenter la waveform de l'écran G-1.

Un joueur exclu de la manche (`round.skippedIds`) n'entend pas le son : `useRoundPlayback` reçoit `null` (`manche-g1-g2.md` du front).

### Autoplay

`AudioContext` démarre suspendu hors geste utilisateur (voir [chargement-manche.md](chargement-manche.md#préchargement-côté-front)). Le front appelle `resume()` sur deux gestes déjà présents dans le lobby : le clic sur « Lancer la partie » (hôte) et sur « Je suis prêt·e » (invité), avant même que la manche ne démarre.

## Mesure de l'écart entre clients (SCRUM-86)

Outil de debug côté back pour vérifier l'objectif d'un écart inférieur à 50 ms entre deux clients.

1. Au démarrage réel du son, le client envoie `{ "type": "playback_started", "payload": { "roundId": "...", "playedAt": ... } }`, avec `playedAt` = instant de démarrage converti en heure serveur (ms Unix).
2. Le serveur enregistre la mesure du joueur et diffuse à toute la salle :

```json
{
  "type": "playback_report",
  "payload": {
    "roundId": "...",
    "startAt": 1761728400000,
    "players": [{ "playerId": "...", "deltaMs": 12 }, { "playerId": "...", "deltaMs": -8 }],
    "spreadMs": 20
  }
}
```

- `deltaMs` : `playedAt - startAt` pour chaque joueur ayant envoyé sa mesure (positif = en retard).
- `spreadMs` : écart entre le joueur le plus en avance et le plus en retard. Un joueur exclu du round (`skippedIds`) n'y entre pas : son `playback_started` est refusé avec `PLAYER_SKIPPED`.

Chaque rapport est aussi logué (`Playback reported`, avec `roundId` et `spreadMs`).

Règles :

- `playback_started` avant le démarrage du round, ou avec un autre `roundId`, renvoie l'erreur `ROUND_NOT_FOUND`. Une mesure reçue après la phase d'écoute du même round (`imitating`, `results`) reste acceptée : la mesure est un outil de debug et peut arriver en retard.
- Une nouvelle mesure du même joueur remplace la précédente.
- La mesure d'un joueur parti reste dans le rapport.

## Limites

- Le front n'envoie pas `playback_started` : l'outil de debug SCRUM-86 n'a pas encore de contrepartie front.
- `playedAt` dépend de la précision de l'offset (au plus `rtt / 2`, voir [synchro-horloge.md](synchro-horloge.md)) : l'écart mesuré inclut l'erreur de synchronisation d'horloge.
