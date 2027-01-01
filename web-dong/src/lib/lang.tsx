"use client";

import { createContext, Fragment, type ReactNode, useContext, useMemo } from "react";
import { type Values, fill, jimokGloss, ledgerText, pct, pct0, raw, say, sayCode, signed } from "./say";
import type { Dong } from "./types";
import { romanize } from "./romanize";
import type { Lang, Word } from "./words";

type Pieces = Record<string, ReactNode>;
/** The text with its bold parts and with figures or other elements in place of {x}. */
function rich(text: string, v: Pieces = {}): ReactNode[] {
  const plain = Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string" || typeof x === "number")) as Values;
  const put = (s: string, at: string) => s.split(/(\{\w+(?:\|..)?\})/).filter(Boolean).map((p, i) => {
    const k = p.match(/^\{(\w+)/)?.[1];
    if (k === undefined || k in plain) return k === undefined ? p : fill(p, plain);
    // a figure given as its own element says its value, which decides the English plural ending
    const value = (v[k] as { props?: { v?: unknown } } | undefined)?.props?.v;
    return <Fragment key={`${at}.${i}`}>{p.endsWith("|-s}") ? (value === 1 ? "" : "s") : v[k]}</Fragment>;
  });
  return text.split("**").flatMap((s, i) => (i % 2 ? [<b key={i}>{put(s, String(i))}</b>] : put(s, String(i))));
}

function make(lang: Lang, dongs: Dong[]) {
  const names = new Map(dongs.map((d) => [d.dong, d.hanja]));
  const dong = (name: string) => (lang === "ko" ? name : lang === "en" ? romanize(name) : names.get(name) ?? raw(lang, "unread"));
  return {
    lang, ko: lang === "ko",
    t: (key: Word, v?: Values) => say(lang, key, v),
    T: (key: Word, v?: Pieces) => rich(raw(lang, key), v),
    /** The text of a code in the data files. */
    code: (kind: string, code: string) => sayCode(lang, kind, code),
    dong,
    /** 「천연동 120」 as it comes in the lot files */
    dongLot: (s: string) => { const i = s.lastIndexOf(" "); return `${dong(s.slice(0, i))} ${s.slice(i + 1)}`; },
    book: (s: string) => ledgerText(lang, s),
    jimok: (k: string) => jimokGloss(lang, k),
    /** The land category as in the ledger with its everyday word: 「田 밭」, 「田（畑）」. */
    jimokBoth: (k: string) => { const g = jimokGloss(lang, k), s = ledgerText(lang, k); return !g || g === s ? s : lang === "ko" ? `${s} ${g}` : lang === "en" ? `${s} (${g})` : `${s}（${g}）`; },
    pct: (v: number | null) => pct(lang, v), pct0: (v: number | null) => pct0(lang, v), signed: (v: number) => signed(lang, v),
    /** Between the items of a list, and between two numbers of one cell. */
    comma: lang === "ja" ? "、" : ", ", dot: lang === "ja" ? "・" : "·",
  };
}
export type Say = ReturnType<typeof make>;
const Ctx = createContext<Say>(make("ko", []));
export const useLang = () => useContext(Ctx);
export function LangProvider({ lang, dongs, children }: { lang: Lang; dongs: Dong[] | undefined; children: ReactNode }) {
  const value = useMemo(() => make(lang, dongs ?? []), [lang, dongs]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
