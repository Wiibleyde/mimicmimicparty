# MimicMimicParty - Dépôt parent

Contient les dépôts `mimicmimicparty-back` et `mimicmimicparty-front` en submodules, la stack de dev (`compose.yaml`, `garage-init.sh`) et la doc commune aux deux. Voir `README.md`.

## Submodules

- Chaque sous-dépôt a son propre `CLAUDE.md`, ses règles de commit et ses vérifications : les appliquer pour tout changement de code dans un sous-dépôt.
- Un commit dans un sous-dépôt se fait dans ce sous-dépôt, sur une branche créée depuis `develop` (back) ou `dev` (front), jamais en détaché.
- Ne pas mettre à jour un pointeur de submodule vers un commit absent du remote du sous-dépôt.

## Outillage IA

`.claude/` (skills, agents, hooks, permissions) et `.mcp.json` (Jira, Context7, Playwright) sont décrits dans `docs/features/outillage-ia.md`. Les procédures récurrentes y sont des skills : rédiger un ticket, démarrer un ticket, vérifier, ouvrir une PR, changer le protocole, mettre à jour les submodules, écrire un ADR, lancer la stack. Une règle propre au code d'un sous-dépôt va dans son `CLAUDE.md`, pas dans `.claude/`.

## Documentation

Ici ne va que ce qui concerne le front et le back à la fois :

- `docs/protocole/` : contrat entre front et back (messages WebSocket, fichiers recopiés). Tout changement de `src/ws/protocol.ts` (back) ou `src/lib/ws/protocol.ts` (front) met à jour `docs/protocole/websocket.md`.
- `docs/features/<feature>.md` : flux de bout en bout et stack de dev, avec une section par côté quand c'est utile.
- `docs/adr/NNNN-titre-court.md` : décisions communes (contexte, décision, alternatives écartées, conséquences), numérotées dans l'ordre.

Ce qui ne concerne qu'un dépôt reste dans son `docs/`. Les chemins de code sont ceux du dépôt concerné (`src/ws/handler.ts` du back). Un lien vers un sous-dépôt est une URL GitHub absolue (`https://github.com/Wiibleyde/mimicmimicparty-back/blob/develop/...`), jamais un lien relatif à travers le submodule.

## Style

- Documentation en français.
- Pas de tiret long, uniquement des tirets simples (`-`).
- Pas de ligne `Co-Authored-By` ni de mention "Generated with" dans les commits et PR.
- Commits au format Conventional Commits (`docs: ...`, `chore: bump submodules`).
