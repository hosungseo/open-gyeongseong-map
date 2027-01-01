/** Looking up and filling in the texts of words.ts, and showing ledger values in either language. No React here: the tests use it too. */
import { WORDS, type Lang, type Word } from "./words.ts";

/** The particle of the pair that fits the last sound: 이/가, 을/를, 은/는. */
const particle = (word: string, pair: string) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? pair[0] : pair[1]);
export type Values = Record<string, string | number>;
const nf = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
export const n = (v: number) => nf.format(v);

export function fill(text: string, v: Values = {}) {
  return text.replace(/\{(\w+)(?:\|(..))?\}/g, (_, k: string, pair?: string) => {
    if (!(k in v)) throw new Error(`no value for {${k}} in "${text}"`);
    const s = String(v[k]);
    if (pair === "-s") return s === "1" ? "" : "s";
    return pair ? s + particle(s, pair) : s;
  });
}
export const raw = (lang: Lang, key: Word): string => WORDS[key][lang === "ko" ? 0 : lang === "ja" ? 1 : 2];
/** A text as plain letters. */
export const say = (lang: Lang, key: Word, v?: Values) => fill(raw(lang, key), v).replaceAll("**", "");
/** The text of a code in the data. */
export const sayCode = (lang: Lang, kind: string, code: string) => {
  const key = `${kind}:${code}` as Word;
  if (!(key in WORDS)) throw new Error(`no text for ${key}`);
  return raw(lang, key);
};

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]+/g;
/**
 * A name, address or lot number of the ledger. In Japanese the hanja stay as they are written there; the marks for
 * letters that could not be read are translated, and the few names the ledger itself writes in hangul are named as such.
 */
export const ledgerText = (lang: Lang, s: string) =>
  lang === "ko" ? s : s === "못 읽음" ? raw(lang, "unread") : s === "결번" ? raw(lang, "ketsuban") : s === "말소" ? raw(lang, "struck") : s.replaceAll("못 읽음", raw(lang, "unread.in")).replace(HANGUL, (m) => (raw(lang, "unread.in").includes(m) ? m : raw(lang, "hangul.in")));

export const pct = (lang: Lang, v: number | null) => (v === null ? "—" : v > 0 && v < 0.1 ? raw(lang, "pct.tiny") : `${v.toFixed(1)}%`);
export const pct0 = (lang: Lang, v: number | null) => (v === null ? "—" : v > 0 && v < 1 ? raw(lang, "pct0.tiny") : `${Math.round(v)}%`);
export const signed = (lang: Lang, v: number) => (v > 0 ? say(lang, "more", { n: n(v) }) : v < 0 ? say(lang, "less", { n: n(-v) }) : raw(lang, "same"));
/** What a land category means, or nothing when it says no more than the ledger's own word. */
export const jimokGloss = (lang: Lang, k: string) => { const key = `jimok:${k}`; if (!(key in WORDS)) return ""; const w = raw(lang, key as Word); return w === k ? "" : w; };
