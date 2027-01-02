"use client";

import { animate } from "motion/react";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BIG, GROUPS, GROUP_OF_CLASS, inkOn, MAIN, REST_COLOR, STEPS, UNKNOWN, groupOf, lead, mapColor, stepOf, tint } from "@/lib/derive";
import type { Summary } from "@/lib/derive";
import { type Say, useLang } from "@/lib/lang";
import { CURVE, type Look, TIME, between, still } from "@/lib/motion";
import type { Dong, Shape, View } from "@/lib/types";
import { loadLots, loaded } from "@/lib/lotStore";
import { type DongLots, type Hit, MIXED, guessFill, guessStep, hitAt, lotColor, pathOf, placeName, unpackLots } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";
import { n } from "@/lib/say";
import { type PlaceFile, pointsOf, stageOf } from "@/lib/who";
import Term from "./Term";
import { GuessPatterns, guessStyle, LotFills, LotNames, LotRing } from "./LotLayer";
import Ink from "./Ink";
import { ohmAt, ohmPath, useOhm } from "@/lib/ohm";
import meta from "@/lib/ohmMeta.json";
import { OhmCard, OhmNames, OhmShapes } from "./Ohm";
import Num from "./Num";
import { useFutureHeritage, useHgis, useOverlayManifest } from "@/lib/v12";
import { HeritageCard, HeritageLayer, HgisCard, HgisLayer } from "./V12Overlays";

type Box = [number, number, number, number]; // x, y, width, height in metres
const pad = ([a, b, c, d]: number[], f: number): Box => { const m = Math.max(c - a, d - b) * f; return [a - m, b - m, c - a + 2 * m, d - b + 2 * m]; };
const union = (s: Shape[]) => s.reduce((b, x) => [Math.min(b[0], x.box[0]), Math.min(b[1], x.box[1]), Math.max(b[2], x.box[2]), Math.max(b[3], x.box[3])], [Infinity, Infinity, -Infinity, -Infinity]);

export type Tool = "polygon" | "rect" | "circle";
export type Area = { type: "polygon"; rings: number[][]; /** Set for a ready-made area: whole neighbourhoods, counted from the ledger. */ dongs?: string[] } | { type: "circle"; x: number; y: number; r: number };
/** Drawing an area on the map: while set, the map draws instead of picking. */
export type Draw = { tool: Tool; area: Area | null; /** Counts the presses of 「clear」, which also drops a half-drawn shape. */ cleared: number; /** A shape is being drawn. */ drawing: boolean; onArea: (a: Area | null) => void; onTool: (t: Tool) => void; onDrawing: (d: boolean) => void };

const GROUND = "#fafbfc";
const ASIDE = 136; // pixels on the right taken by the map buttons
const lotCount = ({ t, pct }: Say, d: Dong, v: View) => (v.lots[d.eid] ? t("tip.lots", { all: n(d.parcels), n: n(v.lots[d.eid].n), pct: pct((100 * v.lots[d.eid].n) / d.parcels) }) : t("tip.nolots"));
/** The key of what was hit, as kept in the address: a lot number, or ?n for a cell without a number. */
const keyOf = (h: Hit) => ("lot" in h ? h.lot.row.jibun : "doubt" in h ? h.doubt.row.jibun : "place" in h ? h.place.rows[0].jibun : `?${h.blank}`);
const Key = ({ kind }: { kind: string }) => <svg className="greyKey" viewBox="0 0 22 13" aria-hidden><rect x="1" y="1" width="20" height="11" className={kind} /></svg>;

