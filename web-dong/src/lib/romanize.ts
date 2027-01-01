/** Revised Romanization of the neighbourhood names of the ledger, with the sound changes between syllables. */
const LEAD = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const VOWEL = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const TAIL = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
/** How a final consonant is carried over to a following vowel. */
const CARRIED: Record<number, string> = { 1: "g", 4: "n", 7: "d", 8: "r", 16: "m", 17: "b", 19: "s", 21: "ng", 22: "j" };
const N = 2, R = 5, M = 6, VOWEL_LEAD = 11;

function word(text: string): string {
  const parts = [...text].map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c < 0 || c > 11171 ? ch : { lead: Math.floor(c / 588), vowel: Math.floor((c % 588) / 28), tail: c % 28 };
  });
  let out = "", carry: string | null = null;
  parts.forEach((p, i) => {
    if (typeof p === "string") { out += p; carry = null; return; }
    const next = parts[i + 1];
    let lead: string = carry ?? LEAD[p.lead], tail = TAIL[p.tail];
    carry = null;
    if (p.tail && typeof next === "object") {
      const to = next.lead;
      if (to === VOWEL_LEAD && CARRIED[p.tail]) { tail = tail === "ng" ? "ng" : ""; carry = p.tail === 21 ? "" : CARRIED[p.tail]; }
      else if (tail === "n" && to === R) { tail = "l"; carry = "l"; }
      else if (tail === "l" && (to === N || to === R)) carry = "l";
      else if ((tail === "ng" || tail === "m") && to === R) carry = "n";
      else if (to === N || to === M || to === R) {
        const nasal = tail === "k" ? "ng" : tail === "t" ? "n" : tail === "p" ? "m" : "";
        if (nasal) { tail = nasal; if (to === R) carry = "n"; }
      }
    }
    out += lead + VOWEL[p.vowel] + tail;
  });
  return out;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 「광희정1정목」 → 「Gwanghui-jeong 1-jeongmok」, 「가회동」 → 「Gahoe-dong」. */
export function romanize(name: string): string {
  const [, base, no] = name.match(/^(.*?)(?:(\d)정목)?$/)!;
  const numbered = base.match(/^(.+?)(\d)동$/);
  const main = numbered ? `${cap(word(numbered[1]))} ${numbered[2]}-dong`
    : base.length > 1 && /[동정통]$/.test(base) ? `${cap(word(base.slice(0, -1)))}-${word(base.slice(-1))}` : cap(word(base));
  return no ? `${main} ${no}-jeongmok` : main;
}
/** Latin letters only, so spaces, hyphens and capitals do not matter in a search. */
export const latin = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
