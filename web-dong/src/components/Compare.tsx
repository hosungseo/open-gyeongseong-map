"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GROUP_OF_CLASS } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { useLots } from "@/lib/lotStore";
import { pathOf, pickRow, unpackLots, type DongLots } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";
import meta from "@/lib/erasMeta.json";
import { loadLots, loaded } from "@/lib/lotStore";

type Key = "y07" | "y12" | "y36" | "now";
const KEYS: Key[] = ["y07", "y12", "y36", "now"];
/** Where each map can be seen: the museum's page, the National Archives, the licence page of OpenStreetMap. */
const LINK: Record<Key, string> = {
  y07: "https://museum.seoul.go.kr/www/relic/RelicView.do?mcsjgbnc=PS01003026001&mcseqno1=015439&mcseqno2=00000&cdLanguage=KOR",
  y12: "https://www.archives.go.kr",
  y36: "https://museum.seoul.go.kr/www/relic/RelicView.do?mcsjgbnc=PS01003026001&mcseqno1=013639&mcseqno2=00000&cdLanguage=KOR",
  now: "https://www.openstreetmap.org/copyright",
};
type At = { cx: number; cy: number; mpp: number };

const inside = (x: number, y: number, poly: number[][]) => poly.reduce((odd, [ax, ay], i) => {
  const [bx, by] = poly[(i + 1) % poly.length];
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
}, false);
/** What can be said of one pane at its middle: no sheet there, or how far off it is, when that was looked at. */
function standing(k: Key, x: number, y: number): { none?: true; unchecked?: true; joined?: true } {
  if (k === "y07") return !inside(x, y, meta.y07_frame) ? { none: true } : inside(x, y, meta.y07_checked) ? {} : { unchecked: true };
  const [x0, y0, x1, y1] = meta.now_box;
  if (k === "now") return x < x0 || x > x1 || y < y0 || y > y1 ? { none: true } : {};
  if (k !== "y36") return {};
  const top = meta.sheets.findLast((s) => inside(x, y, s.poly)); // the one drawn last is the one seen
  return !top ? { none: true } : top.checked ? {} : { unchecked: true, joined: top.id === "s11" ? true : undefined };
}

/** The pictures of one time that touch the view. Nothing is asked for that is not on screen. */
export function Tiles({ era, box }: { era: "y07" | "y36" | "now"; box: number[] }) {
  const span = meta.size * meta.res[era], [bx, by] = era === "now" ? meta.now_box : meta.box; // today's pictures start further west
  return (
    <>
      {(meta.tiles[era] as string[]).map((k) => {
        const [i, j] = k.split("_").map(Number), x = bx + i * span, y = by + j * span;
        if (x > box[2] || x + span < box[0] || y > box[3] || y + span < box[1]) return null;
        return <image key={k} href={`/data/eras/${era}/${k}.webp`} x={x} y={y} width={span * 1.001} height={span * 1.001} preserveAspectRatio="none" />;
      })}
    </>
  );
}

