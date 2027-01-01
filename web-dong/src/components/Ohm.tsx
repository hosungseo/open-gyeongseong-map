"use client";

import { memo, useEffect } from "react";
import { useLang } from "@/lib/lang";
import { ohmPath, type Boxed, type OhmBase, type Source } from "@/lib/ohm";
import { n } from "@/lib/say";
import Report from "./Report";

const HANGUL = /[\uac00-\ud7a3]/;

/** The words for names, dates and sources. A source is shown as it was written; a Korean one is marked as such. */
function useSaid() {
  const L = useLang(), { ko, t } = L;
  const name = (i: OhmBase & { kind?: string }) => {
    const kind = t(`ohm.kind.${(i.kind ?? "building") as Boxed["kind"]}`);
    if (ko) return i.name ? (i.hanja && i.hanja !== i.name ? `${i.name} ${i.hanja}` : i.name) : t("ohm.unnamed", { kind });
    return i.hanja ?? (i.name && !HANGUL.test(i.name) ? i.name : t(i.name ? "ohm.nohanja" : "ohm.unnamed", { kind }));
  };
  const date = (d: string, circa: boolean) => {
    const [y, m, day] = d.match(/\d+/g) ?? [d];
    const text = day ? t("ohm.ymd", { y, m: Number(m), d: Number(day) }) : m ? t("ohm.ym", { y, m: Number(m) }) : t("ohm.y", { y });
    return circa ? t("ohm.circa", { date: text }) : text;
  };
  /** A source by its name, linked when it has an address; with no confirmed name the address stands (only its host on a lot card). */
  const value = ([, text, url]: Source, short = false) => {
    const words = text && <span className="orig" lang={HANGUL.test(text) ? "ko" : undefined}>{text}</span>;
    if (!url) return words;
    return <a href={url} target="_blank" rel="noreferrer">{words ?? (short ? new URL(url).hostname : url)}</a>;
  };
  return { ...L, name, date, value };
}

/** Thin lines and a faint pattern, over the lot colours. Drawn from later material: dotted. */
export const OhmShapes = memo(function OhmShapes({ items }: { items: Boxed[] }) {
  const d = (f: (i: Boxed) => boolean) => items.filter(f).map(ohmPath).join("");
  const area = (i: Boxed) => i.area && i.kind !== "ground";
  return (
    <g className="ohm">
      <path d={d((i) => area(i) && !i.late)} className="ohmArea" fill="url(#ohmHatch)" fillRule="evenodd" />
      <path d={d((i) => area(i) && Boolean(i.late))} className="ohmArea late" fill="url(#ohmHatch)" fillRule="evenodd" />
      <path d={d((i) => !area(i) && !i.late)} className="ohmLine" />
      <path d={d((i) => !area(i) && Boolean(i.late))} className="ohmLine late" />
    </g>
  );
});

/** Names, only close up; a name that would cover another one, or a lot number, is left out. The larger places come first. */
export function OhmNames({ items, k, view, taken }: { items: Boxed[]; k: number; /** x0, y0, x1, y1 on screen, in map metres. */ view: number[]; taken: number[][] }) {
  const { name } = useSaid();
  if (k < 1.6) return null;
  const used = [...taken], size = (i: Boxed) => (i.box[2] - i.box[0]) * (i.box[3] - i.box[1]);
  const shown = items.filter((i) => i.name && i.box[2] > view[0] && i.box[0] < view[2] && i.box[3] > view[1] && i.box[1] < view[3] && Math.max(i.box[2] - i.box[0], i.box[3] - i.box[1]) * k > 14)
    .sort((a, b) => size(b) - size(a)).flatMap((i) => {
      const text = name(i), x = (i.box[0] + i.box[2]) / 2, y = (i.box[1] + i.box[3]) / 2, w = text.length * 11.5 / 2 + 2;
      const r = [x * k - w, y * k - 7, x * k + w, y * k + 7];
      if (used.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) return [];
      used.push(r);
      return [{ id: i.id, x, y, text }];
    });
  return <g className="ohm">{shown.map((s) => <text key={s.id} x={s.x} y={s.y} dy="0.36em" fontSize="11em" className="label ohmName">{s.text}</text>)}</g>;
}

const ROLE = { shape: "ohm.from.shape", start: "ohm.from.start", end: "ohm.from.end", name: "ohm.from.name" } as const;

export function OhmCard({ item, year, onClose }: { item: Boxed; /** Of the old city map, for the name it writes at the same place. */ year: number | null; onClose: () => void }) {
  const { t, T, code, name, date, value, comma, dot } = useSaid();
  useEffect(() => { // Esc closes this first, before the lot or the dong
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target instanceof HTMLInputElement) && !document.querySelector("dialog[open]")) { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);
  return (
    <section className="ohmCard" aria-label={t("ohm.card")}>
      <header><b>{name(item)}</b><button className="shut" onClick={onClose} aria-label={t("ohm.close")}>✕</button></header>
      <p>{t(`ohm.kind.${item.kind}`)} {dot} {t("ohm.period", { from: date(item.s, item.sc), to: item.e ? date(item.e, item.ec) : t("ohm.noend") })}</p>
      {item.late && <p className="state">{t("ohm.late", { year: String(item.late) })}</p>}
      {item.fac && year && <p className="both">{T("ohm.both", { year, name: code("place", item.fac), here: name(item) })}</p>}
      <dl>{item.src.map((s) => <div key={s.join()}><dt>{s[0].map((r) => t(ROLE[r])).join(comma)}</dt><dd>{value(s)}</dd></div>)}</dl>
      {!item.src.some(([roles]) => roles.includes("shape")) && <p>{t("ohm.noshape")}</p>}
      <Report form={() => ({
        title: t("report.title", { what: name(item) }),
        target: [[t("report.kind"), t("report.kind.building")], [t("report.id"), item.id], [t("report.name"), name(item)]],
        current: [
          [t("report.kind"), t(`ohm.kind.${item.kind}`)], [t("report.period"), `${date(item.s, item.sc)} ~ ${item.e ? date(item.e, item.ec) : t("ohm.noend")}`],
          [t("report.address"), window.location.href],
        ],
        source: item.src.map(([roles, text, url]) => `${roles.map((r) => t(ROLE[r])).join(comma)}: ${[text, url].filter(Boolean).join(" ")}`),
      })} />
    </section>
  );
}

/** The line on a lot card. It never says whose the building was. */
export function OhmLotLine({ list }: { list: OhmBase[] }) {
  const { t, T, name, value, comma } = useSaid(), shown = list.slice(0, 3);
  return (
    <p className="ohmHere">{T("ohm.here")} {shown.map((i, k) => {
      const shape = i.src.find(([r]) => r.includes("shape")), src = shape ?? i.src[0];
      return <span key={i.id}>{k > 0 && comma}<b>{name(i)}</b> ({t(shape ? "ohm.src.shape" : "ohm.src.period")} {value(src, true)}{i.late && `${comma}${t("ohm.late", { year: String(i.late) })}`})</span>;
    })}{list.length > shown.length && ` ${t("ohm.more", { n: n(list.length - shown.length) })}`}. {t("ohm.notowner")}</p>
  );
}
