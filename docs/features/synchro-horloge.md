# Synchronisation d'horloge (SCRUM-37)

Pour jouer un son au même instant chez tous les joueurs (epic SCRUM-7), chaque client estime l'heure du serveur. Le serveur ne fait que répondre aux `ping` en horodatant : la mesure et le calcul sont côté client.

## Échange

1. Le client envoie `{ "type": "ping", "payload": { "ts": t0 } }`, avec `t0` = `Date.now()` du client à l'envoi.
2. Le serveur répond aussitôt `{ "type": "pong", "payload": { "ts": t0, "serverTs": ts } }`, avec `ts` = `Date.now()` du serveur (millisecondes depuis l'epoch Unix).

Les horodatages échangés sont en millisecondes Unix (`Date.now()`), seule base commune entre machines. `performance.now()` n'a pas d'origine partagée et ne sert qu'à mesurer le RTT localement.

## Back

`src/ws/handler.ts` répond au `ping` sans état : `ts` est renvoyé tel quel, `serverTs` est lu au traitement du message. Le temps de traitement est négligeable devant le RTT, d'où un seul horodatage serveur au lieu de deux (réception et envoi).

Les `ping` comptent dans le quota de messages WebSocket (20 par seconde et par connexion, `securite.md` du back) : une rafale de mesure reste très en dessous.

## Front

- `src/lib/ws/clock-sync.ts` : calcul d'une mesure (`measureClockSample`) et fenêtre glissante qui retient la meilleure (`createClockSync`). Fonctions pures, sans timer ni WebSocket.
- `src/lib/ws/socket-heartbeat.ts` : envoie les pings, alimente la fenêtre à chaque `pong`.
- `src/hooks/realtime/use-web-socket.ts` : expose le résultat (`serverNow`, latence).

### Mesure

À la réception du `pong` :

- `rtt` = temps écoulé depuis l'envoi du ping, mesuré avec `performance.now()` ;
- `offset = serverTs + rtt / 2 - t1`, avec `t1` = `Date.now()` à la réception.

Le RTT est mesuré avec une horloge monotone : `Date.now()` peut sauter (resynchronisation NTP) pendant un ping et produire un RTT négatif ou minuscule, qui serait retenu comme meilleure mesure. Une mesure est ignorée si `serverTs` n'est pas un nombre (back sans `serverTs`) ou si le RTT est négatif.

On suppose l'aller et le retour de même durée : `serverTs` correspond au milieu du trajet, et l'erreur sur l'offset est au plus `rtt / 2`. Plus le RTT est court, plus l'asymétrie possible est faible. On retient donc l'offset de la mesure au **plus petit RTT** parmi les 10 dernières.

### Déroulé

1. À la première connexion, une rafale démarre : chaque `pong` déclenche un nouveau ping 300 ms plus tard (`clockSyncIntervalMs`), jusqu'à 10 mesures (environ 3 s). Les pings sont séquentiels, un seul est en vol à la fois, avec le même timeout que le heartbeat.
2. Ensuite, le heartbeat (un ping toutes les 10 s) continue d'alimenter la fenêtre glissante : l'offset est réévalué en continu et suit la dérive d'horloge sans rafale supplémentaire.
3. Après une reconnexion, la fenêtre est conservée : la relation entre l'horloge du client et celle du serveur ne change pas, et un seul `pong` à fort RTT ne remplace pas un offset calibré sur 10 mesures. La rafale ne reprend que si la fenêtre n'est pas encore pleine.

### API

`useWebSocket` retourne en plus :

- `clockOffsetMs: number | null` : offset retenu en ms, `null` tant qu'aucune mesure valide n'a été reçue.
- `serverNow(): number` : `Date.now() + offset`, heure du serveur estimée (ms epoch). Vaut `Date.now()` avant la première mesure valide. Référence stable, utilisable dans un callback audio sans re-rendu.

L'offset sert à convertir le `startAt` de `round_started` en heure locale, voir [lecture-synchronisee.md](lecture-synchronisee.md).
