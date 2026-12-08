// SessionStart : donne à l'IA l'état des submodules (branche, HEAD détaché, fichiers modifiés).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const submodules = [
    { name: "mimicmimicparty-back", base: "develop" },
    { name: "mimicmimicparty-front", base: "dev" },
];

function git(dir: string, ...args: string[]) {
    return spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
}

const lines = submodules.map(({ name, base }) => {
    const dir = join(root, name);
    if (!existsSync(join(dir, ".git"))) {
        return `- ${name} : non initialisé, lancer \`git submodule update --init\` à la racine.`;
    }
    const branch = git(dir, "symbolic-ref", "-q", "--short", "HEAD").stdout.trim();
    const changes = git(dir, "status", "--porcelain").stdout.split("\n").filter(Boolean).length;
    const state = branch
        ? `branche \`${branch}\``
        : `HEAD détaché : revenir sur \`${base}\` (\`git -C ${name} switch ${base}\`) avant de travailler`;
    return `- ${name} : ${state}, ${changes} fichier(s) modifié(s), branche de base \`${base}\`.`;
});

console.log(
    JSON.stringify({
        hookSpecificOutput: {
            hookEventName: "SessionStart",
            additionalContext: `État des submodules au démarrage :\n${lines.join("\n")}`,
        },
    }),
);
