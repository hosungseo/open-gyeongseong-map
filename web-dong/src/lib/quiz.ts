import type { View } from "./types";

/** public/data/quiz.json, built by scripts/quiz.mjs: [dong id, ledger row]. */
export type QuizFile = { where: [string, number][]; owner: Record<string, [string, number][]> };
export type Question = { kind: "where" | "owner"; eid: string; row: number; /** A dong id (where) or an owner group (owner). */ answer: string; options: string[] };

const KINDS = ["where", "owner", "where", "owner", "where"] as const;
export const ROUND = KINDS.length;

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const take = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function makeRound(file: QuizFile, view: View): Question[] {
  const bu = new Map(view.dongs.map((d) => [d.eid, d.bu]));
  const eids = [...new Set(file.where.map((w) => w[0]))];
  const groups = Object.keys(file.owner), used = new Set<string>();
  return KINDS.map((kind) => {
    if (kind === "where") {
      const eid = take(eids.filter((e) => !used.has(e)));
      used.add(eid);
      const row = take(file.where.filter((w) => w[0] === eid))[1];
      // wrong answers from the same district first, so the choice is not obvious
      const others = shuffle(eids.filter((e) => e !== eid));
      const near = [...others.filter((e) => bu.get(e) === bu.get(eid)), ...others.filter((e) => bu.get(e) !== bu.get(eid))].slice(0, 3);
      return { kind, eid, row, answer: eid, options: shuffle([eid, ...near]) };
    }
    // the group first, then the lot: every group comes up, however few its lots
    const group = take(groups);
    const [eid, row] = take(file.owner[group].filter((w) => !used.has(`${w[1]}`)));
    used.add(`${row}`);
    const wrong = shuffle(groups.filter((g) => g !== group)).slice(0, 3);
    return { kind, eid, row, answer: group, options: shuffle([group, ...wrong]) };
  });
}
