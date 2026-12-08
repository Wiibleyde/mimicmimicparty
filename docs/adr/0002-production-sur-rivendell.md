# 0002 - Production sur rivendell

- Statut : proposé
- Date : 2026-12-08

## Contexte

La production tournait sur un serveur tiers (`mimic.dreadex.dev` pour le front, `api-mimic.dreadex.dev` pour le back), avec deux stacks séparées : le back mis à jour à la main dans Portainer, le front par Watchtower qui suivait le tag `latest`, vérifié par un smoke test et ramené en arrière automatiquement par le workflow `Release`.

Rivendell, le serveur de `wiibleyde.dev`, héberge déjà d'autres applications avec ses propres conventions : Caddy et CrowdSec comme seul point d'entrée public, une stack par dossier dans `~/infra/services/`, des versions figées dans un `.env` et un `deploy.sh` lancé à la main. Aucun Watchtower n'y tourne.

## Décision

- Le front et le back tournent dans une seule stack sur rivendell, `~/infra/services/mimicmimicparty/`, écrite pour ce serveur, sans réutiliser les `docker-compose.prod.yml` des dépôts.
- Un seul nom de domaine, `mimic-mimic-party.wiibleyde.dev`. Le back est servi sous `/api` (préfixe retiré par Caddy), comme les autres applications de rivendell.
- Les deux images sont déployées à la main : version figée dans `.env` (`MIMIC_BACK_TAG`, `MIMIC_FRONT_TAG`), puis `deploy.sh`.
- Le workflow `Release` du front ne fait plus de smoke test ni de retour arrière automatique. Il s'arrête à la publication de l'image.

Remplace l'ADR 0002 du front (déploiement avec Watchtower).

## Alternatives écartées

- **Deux sous-domaines** (`mimic.` et `api-mimic.`), comme sur l'ancien serveur : un certificat et un enregistrement DNS de plus, et du CORS à maintenir, sans bénéfice quand les deux tournent sur la même machine.
- **Garder Watchtower pour le front** : il a accès au socket Docker, donc l'équivalent de root sur un serveur qui héberge aussi le fournisseur d'identité des autres applications.
- **Déploiement par la CI en SSH** (clé limitée à `deploy.sh`, comme DevDocker sur rivendell) : automatique, mais une PR de plus dans les deux workflows et une clé à gérer, pour un projet qui publie peu de versions.

## Conséquences

- Une release ne part plus en ligne toute seule : quelqu'un doit monter la version dans `.env` et lancer `deploy.sh`. Le front et le back se déploient dans l'ordre choisi, ce qui permet de passer le back d'abord quand le protocole change.
- Rien ne vérifie la mise en ligne automatiquement : Uptime Kuma sonde le site et l'API, mais sans notification.
- Le nom de domaine est figé dans l'image du front : en changer demande une release du front.
- Les images GHCR étant privées, le serveur dépend d'un jeton `read:packages`.
- Aucune sauvegarde ne couvre la base et Garage de la stack.
- L'ancienne production (`dreadex.dev`) doit être arrêtée : son Watchtower suit `latest`, et ses fronts appelleraient désormais le back de rivendell, que le CORS refuse.
