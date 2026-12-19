# Lancement de la partie et chargement des manches (SCRUM-38, SCRUM-82, SCRUM-87)

Avant chaque manche, chaque joueur télécharge et décode le son, puis prévient le serveur qu'il est prêt. La manche ne démarre que quand tout le monde est prêt, ou après un délai maximum, pour que personne ne soit retardé par le réseau au moment d'écouter. C'est la phase `loading` de la partie (`game-phases.md` du back), avant chaque manche, juste après la roue des règles (`wheel`, SCRUM-374).

Back : logique dans `src/game/core/machine.ts`, messages dans `src/ws/handler.ts`. Front : écran dans `src/components/custom/round/round-loading-screen.tsx`, affiché par la page du lobby (`src/components/custom/lobby/lobby-page.tsx`, `/lobby/$roomCode`) sans changer d'URL : le WebSocket y reste ouvert, et le token de connexion est à usage unique côté back.

## Flux

1. L'hôte clique sur « Lancer la partie » dans le lobby : le front envoie `start_game` avec `payload.rounds` (nombre de manches choisi par l'hôte, `lobby-hote.md` du front) et le bouton passe en « Lancement… ». Pour les manches suivantes, c'est la fin des résultats de la manche précédente qui relance la roue, puis le chargement.
2. Le serveur crée la manche, identifiée par un `roundId`, et, si l'hôte a activé la roue, tire sa règle : phase `wheel` (roue des règles, 6 s en mode classique, voir [game-phases.md du back](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/game-phases.md#roue-des-r%C3%A8gles-scrum-374)). Tous les joueurs reçoivent `game_started` (première manche seulement) puis `phase_changed` (`wheel`) avec la manche (`round.id`, `round.index`, `round.total`, `round.rule`, `round.soundId`, `round.soundUrl`, `round.startAt` : départ de la roue). Le front affiche la roue et précharge déjà le son (`useSoundPreload`), copie sabotée comprise, voir [roue.md du front](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/roue.md).
3. À la fin de la roue, ou dès le départ de la manche sans elle, le serveur passe en `loading` : `phase_changed` (`loading`), puis `ready_progress` avec `ready: 0`. Le front affiche l'écran de chargement (`RoundLoadingScreen`) ; le préchargement commencé pendant la roue continue, ou est déjà fini.
4. Une fois le son décodé et la phase `loading` reçue, le front envoie `{ "type": "ready", "payload": { "roundId": "..." } }`. Il le renvoie à la reconnexion.
5. À chaque `ready`, le serveur diffuse `ready_progress { roundId, ready, total }` à toute la salle. Le front met à jour la barre « x joueurs prêts sur N ».
6. Quand `ready` atteint `total`, ou au bout de 15 s (`LOADING_TIMEOUT_MS`), le serveur passe en phase `listening` et diffuse `phase_changed` puis `round_started { roundId, startAt }`, avec l'heure de lecture du son. Le front passe sur l'écran d'écoute (`RoundListeningScreen`) et lance la lecture, voir [lecture-synchronisee.md](lecture-synchronisee.md). Le serveur n'envoie pas de `ready_progress` final.

## Règles côté back