/** The 1912 pane: the lot lines this screen reads off the cadastral sheets, in one colour, with their numbers close up. */
export function Cadastre({ view, rows, box, mpp }: { view: View; rows: Parcel[]; box: number[]; mpp: number }) {
  const [, arrived] = useState(0), made = useRef(new Map<string, DongLots>());
  const near = Object.entries(view.lots).filter(([, l]) => l.box[2] > box[0] && l.box[0] < box[2] && l.box[3] > box[1] && l.box[1] < box[3]).map(([eid]) => eid);
  const key = near.join();
  useEffect(() => {
    let on = true;
    for (const eid of key ? key.split(",") : []) if (!loaded(eid)) loadLots(eid).then(() => on && arrived((t) => t + 1), () => {});
    return () => { on = false; };
  }, [key]);
  const layers = near.flatMap((eid) => {
    const file = loaded(eid);
    if (!file) return [];
    if (!made.current.has(eid)) made.current.set(eid, unpackLots(file, rows, GROUP_OF_CLASS));
    return [{ eid, d: made.current.get(eid)! }];
  });
  return (
    <>
      <defs><pattern id="cmpHatch" width={6} height={6} patternUnits="userSpaceOnUse" patternTransform={`rotate(45) scale(${mpp})`}><rect width={6} height={6} fill="#fff" /><rect width={1.3} height={6} fill="#8a9099" /></pattern></defs>
      <path className="cmpShape" d={view.map.solid} />
      {layers.map(({ eid, d }) => <g key={eid}><path className="cmpGrey" d={d.paths.cell} /><path className="cmpGuess" d={d.paths.doubt} fill="url(#cmpHatch)" /><path className="cmpLot" d={d.lines} /></g>)}
      {mpp < 0.9 && layers.flatMap(({ eid, d }) => [...d.lots.map((l) => ({ ...l, no: l.row.jibun })), ...d.doubts.map((l) => ({ ...l, no: `${l.row.jibun}?` }))].filter((l) => l.r / mpp > 9 && l.cx > box[0] && l.cx < box[2] && l.cy > box[1] && l.cy < box[3])
        .map((l) => <text key={`${eid} ${l.row.id}`} x={l.cx} y={l.cy} dy="0.36em" fontSize={10.5 * mpp} className="cmpNo">{l.no}</text>))}
    </>
  );
}