export default function DongMap({ side, who, view, rows, sum, picked, lot, mode, dropBig, onPick, onLot, onMode, draw: drawArea, onDrawStart, onToursOpen }: {
  /** The lots of one name, to stand out alone. */ who: { rows: Parcel[]; places: PlaceFile } | null; side: RefObject<HTMLElement | null>; view: View; rows: Parcel[] | null; lot: string | null; onLot: (eid: string, jibun: string | null) => void; sum: Summary; picked: string | null; mode: string; dropBig: boolean; onPick: (eid: string | null) => void; onMode: (m: string) => void; draw: Draw | null; onDrawStart: () => void; onToursOpen?: () => void;
}) {
  const L = useLang(), { ko, t, T, code, book, pct, comma, dot } = L, group = (key: string) => code("group", key), name1 = (key: string) => code("mark", key), say1 = (key: string) => (key === "이왕직" ? <Term up text={t("yi.what")}>{group(key)}</Term> : group(key));
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; box: Box; moved: boolean } | null>(null);
  // on a narrow window the tools, the legend and the district buttons are folded away so the map stays clear
  const [unfolded, setUnfolded] = useState({ tools: false, legend: false, areas: false, note: false });
  const fold = (k: keyof typeof unfolded) => setUnfolded((s) => ({ ...s, [k]: !s[k] }));
  const [size, setSize] = useState({ w: 900, h: 560 });
  const home = useMemo<Box>(() => { const [x0, y0, x1, y1] = view.map.box, w = x1 - x0, h = y1 - y0; return [x0 - w * 0.02, y0 - h * 0.02, w * 1.24, h * 1.04]; }, [view]); // room on the right for the buttons
  const [box, setBox] = useState<Box>(home);
  const [hover, setHover] = useState<{ eid: string; hit?: Hit; mark?: Parcel; x: number; y: number } | null>(null);
  const [grey, setGrey] = useState(true); // lots that are not confirmed: estimated places and the grey ones
  const [old, setOld] = useState(false);
  const [fac, setFac] = useState(false);
  const [ohmOn, setOhmOn] = useState(false), [ohmId, setOhmId] = useState<string | null>(null), { items: ohm, failed: ohmFailed } = useOhm(ohmOn);
  const ohmPicked = ohmOn ? ohm?.find((i) => i.id === ohmId) ?? null : null;
  const [fhOn, setFhOn] = useState(false), [fhId, setFhId] = useState<string | null>(null), { data: fhData, error: fhFailed } = useFutureHeritage(fhOn);
  const fhPicked = fhOn ? fhData?.items.find((i) => i[0] === fhId) ?? null : null;
  const [hgOn, setHgOn] = useState(false), [hgId, setHgId] = useState<string | null>(null), { data: hgData, error: hgFailed } = useHgis(hgOn);
  const hgPicked = hgOn ? hgData?.symbols.find((i) => i[0] === hgId) ?? null : null;
  const [ovId, setOvId] = useState<string>(""), [ovOpacity, setOvOpacity] = useState<number>(65);
  const { data: ovData, error: ovFailed } = useOverlayManifest(ovId !== "");
  const ovPicked = ovId ? ovData?.overlays.find((o) => o.id === ovId) ?? null : null;
  const [focus, setFocus] = useState<string | null>(null);
  const byId = useMemo(() => Object.fromEntries(view.dongs.map((d) => [d.eid, d])), [view]);
  const info = useMemo(() => Object.fromEntries(view.dongs.map((d) => [d.eid, lead(d)])), [view]);
  const shapes = view.map.shapes;
  const districts = useMemo(() => [...new Set(view.dongs.map((d) => d.bu))], [view]);

  const k = Math.min(size.w / box[2], size.h / box[3]); // screen pixels per metre

  // What is on screen may lag behind `box`, the goal. `shown` is the picture now; one clock moves the
  // view, the map frame and the side panel, writing straight to the page so React does not render per frame.
  const shown = useRef<Look | null>(null);
  const clock = useRef<{ stop: () => void } | null>(null);
  const smooth = useRef(false); // should the next change of goal travel, or be there at once?
  const [travel, setTravel] = useState<number | null>(null); // smaller scale of the two ends while travelling
  const lk = travel ?? k; // names are chosen for this scale, so none crowd or flicker on the way

  const draw = (v: Look, at: DOMRect, dx = 0) => {
    const el = svg.current, fr = frame.current;
    if (!el || !fr) { clock.current?.stop(); return; }
    const w = v.right - at.left - 2, h = v.bottom - v.top - 2; // 2: the frame's border
    shown.current = v;
    fr.style.inset = `${v.top - at.top}px ${at.right - v.right}px ${at.bottom - v.bottom}px 0`;
    el.setAttribute("viewBox", `${v.cx - w / 2 / v.k} ${v.cy - h / 2 / v.k} ${w / v.k} ${h / v.k}`);
    el.querySelector("#px")?.setAttribute("font-size", String(1 / v.k));
    el.querySelector("#hatch")?.setAttribute("patternTransform", `scale(${1 / v.k})`);
    for (const p of el.querySelectorAll(".guessTile")) p.setAttribute("patternTransform", `rotate(45) scale(${guessStep(v.k) / 10 / v.k})`);
    el.querySelector("#ohmHatch")?.setAttribute("patternTransform", `rotate(-45) scale(${1 / v.k})`);
    el.querySelector("#dotted")?.setAttribute("patternTransform", `scale(${1 / v.k})`);
    el.querySelector("#sureText")?.setAttribute("x", String(v.cx - w / 2 / v.k + 10 / v.k));
    if (side.current) side.current.style.transform = dx ? `translateX(${dx}px)` : "";
  };
  const measure = () => { const r = wrap.current!.getBoundingClientRect(); return { w: Math.max(1, r.width - 2), h: Math.max(1, r.height - 2) }; }; // never negative in a very small window
  /** The view on screen in the terms of `box`; differs from it only while travelling. */
  const seen = (b: Box): Box => {
    const v = shown.current;
    if (!v || !clock.current) return b;
    const f = Math.min(size.w / b[2], size.h / b[3]) / v.k;
    return [v.cx - (b[2] * f) / 2, v.cy - (b[3] * f) / 2, b[2] * f, b[3] * f];
  };
  const travelTo = (next: Box | ((b: Box) => Box)) => { smooth.current = true; setHover(null); setBox(next); };

  useEffect(() => {
    const ro = new ResizeObserver(() => { const m = measure(); setSize((s) => { if (s.w === m.w && s.h === m.h) return s; smooth.current = false; return m; }); });
    ro.observe(wrap.current!);
    return () => { ro.disconnect(); clock.current?.stop(); };
  }, []);

  const zoomed = useCallback((b: Box, f: number, cx?: number, cy?: number): Box => {
    const w = Math.max(home[2] / 40, Math.min(home[2] * 1.2, b[2] * f)), r = w / b[2];
    const x = cx ?? b[0] + b[2] / 2, y = cy ?? b[1] + b[3] / 2;
    return [x - (x - b[0]) * r, y - (y - b[1]) * r, w, b[3] * r];
  }, [home]);
  const zoomBy = (f: number, cx?: number, cy?: number) => travelTo((b) => zoomed(b, f, cx, cy));

  const toMap = (e: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [p.x, p.y] as const;
  };
  const onWheel = useRef<(e: WheelEvent) => void>(null);
  useEffect(() => { // the hand sets the pace here, so the wheel is followed at once
    onWheel.current = (e) => { e.preventDefault(); const [x, y] = toMap(e), from = seen(box), f = Math.exp(e.deltaY * 0.0015); smooth.current = false; setBox(clock.current ? zoomed(from, f, x, y) : (b) => zoomed(b, f, x, y)); };
  });
  useEffect(() => { // wheel must be non-passive to stop page scroll
    const el = svg.current!, wheel = (e: WheelEvent) => onWheel.current!(e);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  // opening or closing a dong changes the room for the map. A dong with lots is brought close enough to
  // read them; one without is moved only when it is too small or off screen. Closing goes back.
  const trip = useRef<{ home: Box; to: Box } | null>(null);
  const near = useRef(false); // picked by its lot, so the view is already there
  useLayoutEffect(() => {
    const m = measure(), s = shapes.find((x) => x.eid === picked), drawn = picked ? view.lots[picked] : undefined;
    smooth.current = shown.current !== null; // the first picture of the page does not travel
    setSize((o) => (o.w === m.w && o.h === m.h ? o : m));
    const stay = near.current; near.current = false;
    if (!picked) { const t = trip.current; trip.current = null; if (t && t.to === box) setBox(t.home); return; }
    let to = box;
    if (drawn) {
      if (!stay) {
        // the whole dong and its lots, in the part of the map that the buttons leave free
        const [x0, y0, x1, y1] = s ? union([s, { box: drawn.box } as Shape]) : drawn.box, free = m.w - ASIDE, z = 0.95 * Math.min(free / (x1 - x0), m.h / (y1 - y0));
        to = [(x0 + x1) / 2 - free / 2 / z, (y0 + y1) / 2 - m.h / 2 / z, m.w / z, m.h / z];
      }
    } else if (s) {
      const scale = Math.min(size.w / box[2], size.h / box[3]); // judged by the map as it was when picked
      const inside = s.box[0] >= box[0] && s.box[1] >= box[1] && s.box[2] <= box[0] + box[2] && s.box[3] <= box[1] + box[3];
      const span = Math.max(s.box[2] - s.box[0], s.box[3] - s.box[1]) * 5;
      if (!inside || s.r * scale < 7) to = [s.cx - span / 2, s.cy - span / 2, span, span];
    }
    if (to !== box) { trip.current = { home: trip.current && trip.current.to === box ? trip.current.home : box, to }; setBox(to); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, shapes, Boolean(who)]);

  useLayoutEffect(() => {
    const at = wrap.current!.getBoundingClientRect(), from = shown.current;
    const to: Look = { cx: box[0] + box[2] / 2, cy: box[1] + box[3] / 2, k, top: at.top, right: at.right, bottom: at.bottom };
    clock.current?.stop(); clock.current = null; frame.current!.toggleAttribute("data-moving", false);
    if (!from || !smooth.current || still()) { draw(to, at); setTravel(null); return; }
    smooth.current = false;
    const dx = Math.max(0, from.right - to.right); // the panel enters from where the map used to end
    draw(from, at, dx); setTravel(Math.min(from.k, k)); svg.current!.classList.add("travelled"); frame.current!.toggleAttribute("data-moving", true);
    clock.current = animate(0, 1, {
      duration: TIME.move, ease: CURVE.move,
      onUpdate: (p) => draw(between(from, to, p), at, dx * (1 - p)),
      // measured again at the end: a line above the map may have wrapped and unwrapped while travelling, which the observer never sees
      onComplete: () => { clock.current = null; const now = wrap.current!.getBoundingClientRect(); draw({ ...to, top: now.top, right: now.right, bottom: now.bottom }, now); setTravel(null); frame.current!.toggleAttribute("data-moving", false); },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, size]);

  const move = (e: React.KeyboardEvent, from: Shape) => {
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(from.eid); return; }
    if (e.key === "+" || e.key === "=") { zoomBy(0.7, from.cx, from.cy); return; }
    if (e.key === "-") { zoomBy(1.4, from.cx, from.cy); return; }
    if (!dir) return;
    e.preventDefault();
    let best: Shape | null = null, cost = Infinity;
    for (const s of shapes) {
      const dx = s.cx - from.cx, dy = s.cy - from.cy, along = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (s.eid !== from.eid && along > 0 && along + 2 * off < cost) { best = s; cost = along + 2 * off; }
    }
    if (best) (svg.current!.querySelector(`[data-eid="${best.eid}"]`) as SVGElement).focus({ preventScroll: true });
  };

  const color = (eid: string, plain = false) => {
    const d = byId[eid];
    if (dropBig && d.dong === BIG) return "#ffffff";
    if (open.has(eid) && !plain) return GROUND; // the ground on which the lots lie
    if (mode === "lead") return mapColor(info[eid].first.key);
    return tint(groupOf(mode).color, stepOf(d.groups[mode].area_pct ?? 0).mix);
  };
  // lots are shown for the picked dong, and for any dong in view once its lots are large enough to read
  const [, arrived] = useState(0), unpacked = useRef(new Map<string, DongLots>());
  const [failed, setFailed] = useState(false);
  const inView = useMemo(() => {
    const w = size.w / k / 2, h = size.h / k / 2, cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
    return Object.entries(view.lots).filter(([eid, { n: count, box: b }]) => eid === picked
      || (b[2] > cx - w && b[0] < cx + w && b[3] > cy - h && b[1] < cy + h && Math.sqrt(((b[2] - b[0]) * (b[3] - b[1])) / count) * lk > 15)).map(([eid]) => eid);
  }, [view, box, size, k, lk, picked]);
  useEffect(() => {
    let on = true;
    for (const eid of inView) if (!loaded(eid)) loadLots(eid).then(() => on && arrived((t) => t + 1), () => on && setFailed(true));
    return () => { on = false; };
  }, [inView]);
  const layers = inView.flatMap((eid) => {
    const file = loaded(eid);
    if (!rows || !file || (dropBig && byId[eid].dong === BIG)) return [];
    if (!unpacked.current.has(eid)) unpacked.current.set(eid, unpackLots(file, rows, GROUP_OF_CLASS));
    return [{ eid, d: unpacked.current.get(eid)! }];
  });
  const open = new Set(layers.map((l) => l.eid));
  const find = (e: { clientX: number; clientY: number }) => {
    if (!layers.length) return null;
    const [x, y] = toMap(e);
    for (const l of [...layers].sort((a, b) => Number(b.eid === picked) - Number(a.eid === picked))) { const hit = hitAt(l.d, x, y, grey, 4 / k); if (hit) return { eid: l.eid, hit }; }
    return null;
  };
  const pickedLayer = layers.find((l) => l.eid === picked), pickedD = pickedLayer?.d;
  // the outlines and spots to ring: one lot, every candidate place, or, when nothing is known, all cells without a number
  const pickedLot = useMemo(() => {
    if (!lot || !pickedD) return null;
    if (lot[0] === "?") { const b = pickedD.blanks[Number(lot.slice(1))]; return b && grey ? { at: b, areas: [b], spots: [], all: false } : null; }
    const one = pickedD.lots.find((l) => l.row.jibun === lot) ?? (grey ? pickedD.doubts.find((l) => l.row.jibun === lot) : undefined);
    if (one) return { at: one, areas: [one], spots: [], all: false };
    const id = rows?.find((r) => r.jibun === lot && view.dongs[r.dongAt].eid === picked)?.id, lost = id === undefined || !grey ? undefined : pickedD.lost.get(id);
    if (!lost) return null;
    return lost.places.length ? { at: lost.places[0], areas: lost.places.filter((p) => p.rings.length), spots: lost.places.filter((p) => !p.rings.length), all: false } : { at: null, areas: [], spots: [], all: true };
  }, [lot, picked, pickedD, grey, rows, view]);
  // the chosen lot must not lie outside the view, under the card or under the buttons
  useLayoutEffect(() => {
    const at = pickedLot?.at;
    if (!at) return;
    const x = (at.cx - box[0] - box[2] / 2) * k + size.w / 2, y = (at.cy - box[1] - box[3] / 2) * k + size.h / 2;
    const pad = Math.min(at.r * k + 40, 70), dx = x - Math.max(pad, Math.min(size.w - ASIDE - pad, x)), dy = y - Math.max(pad, Math.min(size.h - pad, y));
    if (dx || dy) travelTo((b) => [b[0] + dx / k, b[1] + dy / k, b[2], b[3]]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickedLot]);
  // name the large lots without any cell when they leave much of the dong blank
  const gaps = useMemo(() => {
    const file = picked ? loaded(picked) : undefined;
    if (!picked || !pickedLayer || !rows || !file) return [];
    const have = new Set([...file.lots, ...file.doubt, ...file.lost.filter((l) => l[2].length)].map((l) => l[0])), at = view.dongs.findIndex((d) => d.eid === picked), whole = view.dongs[at].area_pyeong;
    const none = rows.filter((r) => r.dongAt === at && !have.has(r.id) && r.area !== null).sort((a, b) => b.area! - a.area!);
    return none.reduce((a, r) => a + r.area!, 0) >= whole / 2 ? none.filter((r) => r.area! >= whole / 10).slice(0, 3) : [];
  }, [view, rows, picked, pickedLayer?.d]); // eslint-disable-line react-hooks/exhaustive-deps
  // the lots of the name: outlines where they are drawn large enough, else a mark of fixed size at every place they may be
  const marks = useMemo(() => who?.rows.flatMap((row) => (stageOf(who.places, row.id) === "list" ? [] : pointsOf(who.places, row.id).map(([x, y]) => ({ row, x, y, sure: stageOf(who.places, row.id) === "sure" })))).filter((m) => grey || m.sure) ?? [], [who, grey]);
  const ids = useMemo(() => new Set(who?.rows.map((r) => r.id)), [who]);
  const drawnOf = who ? layers.flatMap(({ d }) => [...d.lots.filter((l) => ids.has(l.row.id)).map((a) => ({ a, fill: lotColor(a.group) as string | null })), ...(grey ? d.doubts : []).filter((l) => ids.has(l.row.id)).map((a) => ({ a, fill: guessFill(a.group) })), ...(grey ? d.places : []).filter((p) => p.rings.length && p.rows.some((r) => ids.has(r.id))).map((a) => ({ a, fill: null }))].filter(({ a }) => a.r * lk > 9)) : [];
  const large = new Set(drawnOf.map(({ a }) => `${Math.round(a.cx * 10)} ${Math.round(a.cy * 10)}`)), dots = marks.filter((m) => !large.has(`${Math.round(m.x * 10)} ${Math.round(m.y * 10)}`));
  const dotPath = (sure: boolean) => dots.filter((m) => m.sure === sure).map((m) => `M${m.x} ${m.y}h0`).join("");
  const markAt = (e: { clientX: number; clientY: number }) => {
    if (!marks.length) return null;
    const [x, y] = toMap(e); let best: Parcel | null = null, near = 9 / k;
    for (const m of dots) { const d = Math.hypot(m.x - x, m.y - y); if (d < near) { near = d; best = m.row; } }
    return best;
  };
  const point = (e: React.PointerEvent, eid: string | null) => {
    if (drag.current?.moved && e.buttons) return;
    const mark = markAt(e), hit = mark ? null : find(e), r = wrap.current!.getBoundingClientRect();
    if (mark) { setHover({ eid: view.dongs[mark.dongAt].eid, mark, x: e.clientX - r.left, y: e.clientY - r.top }); return; }
    setHover(hit || eid ? { eid: hit?.eid ?? eid!, hit: hit?.hit, x: e.clientX - r.left, y: e.clientY - r.top } : null);
  };
  // the shape being drawn: corners of a polygon, or the two ends of a drag
  const [draft, setDraft] = useState<number[][]>([]);
  const tool = drawArea?.tool;
  // a ready-made area is whole neighbourhoods: bring them up close
  const readyDongs = drawArea?.area?.type === "polygon" ? drawArea.area.dongs : undefined;
  useEffect(() => { if (readyDongs) travelTo(pad(union(shapes.filter((s) => readyDongs.includes(s.eid))), 0.08)); }, [readyDongs]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setDraft([]); setLoose(null); }, [tool, drawArea?.area, drawArea?.cleared, Boolean(drawArea)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { drawArea?.onDrawing(draft.length > 0); }, [draft.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const closePolygon = (corners: number[][]) => { if (corners.length >= 3) { drawArea!.onArea({ type: "polygon", rings: [[...corners, corners[0]].flat()] }); setDraft([]); } };
  const dragged = (a: number[], b: number[]): Area => (tool === "circle" ? { type: "circle", x: a[0], y: a[1], r: Math.hypot(b[0] - a[0], b[1] - a[1]) } : { type: "polygon", rings: [[a[0], a[1], b[0], a[1], b[0], b[1], a[0], b[1], a[0], a[1]]] });
  // where the pointer is, for the line from the last corner of a polygon
  const [loose, setLoose] = useState<number[] | null>(null);
  const tip = hover ? byId[hover.eid] : focus ? byId[focus] : null;
  const tipShape = tip && shapes.find((s) => s.eid === tip.eid)!;
  const tipAt = hover ?? (tipShape && { x: (tipShape.cx - box[0] - box[2] / 2) * k + size.w / 2, y: (tipShape.cy - box[1] - box[3] / 2) * k + size.h / 2 });
  const pickedShape = shapes.find((s) => s.eid === picked);
  const tabStop = focus ?? picked ?? shapes[0].eid;
  // facility names in reading order; a name that would cover another is left out until zoomed in
  const taken: number[][] = (view.old_map?.facilities ?? []).map(({ at: [x, y] }) => [(x - box[0]) * lk - 5, (y - box[1]) * lk - 5, (x - box[0]) * lk + 5, (y - box[1]) * lk + 5]);
  const places = (view.old_map?.facilities ?? []).map((f) => {
    const text = code("place", f.name_ja), [x, y] = f.at, sx = (x - box[0]) * lk, sy = (y - box[1]) * lk, r = [sx + 6, sy - 8, sx + 10 + text.length * 12.5, sy + 8];
    const label = !taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]);
    if (label) taken.push(r);
    return { f, text, x, y, label };
  });
  // what the names of the layer must not cover: lot numbers, and the dong and facility names already there
  const ohmTaken = (): number[][] => [
    ...layers.flatMap((l) => l.d.lots.filter((a) => a.r * lk >= 6.5).map((a) => [a.cx * lk - 12, a.cy * lk - 9, a.cx * lk + 12, a.cy * lk + 11])),
    ...shapes.filter((s) => open.has(s.eid) && s.eid === picked).map((s) => [s.cx * lk - 36, s.cy * lk - 14, s.cx * lk + 36, s.cy * lk + 16]),
    ...(fac ? places.filter((p) => p.label).map((p) => [p.x * lk - 5, p.y * lk - 8, p.x * lk + 10 + p.text.length * 12.5, p.y * lk + 8]) : []),
  ];
  const count = (k: "n" | "doubt" | "placed" | "list" | "blank") => Object.values(view.lots).reduce((a, l) => a + l[k], 0);
  const mine = picked ? view.lots[picked] : undefined, hover1 = hover?.hit, onPicked = Boolean(hover1 && hover?.eid === picked && lot === keyOf(hover1));
  // what the line above the map counts: the picked dong, the lots of a name, the lots in view once every dong there shows them, or the whole city
  const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, inside = shapes.filter(({ box: b }) => b[2] > cx - size.w / k / 2 && b[0] < cx + size.w / k / 2 && b[3] > cy - size.h / k / 2 && b[1] < cy + size.h / k / 2);
  const allDrawn = layers.length > 0 && inside.every((s) => open.has(s.eid) || (dropBig && byId[s.eid].dong === BIG));
  const here = (() => {
    if (mine) return { at: L.dong(byId[picked!].dong), sure: mine.n, guess: mine.doubt };
    if (who) { const of = (s: string) => who.rows.filter((r) => who.places[r.id] && stageOf(who.places, r.id) === s).length; return { at: t("guess.name"), sure: of("sure"), guess: of("doubt") }; }
    if (allDrawn) {
      const seenAt = (a: { cx: number; cy: number }) => Math.abs(a.cx - cx) < size.w / k / 2 && Math.abs(a.cy - cy) < size.h / k / 2;
      return { at: t("guess.view"), sure: layers.reduce((a, l) => a + l.d.lots.filter(seenAt).length, 0), guess: layers.reduce((a, l) => a + l.d.doubts.filter(seenAt).length, 0) };
    }
    const big = dropBig ? view.lots[view.dongs.find((d) => d.dong === BIG)?.eid ?? ""] : undefined;
    return { at: big ? t("guess.city.without", { big: L.dong(BIG) }) : t("guess.city"), sure: count("n") - (big?.n ?? 0), guess: count("doubt") - (big?.doubt ?? 0) };
  })();
  const sample = pickedLayer?.d.fills[0]?.key ?? GROUPS[0].key;
  const pair = <>
    <span><i className="pairKey" style={{ "--line": lotColor(sample) } as React.CSSProperties} />{T("legend.sure")}</span>
    {grey && <span><i className="pairKey guess" style={guessStyle(sample)} />{T("legend.doubt")}</span>}
  </>;
  const rest = GROUPS.filter((g) => !MAIN.includes(g.key) && sum.leads[g.key] > 0);

  return (
    <section className="mapArea" aria-label={t("map.label")}>
      <div className="foldBar narrowOnly">
        <button aria-expanded={unfolded.tools} onClick={() => fold("tools")}>{t("map.tools")}</button>
        <button aria-expanded={unfolded.legend} onClick={() => fold("legend")}>{t("map.legend")}</button>
      </div>
      <div className={unfolded.tools ? "mapTools" : "mapTools shut"}>
        {!picked && !who && <div className="modes" role="group" aria-label={t("map.modes")}>
          <button aria-pressed={mode === "lead"} onClick={() => onMode("lead")}><Ink group="mode" on={mode === "lead"} />{t("map.lead")}</button>
          <span>{t("map.one")}</span>
          {GROUPS.filter((g) => g.key !== UNKNOWN).map((g) => <button key={g.key} aria-pressed={mode === g.key} onClick={() => onMode(g.key)}><Ink group="mode" on={mode === g.key} />{group(g.key)}</button>)}
        </div>}
        {view.old_map && (
          <div className="layers">
            <label><input type="checkbox" checked={old} onChange={(e) => setOld(e.target.checked)} /> {t("map.old", { year: view.old_map.year })}</label>
            {view.old_map.facilities.length > 0 && <label><input type="checkbox" checked={fac} onChange={(e) => setFac(e.target.checked)} /> {t("map.fac", { year: view.old_map.year })}</label>}
            {(old || fac) && <span>{t("map.oldfit", { year: view.old_map.year, m: view.old_map.fit_m })}</span>}
            <label><input type="checkbox" checked={ohmOn} onChange={(e) => { setOhmOn(e.target.checked); setOhmId(null); }} /> {t("ohm.toggle")}</label>
            <label><input type="checkbox" checked={fhOn} onChange={(e) => { setFhOn(e.target.checked); setFhId(null); if (e.target.checked) setHgId(null); }} /> {t("fh.toggle")}</label>
            <label><input type="checkbox" checked={hgOn} onChange={(e) => { setHgOn(e.target.checked); setHgId(null); if (e.target.checked) setFhId(null); }} /> {t("hg.toggle")}</label>
            <span className="ovCtrl">
              <label htmlFor="archive-ov-select">{t("ov.label")}</label>
              <select id="archive-ov-select" className="ovSelect" value={ovId} onChange={(e) => setOvId(e.target.value)} aria-label={t("ov.label")}>
                <option value="">{t("ov.off")}</option>
                <option value="seoul-archive-1936">{t("ov.1936")}</option>
                <option value="seoul-archive-1940">{t("ov.1940")}</option>
                <option value="seoul-archive-1946">{t("ov.1946")}</option>
              </select>
              {ovId && (
                <label className="ovRangeWrap">
                  <span>{t("ov.opacity")}</span>
                  <input type="range" className="ovRange" min={0} max={100} value={ovOpacity} onChange={(e) => setOvOpacity(Number(e.target.value))} aria-label={t("ov.opacity")} />
                  <span className="ovPct">{ovOpacity}%</span>
                </label>
              )}
            </span>
          </div>
        )}
        <div className="guessBar">
          <span className="seg" role="group" aria-label={t("guess.show")}>
            <button aria-pressed={!grey} onClick={() => setGrey(false)}><Ink group="guess" on={!grey} />{t("guess.sure")}</button>
            <button aria-pressed={grey} onClick={() => setGrey(true)}><Ink group="guess" on={grey} />{t("guess.both")}</button>
          </span>
          <span>{T(grey ? "guess.count" : "guess.hidden", { at: here.at, n: n(here.sure), g: n(here.guess) })}</span>
          <button className="areaOn" aria-pressed={Boolean(drawArea)} onClick={onDrawStart}>{t("area.button")}</button>
          {onToursOpen && <button type="button" className="areaOn toursOn" onClick={onToursOpen}>{t("tours.open")}</button>}
          {!picked && !allDrawn && !who && !drawArea && <span className="muted">{t("guess.hint")}</span>}
        </div>
      </div>
      <div className="mapBox" ref={wrap}><div className={old ? "mapFrame faded" : "mapFrame"} ref={frame}>
        <svg ref={svg} className={drawArea ? "drawing" : who ? "who" : undefined} aria-label={t("map.aria")}
          onPointerDown={(e) => {
            if (drawArea && tool !== "polygon") { const p = [...toMap(e)]; svg.current!.setPointerCapture(e.pointerId); setDraft([p, p]); drag.current = null; return; }
            drag.current = { x: e.clientX, y: e.clientY, box: seen(box), moved: false };
          }}
          onPointerUp={(e) => {
            if (!drawArea || tool === "polygon" || draft.length !== 2) return;
            const end = [...toMap(e)];
            if (Math.hypot(end[0] - draft[0][0], end[1] - draft[0][1]) * k >= 8) drawArea.onArea(dragged(draft[0], end));
            setDraft([]);
          }}
          onDoubleClick={() => { if (drawArea && tool === "polygon") closePolygon(draft); }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (drawArea && tool !== "polygon") { if (draft.length === 2 && e.buttons) setDraft([draft[0], [...toMap(e)]]); return; }
            if (drawArea && draft.length && !e.buttons) setLoose([...toMap(e)]);
            if (!g || !e.buttons) { if (!drawArea) point(e, (e.target as Element).getAttribute("data-eid")); return; }
            if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
            if (!g.moved) { g.moved = true; svg.current!.setPointerCapture(e.pointerId); setHover(null); }
            smooth.current = false;
            setBox([g.box[0] - (e.clientX - g.x) / k, g.box[1] - (e.clientY - g.y) / k, g.box[2], g.box[3]]);
          }}
          onClick={(e) => {
            if (drag.current?.moved) return;
            if (drawArea) {
              if (tool !== "polygon") return;
              const p = [...toMap(e)], near = (a: number[]) => Math.hypot(a[0] - p[0], a[1] - p[1]) * k;
              if (draft.length >= 3 && near(draft[0]) < 10) closePolygon(draft);
              else if (!draft.length || near(draft[draft.length - 1]) > 4) setDraft([...draft, p]); // an earlier area stays until the new one is closed
              return;
            }
            // buildings answer only close up, where they can be told apart
            const found = ohm && k > 1 && !markAt(e) ? ohmAt(ohm, ...toMap(e), 4 / k) : null;
            setOhmId(found?.id ?? null);
            if (found) return;
            const mark = markAt(e);
            if (mark) { onLot(view.dongs[mark.dongAt].eid, mark.jibun); return; }
            const hit = find(e), eid = (e.target as Element).getAttribute("data-eid");
            if (hit) { near.current = hit.eid !== picked; onLot(hit.eid, keyOf(hit.hit)); }
            else if (eid && eid !== picked) { near.current = open.has(eid); onPick(eid); }
            else if (lot && picked) onLot(picked, null);
          }}
          onPointerLeave={() => setHover(null)}>
          <defs>
            {/* level bands for "no group has half", so they are never taken for the slanted lines of an estimated place */}
            <pattern id="hatch" width={8} height={8} patternUnits="userSpaceOnUse">
              <rect width={8} height={2.6} fill="#fff" fillOpacity={0.85} />
            </pattern>
            <GuessPatterns />
            <pattern id="ohmHatch" width={5} height={5} patternUnits="userSpaceOnUse"><rect width={1} height={5} fill="#6d1457" fillOpacity={0.3} /></pattern>
            <pattern id="dotted" width={4} height={4} patternUnits="userSpaceOnUse"><rect width={4} height={4} fill="#fff" /><circle cx={2} cy={2} r={0.9} fill="#444" /></pattern>
          </defs>
          <g>
            {shapes.map((s) => {
              const d = byId[s.eid], l = info[s.eid];
              return (
                <path key={s.eid} data-eid={s.eid} d={s.path} fill={color(s.eid)} fillRule="evenodd" className={d.dong === BIG ? "dong big" : "dong"} role="button" tabIndex={s.eid === tabStop ? 0 : -1}
                  aria-pressed={s.eid === picked} aria-label={t("map.dong.aria", { dong: L.dong(d.dong), bu: code("bu", d.bu), name: group(l.first.key), pct: pct(l.first.area_pct) })}
                  onKeyDown={(e) => move(e, s)} onFocus={(e) => { if (e.target.matches(":focus-visible")) setFocus(s.eid); }} onBlur={() => setFocus(null)}
                  />
              );
            })}
          </g>
          {old && view.old_map && (
            <g pointerEvents="none">
              <clipPath id="sureArea"><rect x={view.old_map.box[0]} y={view.old_map.box[1]} width={view.old_map.box[2] - view.old_map.box[0]} height={view.old_map.sure_to - view.old_map.box[1]} /></clipPath>
              <clipPath id="unsureArea"><rect x={view.old_map.box[0]} y={view.old_map.sure_to} width={view.old_map.box[2] - view.old_map.box[0]} height={view.old_map.box[3] - view.old_map.sure_to} /></clipPath>
              {["sureArea", "unsureArea"].map((id) => (
                <image key={id} href={`/data/${view.old_map!.image}`} x={view.old_map!.box[0]} y={view.old_map!.box[1]} width={view.old_map!.box[2] - view.old_map!.box[0]} height={view.old_map!.box[3] - view.old_map!.box[1]}
                  preserveAspectRatio="none" clipPath={`url(#${id})`} className={id === "sureArea" ? "oldMap" : "oldMap dim"} />
              ))}
            </g>
          )}
          {(old || fac) && view.old_map && (
            <g pointerEvents="none">
              <path d={`M-1e5 ${view.old_map.sure_to}H1e5`} className="sureLine" />
            </g>
          )}
          {ovPicked && (
            <g pointerEvents="none" className="archiveOvLayer">
              <image
                href={`/data/overlays/${ovPicked.webp}`}
                x={ovPicked.box[0]}
                y={ovPicked.box[1]}
                width={ovPicked.box[2] - ovPicked.box[0]}
                height={ovPicked.box[3] - ovPicked.box[1]}
                preserveAspectRatio="none"
                opacity={ovOpacity / 100}
                className="archiveOvImg"
              />
            </g>
          )}
          <g pointerEvents="none">
            {layers.map((l) => <LotFills key={l.eid} eid={l.eid} d={l.d} grey={grey} here={l.eid === picked} small={lk < 1.6} />)}
            {mode === "lead" && <path d={shapes.filter((s) => info[s.eid].underHalf && !open.has(s.eid) && !(dropBig && byId[s.eid].dong === BIG)).map((s) => s.path).join("")} fill="url(#hatch)" fillRule="evenodd" />}
            <path d={view.map.solid} className="solid" />
            <path d={view.map.broken} className="broken" />
            {ohmOn && ohm && <OhmShapes items={ohm} />}
            {ohmPicked && <path d={ohmPath(ohmPicked)} className="ohmPick" />}
            {drawnOf.length > 0 && <g className="whoLots">{drawnOf.map(({ a, fill }, i) => <path key={i} d={pathOf(a.rings)} fill={fill ?? undefined} className={fill && fill[0] === "#" ? "whoSure" : "whoUnsure"} fillRule="evenodd" />)}</g>}
            {pickedShape && <><path d={pickedShape.path} className="pickHalo" /><path d={pickedShape.path} className="pick" /></>}
            {pickedLot?.areas.map((a) => <LotRing key={`${a.cx} ${a.cy}`} rings={a.rings} />)}
            {pickedLot?.all && <path d={pickedD!.paths.blank} className="pickBlank" />}
            {dots.length > 0 && <g className="whoDots"><path d={dotPath(true) + dotPath(false)} className="halo" /><path d={dotPath(true) + dotPath(false)} className="dot" /><path d={dotPath(false)} className="hole" /></g>}
            {focus && <path d={tipShape!.path} className="focusRing" />}
            {drawArea?.area && (() => {
              // what lies outside the area is veiled, and its edge is drawn over a white halo
              const a = drawArea.area, edge = a.type === "circle" ? `M${a.x - a.r} ${a.y}a${a.r} ${a.r} 0 1 0 ${2 * a.r} 0a${a.r} ${a.r} 0 1 0 ${-2 * a.r} 0Z` : pathOf(a.rings);
              return <><path d={`M-1e5 -1e5H1e5V1e5H-1e5Z${edge}`} className="areaDim" fillRule="evenodd" /><path d={edge} className="areaHalo" /><path d={edge} className="areaShape" fillRule="evenodd" /></>;
            })()}
            {drawArea && draft.length > 0 && (tool === "polygon"
              ? <><path d={`M${[...draft, ...(loose ? [loose] : [])].map((p) => p.join(" ")).join("L")}`} className="areaDraft" />{draft.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={(i ? 3.5 : 5.5) / k} className="areaCorner" />)}</>
              : tool === "circle" ? <circle cx={draft[0][0]} cy={draft[0][1]} r={Math.hypot(draft[1][0] - draft[0][0], draft[1][1] - draft[0][1])} className="areaShape" /> : <path d={pathOf((dragged(draft[0], draft[1]) as { rings: number[][] }).rings)} className="areaShape" />)}
            <g id="px">
            {pickedLot?.spots.map((s) => <circle key={`${s.cx} ${s.cy}`} cx={s.cx} cy={s.cy} r="9em" className="pickSpot" />)}
            {(old || fac) && view.old_map && <text id="sureText" y={view.old_map.sure_to} dy="1.33em" fontSize="12em" className="label facLabel">{t("map.sureline", { year: view.old_map.year })}</text>}
            {fac && [...places].sort((a, b) => Number(b.label) - Number(a.label)).map(({ f, text, x, y, label }) => (
              <g key={f.name_ja + f.at.join()}>
                <rect x="-4em" y="-4em" width="8em" height="8em" transform={`translate(${x} ${y})`} className={f.sure ? "facDot" : "facDot dim"} />
                {label && <text x={x} y={y} dx={`${8 / 12}em`} dy={`${4 / 12}em`} fontSize="12em" className="label facLabel">{text}</text>}
              </g>
            ))}
            {!fac && layers.filter((l) => l.eid === picked).map((l) => <LotNames key={l.eid} d={l.d} k={lk} grey={grey} />)}
            {!fac && !who && shapes.map((s) => {
              const d = byId[s.eid], r = s.r * lk, said = L.dong(d.dong), name = r * 1.75 > said.length * 6.8 && r > 15;
              if (open.has(s.eid) ? s.eid === picked || !name : r < 6.5 && s.eid !== picked) return null;
              const out = dropBig && d.dong === BIG;
              const mark = mode === "lead" ? name1(info[s.eid].first.key) : pct(d.groups[mode].area_pct);
              if (mode !== "lead" && !name) return null;
              return (
                <text key={s.eid} x={s.cx} y={s.cy} fontSize="13em" className="label">
                  {name && <tspan x={s.cx} dy={`${-3 / 13}em`}>{said}</tspan>}
                  <tspan x={s.cx} dy={`${(name ? 15 : 4.5) / 13}em`} className="mark">{out ? t("map.out") : open.has(s.eid) ? "" : mark}</tspan>
                </text>
              );
            })}
            {ohmOn && ohm && <OhmNames items={ohm} k={lk} view={[box[0] + box[2] / 2 - size.w / lk / 2, box[1] + box[3] / 2 - size.h / lk / 2, box[0] + box[2] / 2 + size.w / lk / 2, box[1] + box[3] / 2 + size.h / lk / 2]} taken={ohmTaken()} />}
            </g>
          </g>
          {hgOn && hgData && <HgisLayer data={hgData} selectedId={hgId} k={lk} onPick={(id) => { setHgId(id); setFhId(null); setOhmId(null); }} />}
          {fhOn && fhData && <HeritageLayer items={fhData.items} selectedId={fhId} k={lk} onPick={(id) => { setFhId(id); setHgId(null); setOhmId(null); }} />}
        </svg>
        {drawArea && tool === "polygon" && draft.length > 0 && (
          <div className="drawActs">
            <button onClick={() => closePolygon(draft)} disabled={draft.length < 3}>{t("area.done")}</button>
            <button onClick={() => { setDraft(draft.slice(0, -1)); setLoose(null); }}>{t("area.undo")}</button>
          </div>
        )}
        {ohmPicked && <OhmCard key={ohmPicked.id} item={ohmPicked} year={view.old_map?.year ?? null} onClose={() => setOhmId(null)} />}
        {fhPicked && <HeritageCard key={fhPicked[0]} item={fhPicked} onClose={() => setFhId(null)} onOpenDong={(eid, jibun) => { setFhId(null); if (jibun) onLot(eid, jibun); else onPick(eid); }} />}
        {hgPicked && <HgisCard key={hgPicked[0]} sym={hgPicked} onClose={() => setHgId(null)} />}
        <div className={unfolded.areas ? "zoom" : "zoom shut"} role="group" aria-label={t("map.size")}>
          <button onClick={() => zoomBy(0.65)} aria-label={t("map.in")}>＋</button>
          <button onClick={() => zoomBy(1.5)} aria-label={t("map.outward")}>－</button>
          <button onClick={() => travelTo(home)}>{t("map.all")}</button>
          {districts.filter((b) => shapes.some((s) => byId[s.eid].bu === b)).map((b) => <button key={b} className="jump" onClick={() => travelTo(pad(union(shapes.filter((s) => byId[s.eid].bu === b)), 0.04))}>{code("bu", b)}</button>)}
          <button className="areasFold" aria-expanded={unfolded.areas} onClick={() => fold("areas")}>{t("map.areas")}</button>
        </div>
        {tip && tipAt && !onPicked && (
          <div className="tip" style={{ left: Math.min(tipAt.x + 14, size.w - 250), top: Math.min(tipAt.y + 14, size.h - 96) }}>
            {hover?.mark ? <><b>{L.dong(tip.dong)} {t("n.no", { n: book(hover.mark.jibun) })}</b><div>{book(hover.mark.name)}{ko && hover.mark.sound !== hover.mark.name && ` ${hover.mark.sound}`}</div><div>{t(`stage:${stageOf(who!.places, hover.mark.id)}`)}</div></> : hover1 ? "lot" in hover1 ? <><b>{L.dong(tip.dong)} {hover1.lot.row.jibun}</b> {dot} {hover1.lot.row.area === null ? t("tip.area.unread") : t("n.pyeong", { n: n(hover1.lot.row.area) })}<div>{book(hover1.lot.row.name)}{ko && ` ${hover1.lot.row.sound}`}</div><div>{group(hover1.lot.group)}</div></>
              : "doubt" in hover1 ? <><b>{t("stage:doubt")} {dot} {L.dong(tip.dong)} {[hover1.doubt.row, ...hover1.doubt.mates].map((r) => book(r.jibun)).join(dot)}</b>{!hover1.doubt.mates.length && <><div>{book(hover1.doubt.row.name)}{ko && ` ${hover1.doubt.row.sound}`}</div><div>{group(hover1.doubt.group)}</div></>}<div>{t("tip.by", { by: code("by", hover1.doubt.by) })}</div></>
              : "place" in hover1 ? <><b>{t("stage:placed")}</b><div>{L.dong(tip.dong)} {placeName(hover1.place, t("cand"), dot)}</div><div>{hover1.place.on ? t("near") : code("short", hover1.place.why)}</div></>
              : <b>{t("blank")}</b> : <>
            <b>{L.dong(tip.dong)}</b> {code("bu", tip.bu)} {dot} {t("n.pyeong", { n: n(tip.area_pyeong) })}
            {[info[tip.eid].first, info[tip.eid].second].filter((g) => g.area_pyeong > 0).map((g) => <div key={g.key}>{group(g.key)} {pct(g.area_pct)}</div>)}
            {tip.area_unread > 0 && <div>{t("tip.unread", { n: n(tip.area_unread) })}</div>}
            <div>{lotCount(L, tip, view)}</div></>}
          </div>
        )}
      </div></div>
        <div className={unfolded.legend ? "legend" : "legend shut"}>
          {who && <>
            <b>{t("legend.who")}</b>
            <span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="whoDots"><circle cx="7" cy="7" r="5.5" fill="#111" /></svg>{t("stage:sure")}</span>
            {grey && <span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="whoDots"><circle cx="7" cy="7" r="4.2" fill="#fff" stroke="#111" strokeWidth="2.6" /></svg>{t("legend.who.unsure")}</span>}
            <span>{t("legend.who.rest")}</span>
          </>}
          {pickedLayer ? (
            <>
              <b>{t("legend.lots")}</b>
              {GROUPS.map((g) => g.key as string).filter((key) => [...pickedLayer.d.fills, ...(grey ? pickedLayer.d.guesses : [])].some((f) => f.key === key)).map((key) => <span key={key}><i className={key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: groupOf(key).color, color: inkOn(key) }}>{key === UNKNOWN ? "" : name1(key)}</i>{say1(key)}</span>)}
              {pair}
              {grey && pickedLayer.d.guesses.some((g) => g.key === MIXED) && <span><i className="pairKey guess" style={guessStyle(MIXED)} />{t("legend.mixed")}</span>}
              {grey && mine && <>
                <span><Key kind="lotUnsure" />{T("legend.placed", { n: n(mine.placed), dot: <svg className="greyKey" viewBox="0 0 13 13" style={{ width: 11 }} aria-hidden><circle cx="6.5" cy="6.5" r="4.5" className="lotSpot" /></svg> })}</span>
                <span><Key kind="lotBlank here" />{T(mine.list > 0 && mine.blank > 0 ? "legend.blank.list" : "legend.blank", { n: n(mine.blank), l: n(mine.list) })}</span>
              </>}
              <span>{t(!grey ? "legend.white.hidden" : mine && mine.list > 0 ? "legend.white.list" : "legend.white")}</span>
              <span>{t("legend.next")}</span>
            </>
          ) : who ? null : mode === "lead" ? (
            <>
              <b>{t("legend.lead")}</b>
              {MAIN.map((key) => <span key={key}><i className="sw mk" style={{ background: groupOf(key).color }}>{name1(key)}</i>{group(key)} {T("n.dongs", { n: <Num v={sum.leads[key]} /> })}</span>)}
              {rest.length > 0 && <span className="restKeys"><span className="restHead">{t("legend.grey")}</span>{rest.map((g) => <span key={g.key}><i className="sw mk" style={{ background: REST_COLOR }}>{name1(g.key)}</i>{say1(g.key)} {T("n.dongs", { n: <Num v={sum.leads[g.key]} /> })}</span>)}</span>}
              <span><i className="sw mk hatchKey" />{T("legend.hatch", { n: <Num v={sum.underHalf} /> })}</span>
            </>
          ) : (
            <>
              <b>{t("legend.share", { name: group(mode) })}</b>
              {STEPS.map((s) => <span key={s.word}><i className="sw" style={{ background: tint(groupOf(mode).color, s.mix) }} />{t(s.word)}</span>)}
            </>
          )}
          {!pickedLayer && !who && layers.length > 0 && <><span>{T("legend.above")}</span>{pair}</>}
          <span><svg width="26" height="6" aria-hidden><path d="M0 3H26" className="broken" /></svg>{t("legend.broken")}</span>
        </div>
      {(old || fac) && view.old_map && (
        <p className="oldNote">{T("old.note", { title: t("map1914"), year: view.old_map.year })}{fac && t("old.fac")}</p>
      )}
      {ohmOn && <p className="oldNote ohmNote">{ohmFailed ? T("ohm.failed") : T("ohm.note", { n: n(meta.total) })}</p>}
      {fhOn && <p className="oldNote">{fhFailed ? T("v12.error") : T("fh.note", { n: n(fhData?.count ?? 184) })}</p>}
      {hgOn && <p className="oldNote">{hgFailed ? T("v12.error") : T("hg.note", { s: n(hgData?.counts.symbols ?? 169), r: n(hgData?.counts.rail_stations ?? 4) })}</p>}
      {ovId && <p className="oldNote">{ovFailed ? T("v12.error") : ovPicked ? T("ov.note", { year: ovPicked.period, art: ovPicked.artifactId, rms: String(ovPicked.rmsMeters), loocv: String(ovPicked.loocvRmsMeters), gcp: String(ovPicked.gcpCount) }) : t("v12.loading")}</p>}
      {gaps.length > 0 && <p className="gapNote">{t("gap", { list: gaps.map((g) => t("gap.item", { dong: L.dong(byId[picked!].dong), no: book(g.jibun), n: n(g.area!) })).join(comma) })}</p>}
      <div className="mapNote">
        <button aria-expanded={unfolded.note} onClick={() => fold("note")}>{unfolded.note ? "▾" : "▸"} {t("map.note.more", { pct: pct((100 * count("n")) / view.total.parcels), vpct: pct((100 * count("n")) / (view.total.parcels - (view.total.gyeolbeon ?? 0))) })}</button>
        <p hidden={!unfolded.note}>{T("map.note", { all: n(view.total.parcels), gyeol: n(view.total.gyeolbeon ?? 0), valid: n(view.total.parcels - (view.total.gyeolbeon ?? 0)), n: n(count("n")), pct: pct((100 * count("n")) / view.total.parcels), vpct: pct((100 * count("n")) / (view.total.parcels - (view.total.gyeolbeon ?? 0))), doubt: n(count("doubt")), placed: n(count("placed")), list: n(count("list")) })}{t("map.note.line")}</p>
        {failed && <p role="alert">{T("map.failed")}</p>}
      </div>
    </section>
  );
}
