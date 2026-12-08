---
name: maj-submodules
description: Met à jour les pointeurs des submodules du dépôt parent vers la dernière version publiée de develop (back) et dev (front), sans toucher aux branches de travail. À utiliser pour « bump les submodules », à chaque release, ou quand une doc commune dépend d'un changement mergé.
---

# Mettre à jour les pointeurs des submodules

Les pointeurs ne suivent pas chaque commit : on les met à jour quand une doc du dépôt parent dépend d'un changement mergé dans un sous-dépôt, et à chaque release (ADR 0001 du dépôt parent).

## Piège à éviter

`git add mimicmimicparty-back` enregistre le commit **actuellement extrait** dans le submodule, souvent une branche de travail locale. On fixe donc le pointeur directement sur le commit publié, sans toucher au dossier du submodule.

## Étapes

Depuis la racine du dépôt parent :

```bash
git status --short                      # seuls les submodules peuvent apparaître
git switch main && git pull --ff-only
git switch -c chore/bump-submodules

git -C mimicmimicparty-back fetch origin
git -C mimicmimicparty-front fetch origin
back=$(git -C mimicmimicparty-back rev-parse origin/develop)
front=$(git -C mimicmimicparty-front rev-parse origin/dev)
git update-index --cacheinfo 160000,$back,mimicmimicparty-back
git update-index --cacheinfo 160000,$front,mimicmimicparty-front

git diff --cached --submodule=log       # liste des commits embarqués
```

Pour un commit précis plutôt que le bout de branche, vérifier qu'il est publié : `git -C <submodule> branch -r --contains <sha>` doit citer `origin/develop` ou `origin/dev`.

Montrer à l'utilisateur la liste des commits embarqués, puis commiter :

```bash
git commit -m "chore: bump submodules"
```

`git status` affiche ensuite encore les submodules comme modifiés si une branche de travail y est extraite : c'est normal.

PR vers `main` du dépôt parent avec le skill `ouvrir-pr parent`. `push.recurseSubmodules check` (README) refuse un pointeur vers un commit absent du remote.

## Mettre les dossiers au niveau des pointeurs

Seulement à la demande, et si les submodules n'ont pas de travail en cours :

```bash
git submodule update
git -C mimicmimicparty-back switch develop
git -C mimicmimicparty-front switch dev
```

`git submodule update` détache les submodules : toujours revenir sur la branche ensuite.
