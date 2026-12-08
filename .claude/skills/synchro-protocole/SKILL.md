---
name: synchro-protocole
description: Procédure pour modifier le protocole WebSocket ou un fichier recopié du back vers le front (protocol.ts, features.ts, pitch/rhythm/take.ts) sans désynchroniser les deux dépôts ni la doc commune. À utiliser dès qu'un ticket touche un message WebSocket, l'extraction de features ou le scoring.
---

# Modifier le protocole ou un fichier synchronisé

Référence : `docs/protocole/fichiers-synchronises.md` et `docs/protocole/websocket.md` du dépôt parent. **Le back est la référence** : un changement part du back et se reporte dans le front, dans le même ticket.

| Back                                      | Front                                    |
| ----------------------------------------- | ---------------------------------------- |
| `src/ws/protocol.ts`                      | `src/lib/ws/protocol.ts`                 |
| `src/game/scoring/features.ts`            | `src/lib/sound-features.ts`              |
| `src/game/scoring/{pitch,rhythm,take}.ts` | `src/lib/scoring/{pitch,rhythm,take}.ts` |

## 1. Back

Sur `feature/SCRUM-XX-...` depuis `develop` :

- `src/ws/protocol.ts` : types et validation Zod du message.
- Traitement dans `src/ws/handler.ts`, `src/game/...` ; tests `*.test.ts` à côté du code.
- Tableau du protocole dans le `README.md` du back (exigé par son `CLAUDE.md`).
- Scoring : toute modification de l'algorithme d'extraction incrémente `version` dans `features.ts` (`docs/features/scoring.md` du back).

## 2. Front

Sur une branche du même nom depuis `dev` :

- `src/lib/ws/protocol.ts` : les mêmes types, sans la validation. Il importe `PlayerColorId` depuis `src/components/custom/color-picker.tsx`, qui ne doit pas bouger.
- Fichiers de scoring : copie à l'identique, seuls l'en-tête et les imports diffèrent.
- Scoring modifié : régénérer `src/test/fixtures/sound-features.json` et `scores.json` depuis le back (commandes dans `analyse-imitation.md` et `lab.md` du front ; `FRONT=../mimicmimicparty-front` correspond à la disposition des submodules).
- Utilisation du message : hooks, écrans, tests (faux WebSocket partagé dans `src/test/`, conventions dans `docs/features/tests.md` du front).

## 3. Contrôle

Depuis la racine du dépôt parent :

```bash
diff -w mimicmimicparty-back/src/game/scoring/features.ts mimicmimicparty-front/src/lib/sound-features.ts
for f in pitch rhythm take; do diff -w mimicmimicparty-back/src/game/scoring/$f.ts mimicmimicparty-front/src/lib/scoring/$f.ts; done
```

Puis l'agent `gardien-synchro`, qui compare aussi les types de `protocol.ts` et la doc.

## 4. Doc commune

Dans le dépôt parent, sur une branche depuis `main` :

- `docs/protocole/websocket.md` : une ligne par message (sens, `type`, `payload`, description).
- `docs/features/<flux>.md` si un flux de bout en bout change.
- Liens vers un sous-dépôt en URL GitHub absolue, jamais en lien relatif à travers le submodule.

## 5. PR

Trois PR liées entre elles, dans l'ordre back, front, parent (skill `ouvrir-pr`). Le front ne peut être mergé qu'avec ou après le back.
