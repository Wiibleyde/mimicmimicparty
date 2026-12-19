# 0003 - Son mystère : imitation diffusée par la prise enregistrée

## Contexte

En Son mystère, les devineurs doivent entendre l'imitation du joueur qui imite (SCRUM-178). Deux voies : une diffusion en direct (WebRTC) pendant l'imitation, ou la prise enregistrée, déjà envoyée au back par le flux d'enregistrement des autres modes.

## Décision

L'imitation est diffusée après coup : la prise enregistrée est servie à tous en phase `guessing` (`phase_changed.round.mystery.takeUrl`), par la même route que les prises des autres modes.

## Alternatives écartées

- WebRTC en direct : signalisation, serveurs TURN et gestion des pertes de connexion à ajouter pour un seul mode, sans possibilité de réécouter.

## Conséquences

- Aucune nouvelle infrastructure : upload, conversion et lecture des prises sont réutilisés.
- Les devineurs peuvent réécouter la prise pendant toute la phase `guessing`.
- Le délai entre l'imitation et l'écoute est celui de l'upload, et une manche sans prise reçue passe aux résultats sans points.