- `total` est le nombre de joueurs de la partie. Un joueur qui part pendant le chargement est retiré du décompte (et de `total`) : si tous les joueurs restants sont prêts, la manche démarre aussitôt.
- Un `ready` répété, reçu pendant la roue ou après le démarrage de la manche, est ignoré sans erreur : le front attend `loading` pour l'envoyer.
- Un `roundId` qui ne correspond pas à la manche de la salle renvoie l'erreur `ROUND_NOT_FOUND`.
- Au délai maximum (timer serveur, posé à l'entrée en `loading`), la manche démarre sans attendre les joueurs pas prêts : ils sont exclus de cette manche plutôt que de bloquer la salle.

### Joueurs exclus (SCRUM-87)

- À l'expiration du délai de chargement, chaque joueur de la partie absent de `readyIds` est ajouté à `round.skippedIds`.
- La liste est diffusée à toute la salle dans `phase_changed` (`listening`), champ `round.skippedIds`, puis dans chaque `phase_changed` de la manche. Un joueur exclu qui quitte la salle est retiré de la liste.
- Un joueur exclu reste dans la partie : il ne joue pas cette manche, sa soumission (`imitation_submitted`) est refusée avec l'erreur `PLAYER_SKIPPED` et n'est pas attendue pour passer aux résultats. Son `playback_started` est refusé de la même façon : il ne fausse pas `spreadMs` (voir [lecture-synchronisee.md](lecture-synchronisee.md#mesure-de-lécart-entre-clients-scrum-86)).
- Côté front, en `listening` et `imitating`, un joueur exclu voit un écran d'attente au lieu de G-1/G-2 et le son ne lui est pas joué (`manche-g1-g2.md` du front).
- L'exclusion ne vaut que pour la manche : la suivante repart avec `skippedIds` vide.
- Quand tous les joueurs sont prêts avant le délai, personne n'est exclu.
- Quand aucun joueur n'est prêt au délai, la manche passe directement en `results` : pas d'écoute ni d'imitation que personne ne pourrait jouer.

### Son de la manche (SCRUM-408)

Les sons de toutes les manches sont tirés au lancement de la partie (`start_game`), parmi les sons actifs du catalogue (`active = true`, `sounds.md` du back), puis gardés dans l'état de la partie (`soundIds`). Le runtime lit le catalogue et fournit l'aléatoire, le tirage (`src/game/core/sound-draw.ts`) reste pur.

- Option `uniqueSounds` du mode, « ne pas rejouer un son dans la même partie » (activée dans le mode classique) : un son n'est jamais tiré deux fois dans une partie, il faut au moins autant de sons actifs que de manches. Désactivée, le tirage est entièrement libre : un seul son actif suffit.
- Catalogue trop petit : le lancement est refusé avec l'erreur `NOT_ENOUGH_SOUNDS`, dont le message donne le nombre de sons actifs et le nombre nécessaire. La salle reste en `lobby`.
- Un son désactivé pendant une partie est joué jusqu'à la fin de celle-ci : le tirage n'a lieu qu'une fois.
- `soundUrl` est le chemin du MP3 de lecture (`/sounds/{id}/playback.mp3`), servi par le back et non par Garage, qui reste privé (`sounds.md` du back).
- Le même son est envoyé à tous les joueurs de la manche.

#### Écart avec l'ADR 0008 du back

L'ADR (§7) prévoit un tirage à la création de chaque manche. Tirer toute la partie au lancement permet de refuser le lancement d'emblée quand le catalogue est trop petit, plutôt qu'au milieu de la partie, et évite une requête en base entre deux manches.

### Échec de la lecture du catalogue

Si la lecture du catalogue échoue (base indisponible), la partie n'est pas lancée et la salle reste en `lobby`. L'hôte reçoit l'erreur `INTERNAL_ERROR` (« Erreur interne ») et peut relancer. L'erreur est loguée (`WebSocket message failed`), remontée à Sentry et le span `ws start_game` est marqué en erreur.

## Préchargement côté front

- `src/lib/audio/sound-loader.ts` : `fetch`, puis `arrayBuffer`, puis `decodeAudioData`. Les buffers décodés sont gardés en cache par `soundId` (`Map<soundId, Promise<AudioBuffer>>`) : deux demandes du même son partagent le même téléchargement.
- Chaque téléchargement est interrompu après 15 s, ce qui compte comme une erreur réseau. Une erreur réseau ou une réponse 5xx est retentée 2 fois (après 500 ms puis 1 s). Une réponse 4xx ou un fichier illisible échoue tout de suite. Un échec est retiré du cache, pour pouvoir réessayer.
- `soundUrl` est un chemin relatif, préfixé par `VITE_API_URL` (`src/lib/api/url.ts`). Le back autorise le CORS depuis l'origine du front.
- Le son est décodé par l'`AudioContext` partagé (`src/lib/audio/audio-context.ts`), le même qui le joue : `decodeAudioData` rééchantillonne le son à la fréquence du contexte qui le décode (souvent 48 kHz, quand le fichier est en 44,1 kHz). Créé hors geste utilisateur, le contexte démarre suspendu, ce qui n'empêche pas de décoder ; il est repris avant la lecture (voir [lecture-synchronisee.md](lecture-synchronisee.md#autoplay)).
- Une manche sans son (`soundUrl` à `null`) est considérée comme chargée.

### Écran de chargement

| État                        | Message                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| Téléchargement en cours     | « Chargement du son… »                                                                                  |
| Toujours en cours après 5 s | « Le chargement prend plus de temps que prévu. La manche démarrera quand même dans quelques secondes. » |
| Son prêt                    | « Son prêt. On attend les autres joueurs… »                                                             |
| Échec                       | Alerte « Impossible de charger le son » avec un bouton « Réessayer », signalée à Sentry                 |

### Refus du lancement

Les erreurs renvoyées après `start_game` s'affichent dans un bandeau « Impossible de lancer la partie » au-dessus du bouton, qui redevient cliquable (textes dans `src/lib/lobby/error-messages.ts`) :

| `error.code`           | Message affiché                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NOT_ENOUGH_SOUNDS`    | Message du serveur suivi de « Réduis le nombre de manches. » (« Pas assez de sons actifs dans le catalogue : 2 pour 3 nécessaires. Réduis le nombre de manches. »). En Son mystère, où le nombre de manches est fixe, la fin devient « Change de mode de jeu. », ou « Ajoute des packs ou change de mode de jeu. » si des packs sont choisis |
| `PLAYERS_NOT_READY`    | « Tous les joueurs ne sont pas encore prêts. »                                                                                                                     |
| `NOT_HOST`             | « Seul l'hôte peut lancer la partie. »                                                                                                                             |
| `GAME_ALREADY_STARTED` | « La partie est déjà lancée. »                                                                                                                                     |
| `INTERNAL_ERROR`       | « Le serveur n'a pas pu lancer la partie. Réessaie dans un instant. »                                                                                              |
