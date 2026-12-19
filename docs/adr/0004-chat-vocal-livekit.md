# 0004 - Chat vocal : LiveKit auto-hébergé, parole ouverte par le back

## Contexte

Les joueurs d'une salle (2 à 8) doivent pouvoir se parler (SCRUM-15). Les prises sont notées et diffusées : une voix captée pendant une imitation ou jouée pendant une écoute fausse la partie, et en Son mystère l'imitateur pourrait donner la réponse. Couper dans l'interface ne suffit pas, un client modifié continuerait d'émettre. Le jeu utilise déjà un flux micro brut, sans traitement du navigateur.

## Décision

- **LiveKit auto-hébergé**, une dépendance par côté : `livekit-server-sdk` (back) pour signer les jetons, changer les droits et vérifier les webhooks ; `livekit-client` (front) pour WebRTC, chargé au premier clic.
- **Le back ouvre et ferme la parole** par le droit de publication LiveKit (`canPublish`), d'après la phase. Le front coupe aussi, pour ne pas attendre le réseau.
- **Le jeton ne donne pas le droit de parler.** Le back l'accorde après le webhook d'arrivée. LiveKit renouvelle les jetons de ses clients : sans ce contrôle, un joueur parti ou revenu pendant une écoute retrouverait ses anciens droits.
- **Un seul flux micro** : le vocal publie une copie de la piste du jeu.

## Alternatives écartées

- WebRTC de pair à pair par notre WebSocket : pas de serveur média, mais signalisation, reprise et TURN à écrire, 7 flux montants par joueur, et aucun moyen de couper un client modifié.
- mediasoup ou Janus : même service rendu, avec la signalisation, les droits et le client à écrire.
- Service hébergé (LiveKit Cloud, Daily, Agora) : rien à exploiter, mais les voix passent chez un tiers et le coût dépend de l'usage.
- Signer les jetons et appeler l'API LiveKit sans SDK : une dépendance de moins, mais du code de sécurité à maintenir.
- Second `getUserMedia` avec annulation d'écho pour le vocal : le navigateur peut alors appliquer ses traitements au flux de la prise.

## Conséquences

- Un serveur de plus en production, avec des ports média ouverts hors du reverse proxy et idéalement TURN : voir [chat-vocal.md](../features/chat-vocal.md#en-production).
- Sans configuration, la fonction est absente. Sans webhook, personne ne peut parler : la panne coupe le vocal au lieu de l'ouvrir.
- Sans annulation d'écho, le casque est conseillé.
- L'état des participants est en mémoire du back, comme les salles : une seule instance.
