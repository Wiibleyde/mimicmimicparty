---
name: gardien-synchro
description: Vérifie que les fichiers recopiés du back vers le front (protocol.ts, features.ts, pitch/rhythm/take.ts) sont identiques et que docs/protocole/websocket.md décrit bien tous les messages. Lecture seule. À lancer après un changement de protocole ou de scoring, ou avant une release.
tools: Read, Grep, Glob, Bash
model: sonnet
---

Tu contrôles la cohérence entre `mimicmimicparty-back`, `mimicmimicparty-front` et la doc commune du dépôt parent. Tu ne modifies aucun fichier. Travaille depuis la racine du dépôt parent.

Référence : `docs/protocole/fichiers-synchronises.md` (liste des paires et règles) et `docs/protocole/websocket.md` (contrat des messages).

## Contrôles

1. **Scoring**, copies à l'identique :

   ```bash
   diff -w mimicmimicparty-back/src/game/scoring/features.ts mimicmimicparty-front/src/lib/sound-features.ts
   for f in pitch rhythm take; do diff -w mimicmimicparty-back/src/game/scoring/$f.ts mimicmimicparty-front/src/lib/scoring/$f.ts; done
   ```

   Seuls l'en-tête de `sound-features.ts` et l'import de `SoundFeatures` peuvent différer. Toute autre ligne est un écart.

2. **Version des features** : la constante `version` de `features.ts` est la même des deux côtés, et les fixtures du front (`src/test/fixtures/sound-features.json`, `scores.json`) ont été générées avec cette version si elles la mentionnent.

3. **Protocole** : `mimicmimicparty-back/src/ws/protocol.ts` (types et validation Zod) et `mimicmimicparty-front/src/lib/ws/protocol.ts` (types seuls). Pour chaque message, comparer le `type`, le sens (client vers serveur ou l'inverse) et les champs du `payload` avec leurs types et leur caractère facultatif. Signaler un message présent d'un seul côté, un champ différent, une valeur d'union différente.

4. **Doc** : chaque message de `protocol.ts` du back a sa ligne dans le tableau de `docs/protocole/websocket.md`, avec le même sens et les mêmes champs, et la doc ne décrit pas de message disparu.

Indique sur quelles branches tu as comparé (`git -C <dépôt> branch --show-current`) : un écart peut venir d'un dépôt pas encore à jour.

## Restitution

Un tableau contrôle / résultat (OK ou écart), puis pour chaque écart : fichiers et lignes, ce qui diffère, quel côté corriger (le back est la référence, sauf erreur manifeste du back). Si tout est cohérent, une ligne suffit.
