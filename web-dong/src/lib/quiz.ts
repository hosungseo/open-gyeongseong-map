
/** public/data/quiz.json, built by scripts/quiz.mjs: [dong id, ledger row]. */
export type QuizFile = { /** Today's names, [ko, ja, en]. */ names: [string, string, string][]; where: [string, number, right: number[], wrong: number[]][]; owner: Record<string, [string, number][]> };
export type Question = { kind: "where" | "owner"; eid: string; row: number; /** An index into `names` (where) or an owner group (owner). */ answer: string; options: string[] };

const KINDS = ["where", "owner", "where", "owner", "where"] as const;
export const ROUND = KINDS.length;

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const take = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function makeRound(file: QuizFile): Question[] {
  const eids = [...new Set(file.where.map((w) => w[0]))];
  const groups = Object.keys(file.owner), used = new Set<string>();
  return KINDS.map((kind) => {
    if (kind === "where") {
      const eid = take(eids.filter((e) => !used.has(e)));
      used.add(eid);
      const [, row, right, wrong] = take(file.where.filter((w) => w[0] === eid));
      const answer = String(right[0]);
      return { kind, eid, row, answer, options: shuffle([answer, ...shuffle(wrong).slice(0, 3).map(String)]) };
    }
    // the group first, then the lot: every group comes up, however few its lots
    const group = take(groups);
    const [eid, row] = take(file.owner[group].filter((w) => !used.has(`${w[1]}`)));
    used.add(`${row}`);
    const wrong = shuffle(groups.filter((g) => g !== group)).slice(0, 3);
    return { kind, eid, row, answer: group, options: shuffle([group, ...wrong]) };
  });
}
