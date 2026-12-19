# Vote du public (SCRUM-131)

Mode de jeu pour streamers : des spectateurs sans micro suivent la partie et élisent la meilleure imitation de chaque manche. Les messages sont dans [websocket.md](../protocole/websocket.md#websocket-du-public).

## Déroulé

1. L'hôte choisit « Vote du public » dans le lobby et partage le lien `/watch/<code>`. Il colle le lien de l'overlay dans OBS.
2. Un spectateur ouvre le lien, donne un pseudo s'il veut (`POST /rooms/{code}/watch`) et suit la partie sur `/ws/watch`. Le nombre de spectateurs s'affiche dans le lobby.
3. La manche se joue comme en classique. Après le dernier reveal, la phase `voting` attend l'hôte : il choisit une durée et ouvre le vote (`open_vote`), ou passe (`next`).
4. Le public réécoute les imitations et vote (`vote`). Les décomptes arrivent en direct chez les joueurs, les spectateurs et l'overlay (`vote_update`).
5. Le vote se clôture à la fin du délai ou par l'hôte (`close_vote`). La phase `results` donne le gagnant (`round.vote.winnerIds`), puis la manche suivante part.

## Règles

- Le vote désigne un gagnant par manche mais ne change ni les scores ni le classement. Égalité : plusieurs gagnants. Aucun vote : aucun gagnant.
- Il faut 2 joueurs. Les spectateurs ne comptent ni dans ce minimum ni dans les joueurs prêts.
- Un vote par session et par manche, modifiable jusqu'à la clôture. La session est gardée par le navigateur : rouvrir le lien ne donne pas un second vote.
- Limite connue : sans compte, effacer les données du site ou passer en navigation privée donne une nouvelle session. Le nombre de spectateurs (200 par salle) et le débit de `POST /rooms/{code}/watch` bornent l'abus.

## Overlay OBS

1. Dans le lobby, en mode Vote du public, « Copier le lien de l'overlay OBS ».
2. Dans OBS, ajouter une source « Navigateur » avec ce lien, largeur 1920, hauteur 1080.

Le fond est transparent et la page se reconnecte seule. Le lien contient un jeton en lecture seule, valable le temps de la salle : il ne permet ni de jouer ni de voter. Le rendu et la reconnexion sont testés dans Chromium, pas encore dans OBS.

## Back

Places des spectateurs, jeton d'overlay, quotas et machine à états : [vote-du-public.md](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/vote-du-public.md).

## Front

Pages `/watch` et `/overlay`, panneau de l'hôte : [vote-du-public.md](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/vote-du-public.md).
