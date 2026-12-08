# Outillage IA (Claude Code)

Le dossier `.claude/` et le fichier `.mcp.json` de ce dépôt configurent [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) pour le projet : skills, agents, hooks, serveurs MCP et permissions. Ils encodent les règles des trois `CLAUDE.md` (branches, commits, fichiers synchronisés, doc) pour que l'IA les applique sans qu'on les rappelle.

Lancer Claude Code **depuis la racine de ce dépôt** : c'est là qu'il trouve `.claude/` et `.mcp.json`. Il lit aussi le `CLAUDE.md` du sous-dépôt dans lequel il travaille. Lancé dans un sous-dépôt, il ne voit que le `CLAUDE.md` de ce sous-dépôt.

Prérequis : Bun (les hooks sont des scripts Bun) et `gh` authentifié pour les PR.

## Organisation

```
.mcp.json                    serveurs MCP partagés
.claude/
  settings.json              permissions et hooks, partagés
  settings.local.json        réglages personnels, ignoré par git
  playwright-mcp.json        navigateur du serveur MCP playwright
  skills/<nom>/SKILL.md      procédures
  agents/<nom>.md            sous-agents spécialisés
  hooks/<nom>.ts             scripts lancés par les hooks
```

## Skills

Une skill est une procédure que Claude suit quand la demande s'y prête, ou qu'on lance avec `/<nom>`.

| Skill               | Usage                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `rediger-ticket`    | Rédige une story, une tâche ou un bug au format de l'équipe (user story, critères, labels, points, epic), puis le crée dans Jira après validation |
| `demarrer-ticket`   | `/demarrer-ticket SCRUM-XX` : lit le ticket Jira, crée la branche dans le bon sous-dépôt, propose un plan      |
| `verifier`          | Biome, typecheck ou build, tests des sous-dépôts modifiés, contrôle des fichiers synchronisés                  |
| `ouvrir-pr`         | `/ouvrir-pr [back\|front\|parent]` : commits et PR aux conventions du projet, après confirmation (manuel seulement) |
| `synchro-protocole` | Changer un message WebSocket ou un fichier recopié du back vers le front, jusqu'aux trois PR                   |
| `maj-submodules`    | Mettre à jour les pointeurs des submodules sur `origin/develop` et `origin/dev`, sans toucher aux branches de travail |
| `ecrire-adr`        | Écrire un ADR dans le bon dépôt, avec le bon numéro                                                             |
| `stack-dev`         | Lancer, relancer ou diagnostiquer la stack Docker, importer les sons de démo                                    |

## Agents

Un agent travaille dans son propre contexte et rend un rapport. Claude les lance de lui-même ou sur demande (« lance le relecteur »).

| Agent             | Rôle                                                                                              | Écrit dans le code |
| ----------------- | ------------------------------------------------------------------------------------------------- | ------------------ |
| `relecteur`       | Relecture d'une branche avant PR : bugs, contrat front / back, règles du `CLAUDE.md`, tests, doc | non                |
| `gardien-synchro` | Copies back / front identiques et `docs/protocole/websocket.md` à jour                           | non                |
| `joueur`          | Joue un parcours dans un navigateur avec plusieurs joueurs (MCP playwright) et rapporte les anomalies | non            |

## Hooks

Scripts de `.claude/hooks/`, déclarés dans `.claude/settings.json`.

| Moment                            | Script               | Effet                                                                                                                                                          |
| --------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Début de session                  | `etat-submodules.ts` | Donne à Claude la branche de chaque submodule, signale un HEAD détaché                                                                                         |
| Avant une commande shell          | `garde-git.ts`       | Refuse : `gh pr merge`, push forcé, push sur `main`, commit en HEAD détaché, `Co-Authored-By` ou "Generated with" dans un commit ou une PR                   |
| Après l'édition d'un fichier      | `rappel-synchro.ts`  | Si le fichier fait partie de [fichiers-synchronises.md](../protocole/fichiers-synchronises.md), rappelle de reporter le changement et de mettre la doc à jour |

`garde-git.ts` analyse la commande au mieux. Les `git switch` et `git checkout` d'une commande composée sont suivis : dans `git switch -c feature/x && git push -u origin HEAD`, le push est jugé sur `feature/x`. Un `cd` suivi d'un `git` dans la même commande ne l'est pas. Ce n'est pas une barrière de sécurité, seulement un garde-fou contre les oublis.

Pour tester un hook à la main : `echo '{"tool_input":{"command":"git push origin main"},"cwd":"."}' | bun .claude/hooks/garde-git.ts`.

## Serveurs MCP

| Serveur      | Usage                                                                         | Authentification                       |
| ------------ | ----------------------------------------------------------------------------- | -------------------------------------- |
| `atlassian`  | Lire et mettre à jour les tickets Jira du projet `SCRUM`                      | OAuth Atlassian au premier usage (`/mcp`) |
| `context7`   | Documentation à jour des librairies (Hono, Prisma, TanStack, Vite, Zod...)    | aucune                                 |
| `playwright` | Navigateur Chromium piloté par l'IA, avec faux micro, pour l'agent `joueur` | aucune                              |

Le navigateur tourne sans fenêtre (`headless`) dans un profil temporaire. Pour le voir, passer `headless` à `false` dans `.claude/playwright-mcp.json`. Captures et fichiers produits : `.playwright-mcp/`, ignoré par git.

Les trois serveurs sont activés d'office par `enabledMcpjsonServers`. Pour en désactiver un pour soi : `"disabledMcpjsonServers": ["playwright"]` dans `.claude/settings.local.json`.

## Permissions

`.claude/settings.json` autorise sans confirmation les commandes de lecture et de vérification (`git status`, `git diff`, `bun run check`, `bun test`, `gh pr view`...) et refuse :

- la lecture des fichiers `.env` (secrets locaux, `.env.example` reste lisible) ;
- `gh pr merge` et `git push --force`.

Le reste demande confirmation, selon le mode choisi par chacun.

## Ajouter ou modifier

- **Skill** : `.claude/skills/<nom>/SKILL.md`, avec en en-tête `name` et `description`. La description dit quoi et quand : c'est elle qui fait choisir la skill. `disable-model-invocation: true` réserve la skill au lancement manuel.
- **Agent** : `.claude/agents/<nom>.md`, en-tête `name`, `description`, `tools` (liste fermée, à omettre pour tout hériter, MCP compris) et `model`.
- **Hook** : script Bun dans `.claude/hooks/`, déclaré dans `.claude/settings.json`. Il lit l'événement en JSON sur l'entrée standard et répond en JSON sur la sortie standard.
- **Réglage personnel** (modèle, permissions en plus, serveur MCP à soi) : `.claude/settings.local.json`, ou `~/.claude/` pour tous les projets.

Une règle qui vaut pour le code d'un sous-dépôt va dans son `CLAUDE.md`, pas dans `.claude/` : elle sert alors aussi à qui lance Claude Code dans ce sous-dépôt seul.
