# Chat vocal et caméra (SCRUM-15)

Les joueurs d'une salle se parlent entre les manches par un serveur LiveKit auto-hébergé. Le vocal ne doit jamais s'entendre dans une prise ni couvrir l'écoute, l'imitation ou le reveal : le back ouvre et ferme la parole à chaque phase. Une caméra facultative montre le joueur dont c'est le tour. Choix techniques : [ADR 0004](../adr/0004-chat-vocal-livekit.md) et [ADR 0005](../adr/0005-camera-des-imitations.md).

Détail par côté : [back](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/chat-vocal.md), [front](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/chat-vocal.md).

## Parcours

1. Le back envoie `voice_state { open, cameraPlayerId }` aux joueurs si LiveKit est configuré. Sans ce message, le front n'affiche rien et le jeu marche comme avant.
2. Au clic sur "Rejoindre le vocal", le front demande un jeton (`POST /voice/token`), charge `livekit-client` et se connecte directement à LiveKit, micro coupé.
3. LiveKit prévient le back (`POST /voice/webhook`, signé) de l'arrivée du joueur. Le back lui donne alors le droit de parler, si la phase le permet.
4. À chaque phase, le back change les droits dans LiveKit et envoie `voice_state`. Le front coupe de son côté sans attendre LiveKit : copie du micro arrêtée, lecture des autres muette.
5. Le joueur qui quitte la salle est retiré du salon ; la salle fermée ferme le salon.

| HTTP (back)                         | Accès                                              | Rôle                           |
| ----------------------------------- | -------------------------------------------------- | ------------------------------ |
| `POST /voice/token`                 | `sessionToken` d'un joueur de la salle             | Jeton LiveKit d'une minute     |
| `PUT /voice/players/{id}/mute`      | Hôte, ou modérateur présent dans la salle          | Coupe un joueur pour tous      |
| `POST /voice/webhook`               | LiveKit (signature vérifiée)                       | Arrivées et départs du vocal   |

En production, l'API est sous `/api` (`/api/voice/token`).

## Phases

| Phase                                                       | `between_rounds` (défaut) | `always`                         |
| ----------------------------------------------------------- | ------------------------- | -------------------------------- |
| `lobby`, `results`, `funny_vote`, `finished`                | ouvert                    | ouvert                           |
| `wheel`                                                     | fermé                     | ouvert, sauf en Son mystère      |
| `voting` (Vote du public)                                   | fermé                     | ouvert                           |
| `loading`, `listening`, `imitating`, `guessing`, `reveal`   | fermé                     | fermé                            |

- La règle vaut pour toute la salle et tous les modes de jeu. En Téléphone arabe, elle reste fermée d'un maillon à l'autre ; en Son mystère, de la roue aux résultats, pour que l'imitateur ne puisse pas donner la réponse.
- `off` retire le vocal de la salle. L'hôte choisit dans le lobby (`update_settings { voiceChatMode }`).
- En enchaînement manuel, la parole reste fermée tant que l'hôte n'a pas fini le reveal.

## Caméra (SCRUM-240, SCRUM-241, SCRUM-242)

| Mode                    | `imitating`           | `reveal`        | Autres phases |
| ----------------------- | --------------------- | --------------- | ------------- |
| Classic, Vote du public | aucune                | joueur révélé   | aucune        |
| Téléphone arabe         | maillon qui imite     | joueur révélé   | aucune        |
| Son mystère             | aucune                | pas de reveal   | aucune        |

1. Le joueur rejoint le vocal, ouvre le panneau caméra, lit qui le verra et l'active. Le front envoie `set_camera { on: true }`, la salle le voit par `players_updated.cameraOn`.
2. À chaque phase et à chaque joueur révélé, le back donne le droit `CAMERA` au seul joueur du tour et annonce `cameraPlayerId`. Le micro n'est jamais permis en même temps.
3. Le front du joueur publie une copie de sa caméra, les autres s'abonnent à cette seule piste. Au tour suivant, la copie est arrêtée et le droit retiré.