/** 1907 · 1912 · 1936 · today, the same ground at the same size; moving one moves all. */
export default function Compare({ view, rows, eid, lot, onClose }: { view: View; rows: Parcel[] | null; eid: string; lot: string | null; onClose: () => void }) {
  const L = useLang(), { t, T, dong, book, code } = L;
  const ref = useRef<HTMLDialogElement>(null), grid = useRef<HTMLDivElement>(null);
  const d = view.dongs.find((x) => x.eid === eid)!, shape = view.map.shapes.find((s) => s.eid === eid)!;
  const file = useLots(view.lots[eid] ? eid : null);
  // what is held up on all four: the outline of the picked lot, else of the dong
  const rings = useMemo(() => {
    if (!lot || lot[0] === "?" || !file || !rows) return null;
    const row = rows.find((r) => view.dongs[r.dongAt].eid === eid && r.jibun === lot);
    if (!row) return null;
    const p = pickRow(unpackLots(file, rows, GROUP_OF_CLASS), row);
    if (!p || "blank" in p) return null;
    const all = "lot" in p ? p.lot.rings : "doubt" in p ? p.doubt.rings : p.lost.places.flatMap((x) => x.rings);
    return all.length ? all : null;
  }, [lot, file, rows, view, eid]);
  const waiting = Boolean(lot && lot[0] !== "?" && view.lots[eid] && (!file || !rows));
  const [size, setSize] = useState({ w: 700, h: 380 });
  const [at, setAt] = useState<At | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    const el = grid.current?.querySelector("svg");
    if (!el) return;
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); if (r.width) setSize({ w: r.width, h: r.height }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // start on the lot with some ground around it, else on the whole dong
  const start = useMemo<At>(() => {
    const [x0, y0, x1, y1] = rings ? rings.reduce((b, r) => { for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } return b; }, [Infinity, Infinity, -Infinity, -Infinity]) : shape.box;
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, mpp: rings ? Math.max(0.45, (x1 - x0) / (size.w * 0.3), (y1 - y0) / (size.h * 0.3)) : Math.max((x1 - x0) / (size.w * 0.9), (y1 - y0) / (size.h * 0.9)) };
  }, [rings, shape, size]);
  const now = at ?? start;
  const box = [now.cx - (size.w * now.mpp) / 2, now.cy - (size.h * now.mpp) / 2, now.cx + (size.w * now.mpp) / 2, now.cy + (size.h * now.mpp) / 2];
  const zoom = (f: number, px?: number, py?: number) => setAt((o) => {
    const v = o ?? start, mpp = Math.max(0.2, Math.min(8, v.mpp * f)), k = mpp / v.mpp, x = px ?? v.cx, y = py ?? v.cy;
    return { cx: x - (x - v.cx) * k, cy: y - (y - v.cy) * k, mpp };
  });
  // the wheel must be non-passive to keep the page still
  const wheel = useRef<(e: WheelEvent) => void>(null);
  useEffect(() => {
    wheel.current = (e) => {
      const svg = (e.target as Element).closest("svg");
      if (!svg) return;
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoom(Math.exp(e.deltaY * 0.0015), box[0] + (e.clientX - r.left) * now.mpp, box[1] + (e.clientY - r.top) * now.mpp);
    };
  });
  useEffect(() => {
    const el = grid.current!, on = (e: WheelEvent) => wheel.current!(e);
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, []);
  const outline = rings ? pathOf(rings) : shape.path;
  const row = lot && rows ? rows.find((r) => view.dongs[r.dongAt].eid === eid && r.jibun === lot) : null;
  const e = meta.err;
  return (
    <dialog ref={ref} className="compare" aria-labelledby="cmp-title" onClose={onClose}>
      <header>
        <h2 id="cmp-title">{t("cmp.title")} · {dong(d.dong)}{row ? ` ${t("n.no", { no: book(row.jibun), n: book(row.jibun) })}` : ""} <small>{code("bu", d.bu)}</small></h2>
        <p>{T(rings ? "cmp.lot" : lot && !waiting ? "cmp.lost" : "cmp.dong")}</p>
        <div className="cmpTools" role="group" aria-label={t("map.size")}>
          <button onClick={() => zoom(0.65)} aria-label={t("map.in")}>＋</button>
          <button onClick={() => zoom(1.5)} aria-label={t("map.outward")}>－</button>
          <button onClick={() => setAt(null)}>{t("cmp.back")}</button>
          <button className="shut" onClick={() => ref.current?.close()} aria-label={t("cmp.close")}>✕</button>
        </div>
      </header>
      <div className="cmpGrid" ref={grid}
        onPointerDown={(ev) => { drag.current = { x: ev.clientX, y: ev.clientY }; (ev.target as Element).setPointerCapture?.(ev.pointerId); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerMove={(ev) => {
          const g = drag.current;
          if (!g || !ev.buttons) return;
          setAt((o) => { const v = o ?? start; return { ...v, cx: v.cx - (ev.clientX - g.x) * v.mpp, cy: v.cy - (ev.clientY - g.y) * v.mpp }; });
          drag.current = { x: ev.clientX, y: ev.clientY };
        }}>
        {KEYS.map((k) => {
          const at = standing(k, now.cx, now.cy);
          return (
            <figure key={k} data-era={k}>
              <div className="cmpMap">
                <svg viewBox={`${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}`} aria-label={t(`cmp.name.${k}`)}>
                  {k === "y12" ? rows && <Cadastre view={view} rows={rows} box={box} mpp={now.mpp} /> : <Tiles era={k} box={box} />}
                  <path d={outline} className="cmpHalo" /><path d={outline} className={rings ? "cmpPick" : "cmpPick dongLine"} />
                </svg>
                {at.none && <p className="cmpNone">{t("cmp.none")}</p>}
              </div>
              <figcaption>
                <p><b>{t(`cmp.year.${k}`)}</b> {t(`cmp.name.${k}`)} · {t(`cmp.maker.${k}`)} · <a href={LINK[k]} target="_blank" rel="noreferrer">{t(`cmp.from.${k}`)}</a></p>
                {!at.none && <p className="off">{at.unchecked
                  ? <>{T(k === "y07" ? "cmp.unseen.y07" : "cmp.unseen.y36")}{at.joined && ` ${t("cmp.joined")}`}</>
                  : k === "y07" ? T("cmp.err.y07", { m: n(e.y07.check), max: n(e.y07.max), k: n(e.y07.n) }) : k === "y36" ? T("cmp.err.y36", { m: n(e.y36.check), max: n(e.y36.max), k: n(e.y36.n) }) : T(`cmp.err.${k}`)}</p>}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="cmpNote">{T("cmp.note")}</p>
    </dialog>
  );
}
