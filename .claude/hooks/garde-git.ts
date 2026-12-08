// PreToolUse (Bash, PowerShell) : refuse les commandes git et gh contraires aux règles des CLAUDE.md.
// Analyse au mieux la commande : les `git switch` et `git checkout` d'une commande composée sont suivis
// (un push ou un commit placé après est jugé sur la nouvelle branche), un `cd` ne l'est pas.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

type HookInput = { tool_input?: { command?: string }; cwd?: string };

const input = (await Bun.stdin.json()) as HookInput;
const command = input.tool_input?.command ?? "";
const cwd = input.cwd ?? process.cwd();

function deny(reason: string): never {
    console.log(
        JSON.stringify({
            hookSpecificOutput: {
                hookEventName: "PreToolUse",
                permissionDecision: "deny",
                permissionDecisionReason: reason,
            },
        }),
    );
    process.exit(0);
}

function gitIn(dir: string, ...args: string[]) {
    return spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
}

function repoDir(segment: string): string {
    const match = segment.match(/\bgit\s+-C\s+("[^"]+"|'[^']+'|\S+)/);
    return match ? resolve(cwd, match[1].replace(/^["']|["']$/g, "")) : cwd;
}

const branchByDir = new Map<string, string | null>();

function currentBranch(dir: string): string | null {
    if (branchByDir.has(dir)) return branchByDir.get(dir) ?? null;
    const result = gitIn(dir, "symbolic-ref", "-q", "--short", "HEAD");
    return result.status === 0 ? result.stdout.trim() : null;
}

function refExists(dir: string, ref: string): boolean {
    return gitIn(dir, "rev-parse", "--verify", "--quiet", ref).status === 0;
}

function subcommandIndex(args: string[]): number {
    let index = 1;
    while (index < args.length && args[index].startsWith("-")) {
        index += args[index] === "-C" || args[index] === "-c" ? 2 : 1;
    }
    return index;
}

function trackSwitch(dir: string, args: string[], index: number) {
    const isSwitch = args[index] === "switch";
    const rest = args.slice(index + 1);
    if (rest.includes("--")) return;

    const create = rest.findIndex((a) => ["-c", "-C", "--create", "--force-create", "-b", "-B"].includes(a));
    if (create !== -1) {
        if (rest[create + 1]) branchByDir.set(dir, rest[create + 1]);
        return;
    }
    if (rest.includes("--detach") || (isSwitch && rest.includes("-d"))) {
        branchByDir.set(dir, null);
        return;
    }

    const targets = rest.filter((a) => !a.startsWith("-"));
    if (targets.length !== 1) return;
    const [target] = targets;
    if (isSwitch || refExists(dir, `refs/heads/${target}`) || refExists(dir, `refs/remotes/origin/${target}`)) {
        branchByDir.set(dir, target);
    } else if (refExists(dir, `${target}^{commit}`)) {
        branchByDir.set(dir, null);
    }
}

const segments = command.split(/&&|\|\||;|\r?\n|\|/).map((s) => s.trim());

if (segments.some((s) => /^gh\s+pr\s+merge\b/.test(s))) {
    deny("Pas de merge par l'IA : une PR se merge à la main, une fois le job `quality` vert (CLAUDE.md des sous-dépôts).");
}

const writesAttribution = segments.some((s) => /\bgit\b.*\bcommit\b|^gh\s+pr\s+(create|edit)\b/.test(s));
if (writesAttribution && /co-authored-by|generated with/i.test(command)) {
    deny("Pas de ligne `Co-Authored-By` ni de mention \"Generated with\" dans les commits et les PR (CLAUDE.md). Retirer la ligne et relancer.");
}

for (const segment of segments) {
    if (!/^git\b/.test(segment)) continue;
    const dir = repoDir(segment);
    const args = segment.split(/\s+/);
    const subcommand = subcommandIndex(args);

    if (args[subcommand] === "switch" || args[subcommand] === "checkout") {
        trackSwitch(dir, args, subcommand);
        continue;
    }

    if (/\bpush\b/.test(segment)) {
        if (args.some((a) => a === "-f" || a === "--force" || /^\+/.test(a))) {
            deny("Pas de push forcé. Si l'historique doit vraiment être réécrit, utiliser `--force-with-lease` après accord explicite de l'utilisateur.");
        }
        const pushesMain = args.some((a) => /^(\S*:)?(refs\/heads\/)?main$/.test(a));
        const refspecs = args.slice(args.indexOf("push") + 1).filter((a) => !a.startsWith("-"));
        const pushesCurrent = refspecs.length <= 1 || refspecs.includes("HEAD");
        if (pushesMain || (currentBranch(dir) === "main" && pushesCurrent)) {
            deny("Pas de push sur `main` : on passe par une branche et une PR (seul le workflow Release écrit sur `main` des sous-dépôts).");
        }
    }

    if (/\bcommit\b/.test(segment) && currentBranch(dir) === null) {
        deny(
            `HEAD détaché dans ${dir} : un commit se fait sur une branche créée depuis \`develop\` (back) ou \`dev\` (front). Faire d'abord \`git switch <base>\` puis \`git switch -c feature/SCRUM-XX-...\`.`,
        );
    }
}
