# Invité et compte

Un joueur peut jouer sans compte (invité) ou avec un compte (e-mail et mot de passe). Cette page décrit ce qui lie les deux côtés. Le détail de chaque côté est dans [`comptes.md` du back](https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/docs/features/comptes.md) et [`comptes.md` du front](https://github.com/Wiibleyde/mimicmimicparty-front/blob/dev/docs/features/comptes.md).

## Identité d'un joueur dans une salle

`POST /rooms/create` et `POST /rooms/{code}/join` lisent le cookie de session `mmp_session` :

- Sans compte, `nickname` est obligatoire : c'est le pseudo d'invité.
- Avec un compte, `nickname` est ignoré : le back impose le pseudo du compte. Le front doit donc prendre le pseudo de la réponse (`players` de l'admission), pas celui qu'il a envoyé.

Le front envoie le cookie avec `credentials: "include"` sur tous les appels de salle. En production, front et back partagent le même domaine (`/api` derrière Caddy, voir [`deploiement.md`](deploiement.md)), sans CORS. Le back refuse un `POST` avec cookie dont l'en-tête `Origin` diffère de `FRONT_ORIGIN` (`403 FORBIDDEN_ORIGIN`).

## Conflits de pseudo

| Code back           | Cas                                                           | Affichage front                                                  |
| ------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `NICKNAME_RESERVED` | Un invité choisit le pseudo d'un compte                       | Erreur sous le champ pseudo, sur `/create` comme sur `/join`     |
| `NICKNAME_TAKEN`    | Pseudo déjà porté par un joueur de la salle                   | Erreur sous le champ ; bandeau si le pseudo est celui du compte  |
| `ALREADY_IN_ROOM`   | Le compte est déjà dans la salle                              | Bandeau « Déjà dans la salle »                                   |

Le pseudo d'un compte n'est jamais modifiable dans le formulaire de salle : le front l'affiche en lecture seule.

## De l'invité au compte

Il n'existe pas de route de conversion : un invité n'est qu'un pseudo dans une salle, sans enregistrement côté back. Le front propose « Créer un compte » dans le lobby, qui ouvre `/register?pseudo=<pseudo>` dans un nouvel onglet pour que le joueur ne quitte pas la salle (quitter la route le déconnecterait). Le cookie posé à l'inscription est partagé entre les onglets, et le front rafraîchit `/auth/me` quand l'onglet reprend le focus.

La partie en cours reste jouée en invité. Si le joueur revient dans la même salle avec son nouveau compte alors que son joueur invité y est encore, il reçoit `NICKNAME_TAKEN` : il doit d'abord quitter la salle en tant qu'invité.

## Limites communes

Pseudo de 20 caractères au plus (`nicknameMaxLength` du back, `PSEUDO_MAX_LENGTH` du front), 3 au moins pour un compte (`pseudoMinLength`), 1 pour un invité, mot de passe de 8 à 128, e-mail de 254 au plus. Ces valeurs sont dupliquées : en changer une demande de modifier les deux dépôts.
