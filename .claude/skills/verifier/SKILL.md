---
name: verifier
description: Lance les vérifications exigées par les CLAUDE.md (Biome, typecheck ou build, tests) dans les sous-dépôts modifiés, plus le contrôle des fichiers synchronisés. À utiliser avant tout commit ou PR, ou quand on demande « vérifie », « est-ce que ça passe ».
---

# Vérifier avant commit

Toutes les commandes se lancent dans le sous-dépôt concerné. Ne vérifier que les dépôts qui ont des changements (`git -C <dépôt> status --short` et `git -C <dépôt> diff --name-only <base>...HEAD`).

## Back (`mimicmimicparty-back`, base `develop`)

```bash
bun run check
bun run typecheck
bun test
```

Si `prisma/schema.prisma` a changé : une migration doit exister dans `prisma/migrations/` (`docs/features/prisma-migrations.md` du back). La CI la contrôle avec `bun run db:check`.

## Front (`mimicmimicparty-front`, base `dev`)

```bash
bun run check
bun run build
bun run test
```

`bun run test:e2e` seulement si des parcours `e2e/` ou les écrans qu'ils couvrent ont changé (`docs/features/tests.md` du front).

## Fins de ligne sous Windows

Avec `core.autocrlf=true`, les fichiers sont extraits en CRLF et Biome attend du LF. Le back a un `.gitattributes` (`eol=lf`) ; le front n'en a pas encore (vérifier `ls .gitattributes`).

Si `bun run check` échoue sur des fichiers non modifiés à cause des fins de ligne :

- vérifier seulement les fichiers changés : `bunx biome check <fichiers>` ;
- ne pas lancer `check:fix` sur tout le dépôt, qui réécrirait des dizaines de fichiers ;
- avant de commiter, annuler les fichiers dont `git diff --ignore-cr-at-eol` est vide.

Dans le back, Biome formate aussi le Markdown : formater les docs avec `bunx biome format --write <fichier>`, pas avec Prettier.

## Fichiers synchronisés

Si un fichier de `docs/protocole/fichiers-synchronises.md` (dépôt parent) a changé, lancer depuis la racine du dépôt parent :

```bash
diff -w mimicmimicparty-back/src/game/scoring/features.ts mimicmimicparty-front/src/lib/sound-features.ts
for f in pitch rhythm take; do diff -w mimicmimicparty-back/src/game/scoring/$f.ts mimicmimicparty-front/src/lib/scoring/$f.ts; done
```

Seuls l'en-tête et les imports doivent différer. Pour `protocol.ts`, comparer les types des messages et vérifier que `docs/protocole/websocket.md` est à jour (agent `gardien-synchro`).

## Doc

Un changement de comportement met à jour `docs/features/` du dépôt dans la même PR ; un flux front et back, la doc du dépôt parent.

## Résultat

Restituer un tableau dépôt / commande / résultat, avec les erreurs utiles en clair. Corriger seulement ce qui relève du changement en cours ; une erreur préexistante se signale sans se corriger.