- Réglage `off`, joueur coupé par l'hôte ou compte rendu muet : pas de caméra.
- Chacun peut masquer la caméra d'un joueur pour soi, ou la signaler : le signalement rejoint la file de modération (`camera: true`), sans image.
- 480p et 15 images par seconde, imposés par le front seulement. Deux couches (simulcast) ; si la connexion d'un joueur est faible, il garde la voix et perd la vidéo jusqu'au tour suivant.

## Sécurité et vie privée

- Jeton limité à une salle et un joueur, sans droit de parler : ce droit ne vient que du back, une fois le joueur arrivé. Ni spectateur ni overlay.
- Le secret LiveKit reste dans le back et dans LiveKit. Jetons absents des logs du back.
- La caméra n'est vue que des joueurs connectés au vocal, jamais des spectateurs ni de l'overlay. L'information est affichée avant l'activation.
- Aucun enregistrement du vocal ni de la caméra : le service d'enregistrement de LiveKit (Egress) n'est pas installé.

## Pannes

| Panne                         | Effet                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| LiveKit arrêté ou injoignable | Message dans le dock, bouton pour réessayer. La partie continue                                      |
| Webhook non reçu              | Les joueurs se connectent mais personne ne peut parler. Vérifier l'URL et la clé du webhook |
| Changement de droits échoué   | Avertissement `Voice rights not applied` du back ; le front coupe quand même                         |
| Caméra refusée ou absente     | Message dans le dock, le joueur reste dans le vocal et la partie continue                            |
| Back redémarré                | Les salles sont perdues : le salon LiveKit se ferme quand il est vide                                |

## En dev

```bash
LIVEKIT_URL=ws://localhost:7880 docker compose --profile voice up -d --build
```

Ouvrir deux navigateurs (ou un navigateur et sa fenêtre privée) sur http://localhost:5173, avec un casque. Le micro n'est accessible que sur `localhost` ou en HTTPS, donc pas depuis un téléphone du réseau local.

## En production

Rien n'est déployé pour l'instant : les fichiers de production ne sont pas modifiés. Il faut :

1. **Un nom de domaine et TLS** : par exemple `livekit.<domaine>`, servi en `wss://` par le reverse proxy vers le port 7880 (WebSocket). Le jeton passe dans l'URL : ne pas journaliser les requêtes de ce domaine avec leurs paramètres. Un CDN qui ne transporte que HTTP peut servir ce nom, mais pas les ports média.
2. **Des ports ouverts directement vers la machine**, sans proxy HTTP :

| Port              | Usage                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| 7881/tcp          | Média en TCP, quand l'UDP est bloqué                                         |
| 7882/udp          | Média (`rtc.udp_port`), ou la plage 50000-60000/udp par défaut               |
| 3478/udp          | TURN en UDP, facultatif                                                      |
| 5349 ou 443/tcp   | TURN en TLS, pour les réseaux d'école ou d'entreprise qui ne laissent que 443 |

3. **TURN** (`turn.enabled`, `domain`, `cert_file`, `key_file`, `tls_port`, `udp_port`), intégré à LiveKit. Il lui faut son propre nom et un certificat ; sur 443, une adresse IP distincte du reverse proxy ou un routage par SNI.
4. **L'adresse publique** : `rtc.use_external_ip: true`, ou `rtc.node_ip` si la découverte échoue.
5. **Une configuration LiveKit** reprise de `compose.yaml` : `room.auto_create: false` (sinon un jeton peut rouvrir un salon fermé) et le webhook vers `http://<back>:3000/voice/webhook` par le réseau interne.
6. **Une clé et un secret neufs**, jamais ceux de dev : `openssl rand -hex 32` (32 caractères au moins).
7. **Les variables du back** :

| Variable             | Valeur                                  |
| -------------------- | --------------------------------------- |
| `LIVEKIT_URL`        | `wss://livekit.<domaine>`               |
| `LIVEKIT_API_URL`    | `http://<service livekit>:7880`, interne |
| `LIVEKIT_API_KEY`    | Clé neuve                               |
| `LIVEKIT_API_SECRET` | Secret neuf                             |

Le serveur LiveKit doit être réservé à MimicMimicParty : les salons portent le code de la salle. Un seul nœud suffit, sans Redis. Pour désactiver le vocal, vider `LIVEKIT_URL` et redémarrer le back.
