# Fichiers synchronisés entre le front et le back

Sans monorepo, le front ne peut pas importer le code du back. Les fichiers dont les deux côtés ont besoin à l'identique sont donc recopiés. Le back est la référence : une modification part du back et se reporte dans le front, dans le même ticket.

| Back                                      | Front                                    | Rôle                                                                    | Vérification                                                                                    |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/ws/protocol.ts`                      | `src/lib/ws/protocol.ts`                 | Types des messages WebSocket ([websocket.md](websocket.md))             | Relecture : le back valide les messages, le front n'a que les types                             |
| `src/game/scoring/features.ts`            | `src/lib/sound-features.ts`              | Extraction du pitch et des attaques (référence et imitation)            | `diff -w` (seul l'en-tête diffère), `src/lib/sound-features.test.ts` contre les valeurs du back |
| `src/game/scoring/{pitch,rhythm,take}.ts` | `src/lib/scoring/{pitch,rhythm,take}.ts` | Scores de pitch, de rythme et d'une prise, pour la page `/lab` du front | `diff -w` (seul l'import de `SoundFeatures` diffère), `src/lib/scoring/scoring.test.ts`         |

## Règles

- Ne pas déplacer ni modifier un de ces fichiers sans reporter le changement dans l'autre dépôt. Un déplacement des types qu'ils importent ne change que leurs lignes d'import.
- `src/lib/ws/protocol.ts` du front importe `PlayerColorId` depuis `src/lib/player-colors.ts`, dont la palette doit rester alignée sur `PLAYER_COLORS` de `src/game/runtime/room.ts` du back.
- L'union `WheelRuleId` de `src/lib/ws/protocol.ts` du front doit rester alignée sur `wheelRuleIds` de `src/game/core/wheel-rules.ts` du back (règles de la roue, SCRUM-374). Le front n'a besoin que des identifiants : le back applique les règles de score et envoie `revealedScore` (note de la prise) et `revealedTotal` (total avec la règle), le front ne recopie pas leurs facteurs. Une règle ajoutée au back s'ajoute aussi au catalogue `src/lib/wheel/wheel-rules.ts` du front (libellé, couleur, icône, et traitement audio dans `src/lib/audio/sabotage.ts` pour un sabotage).
- Toute modification de l'algorithme d'extraction incrémente `version` dans `features.ts` (`scoring.md` du back).
- Après une modification du scoring côté back, régénérer les fixtures du front (`src/test/fixtures/sound-features.json` et `scores.json`) depuis le back. Les commandes, dans `analyse-imitation.md` et `lab.md` du front, supposent `FRONT=../mimicmimicparty-front` : c'est la disposition des submodules de ce dépôt.

Depuis la racine de ce dépôt :

```sh
diff -w mimicmimicparty-back/src/game/scoring/features.ts mimicmimicparty-front/src/lib/sound-features.ts
for f in pitch rhythm take; do diff -w mimicmimicparty-back/src/game/scoring/$f.ts mimicmimicparty-front/src/lib/scoring/$f.ts; done
```

## Pourquoi une copie

Choix fait dans l'ADR 0001 du back (pour `protocol.ts`) et l'ADR 0008 du back (pour `features.ts`) : le même algorithme des deux côtés garantit que la référence et l'imitation sont mesurées de la même façon. L'ADR 0001 du back prévoit de remplacer la copie par un package partagé si elle devient source d'erreurs.
