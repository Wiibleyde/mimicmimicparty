---
name: ouvrir-pr
description: Commite, pousse et ouvre la PR GitHub d'un ticket selon les conventions du projet (Conventional Commits, titre [SCRUM-XX], base develop ou dev, sans mention de l'IA). À lancer à la main, par exemple « /ouvrir-pr » ou « /ouvrir-pr front ».
argument-hint: "[back|front|parent]"
disable-model-invocation: true
---

# Ouvrir une PR

Dépôt visé : `$ARGUMENTS`, sinon le sous-dépôt qui a des changements (demander s'il y en a plusieurs).

| Dépôt                   | Base      | Remote                                        |
| ----------------------- | --------- | --------------------------------------------- |
| `mimicmimicparty-back`  | `develop` | `https://github.com/Wiibleyde/mimicmimicparty-back`  |
| `mimicmimicparty-front` | `dev`     | `https://github.com/Wiibleyde/mimicmimicparty-front` |
| dépôt parent            | `main`    | `https://github.com/Wiibleyde/mimicmimicparty`       |

## 1. Contrôles

- Branche courante de la forme `feature/SCRUM-XX-...` (ou `chore/...`, `docs/...` dans le dépôt parent), jamais la base ni un HEAD détaché.
- Skill `verifier` : tout doit passer.
- Relire `git diff <base>...HEAD` et les fichiers non commités. Pour un changement non trivial, proposer l'agent `relecteur`.

## 2. Commits

- Conventional Commits avec le ticket : `feat: add X (SCRUM-XX)`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`. Dans le dépôt parent, le ticket est facultatif (`chore: bump submodules`).
- Message en anglais dans les sous-dépôts, comme l'historique (`git log --oneline -10`).
- Jamais de ligne `Co-Authored-By` ni de mention "Generated with" (un hook le refuse).
- Un commit par étape logique, pas de fichier hors sujet.

## 3. Description de la PR

Titre : `[SCRUM-XX] Description` (en français, comme les PR existantes : `gh pr list --state all --limit 5`).

```markdown
## Ticket

https://mimicmimicparty.atlassian.net/browse/SCRUM-XX

## Changements

- ...

## Tester

1. ...

## Docs

- `docs/features/...` mis à jour / sans objet

## PR liées

- back #..., front #..., parent #... (changement de protocole ou de flux commun)
```

Pas de mention de l'IA dans la description.

## 4. Confirmation puis envoi

Montrer à l'utilisateur les commits, le titre et la description, et **attendre son accord** avant :

```bash
git push -u origin HEAD
gh pr create --base <base> --title "[SCRUM-XX] ..." --body-file <fichier temporaire>
```

Donner ensuite le lien de la PR. Ne jamais merger : le merge se fait à la main, une fois le job `quality` vert.

## Changement de protocole ou de flux commun

Ouvrir les PR dans l'ordre back, front, dépôt parent (doc), et lier chacune aux autres dans la section « PR liées ».
