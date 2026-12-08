// PostToolUse (Edit, Write) : quand un fichier recopié entre le back et le front est modifié,
// rappelle à l'IA de reporter le changement (docs/protocole/fichiers-synchronises.md).

type HookInput = { tool_input?: { file_path?: string } };

const input = (await Bun.stdin.json()) as HookInput;
const path = (input.tool_input?.file_path ?? "").replaceAll("\\", "/");
const match = path.match(/mimicmimicparty-(back|front)\/(.+)$/);
if (!match) process.exit(0);
const [, side, file] = match;

const pairs = [
    {
        back: "src/ws/protocol.ts",
        front: "src/lib/ws/protocol.ts",
        then: "Mettre à jour `docs/protocole/websocket.md` du dépôt parent et le tableau du protocole dans le README du back. Le back garde la validation, le front n'a que les types.",
    },
    {
        back: "src/game/scoring/features.ts",
        front: "src/lib/sound-features.ts",
        then: "Si l'algorithme change, incrémenter `version` dans `features.ts` et régénérer `src/test/fixtures/sound-features.json` du front (`analyse-imitation.md` du front).",
    },
    ...["pitch", "rhythm", "take"].map((name) => ({
        back: `src/game/scoring/${name}.ts`,
        front: `src/lib/scoring/${name}.ts`,
        then: "Régénérer `src/test/fixtures/scores.json` du front (`lab.md` du front).",
    })),
];

const pair = pairs.find((p) => (side === "back" ? p.back : p.front) === file);
if (!pair) process.exit(0);

const other = side === "back" ? `mimicmimicparty-front/${pair.front}` : `mimicmimicparty-back/${pair.back}`;
const direction =
    side === "back"
        ? `Reporter le changement dans \`${other}\` dans le même ticket.`
        : `Le back est la référence : le même changement doit partir de \`${other}\`.`;

console.log(
    JSON.stringify({
        hookSpecificOutput: {
            hookEventName: "PostToolUse",
            additionalContext: `Fichier synchronisé modifié (mimicmimicparty-${side}/${file}). ${direction} ${pair.then} Vérifier avec \`diff -w mimicmimicparty-back/${pair.back} mimicmimicparty-front/${pair.front}\` depuis la racine du dépôt parent. Procédure complète : skill synchro-protocole.`,
        },
    }),
);
