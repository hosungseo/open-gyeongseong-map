/** Today's names of the neighbourhoods (modern.json, made by scripts/modern.mjs) and search by them. */
import modern from "./modern.json" with { type: "json" };
import { latin } from "./romanize.ts";

const NAMES = modern as unknown as Record<string, [string, string, string][]>;
export const modernOf = (dong: string) => NAMES[dong] ?? [];
export const modernNames = (dong: string, lang: "ko" | "ja" | "en") => modernOf(dong).map((n) => n[lang === "ko" ? 0 : lang === "ja" ? 1 : 2]);

/** Does a name of today of this neighbourhood answer the search? Two letters at least, so one syllable does not match half the city. */
export function namesToday(dong: string, q: string): boolean {
  const text = q.trim().replace(/[역駅]$/, (m) => m);
  if (text.length < 2) return false;
  const roman = /^[a-z0-9 -]+$/i.test(text) ? latin(text) : "";
  return modernOf(dong).some(([ko, ja, en]) => ko.includes(text) || ja.includes(text) || (roman.length > 2 && latin(en).includes(roman)));
}
