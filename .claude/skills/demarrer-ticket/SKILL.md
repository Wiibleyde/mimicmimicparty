---
name: demarrer-ticket
description: Démarre un ticket Jira SCRUM-XX dans le bon sous-dépôt - lit le ticket, met la branche de base à jour, crée la branche feature et propose un plan avant de coder. À utiliser quand on commence un ticket (« démarre SCRUM-123 », « on attaque le 431 »).
argument-hint: SCRUM-XX
---

# Démarrer un ticket

Ticket : `$ARGUMENTS` (préfixer par `SCRUM-` si seul le numéro est donné).

## 1. Lire le ticket

Via le serveur MCP `atlassian` : site `mimicmimicparty.atlassian.net` (cloudId `6022556f-1ad3-416f-b772-6630fc1511bf`), projet `SCRUM`.

Relever : résumé, description, critères d'acceptation, labels (`Back`, `Front`, `Infra`, `BDD`...), sous-tâches, tickets liés, epic parent.

Si le serveur n'est pas connecté, demander à l'utilisateur de lancer `/mcp` pour s'authentifier, ou de coller le contenu du ticket. Ne pas inventer de critères.

## 2. Choisir le ou les dépôts

| Indice                                                    | Dépôt                                     | Branche de base |
| --------------------------------------------------------- | ----------------------------------------- | --------------- |
| Label `Back`, `BDD`, API, WebSocket côté serveur, scoring | `mimicmimicparty-back`                    | `develop`       |
| Label `Front`, écran, maquette Figma, sous-tâche « Brancher » | `mimicmimicparty-front`               | `dev`           |
| Protocole WebSocket ou fichier recopié                    | les deux, puis le dépôt parent pour la doc | voir skill `synchro-protocole` |
| Stack de dev, doc commune, ADR commun                     | dépôt parent                              | `main`          |

En cas de doute, demander.

## 3. Préparer la branche

Pour chaque dépôt retenu :

```bash
git -C <dépôt> status --short          # doit être vide, sinon s'arrêter et demander
git -C <dépôt> fetch origin
git -C <dépôt> switch <base>
git -C <dépôt> pull --ff-only
git -C <dépôt> switch -c feature/SCRUM-XX-description-courte
```

Le slug suit les branches existantes (`git -C <dépôt> branch -r`) : quelques mots en kebab-case, sans accent. Si la branche existe déjà, la reprendre au lieu d'en créer une.

## 4. Se mettre en contexte

- Lire le `CLAUDE.md` du dépôt : ses règles s'appliquent à tout le code écrit.
- Lire les docs liées : `docs/features/` et `docs/adr/` du dépôt, et celles du dépôt parent si le flux traverse front et back.
- Repérer le code concerné (Grep, Glob) sans le modifier.

## 5. Restituer et attendre

Présenter à l'utilisateur :

1. le ticket en deux ou trois phrases et ses critères d'acceptation ;
2. le ou les dépôts et la branche créée ;
3. les fichiers probablement touchés ;
4. un plan en étapes courtes, tests et docs compris ;
5. les questions ouvertes.

Ne pas commencer à coder avant validation du plan.
