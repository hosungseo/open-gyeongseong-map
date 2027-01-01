"use client";

/**
 * The neighbourhoods as columns: the 1913 price per pyeong, or the share of an owner group in 1912.
 * Loaded only when this page is opened (App.tsx). Nothing comes from another host: the ground picture is put
 * together from the OpenStreetMap tiles this site already carries, and labels are plain elements (no glyph server).
 */
import * as maplibre from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { GROUPS, groupOf, lead, tint } from "@/lib/derive";
import meta from "@/lib/erasMeta.json";
import { useLang } from "@/lib/lang";
import { ringsOfPath, toLngLat } from "@/lib/lookup.mjs";
import { CAMERA_DONGS, FIRST } from "@/lib/presets";
import price1913 from "@/lib/price1913.json";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";

maplibre.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const METRICS = ["price", "lead", "조선인", "일본인", "국유지"] as const;
type Metric = (typeof METRICS)[number];
const VIEWS: { id: "city" | "jongno" | "yongsan"; dongs: string[] | null; pitch: number; bearing: number; zoom: number }[] = [
  { id: "city", dongs: null, pitch: 52, bearing: -12, zoom: 0.75 },
  { id: "jongno", dongs: CAMERA_DONGS.jongno, pitch: 55, bearing: 24, zoom: -0.45 },
  { id: "yongsan", dongs: CAMERA_DONGS.yongsan, pitch: 52, bearing: -28, zoom: 0.1 },
];
const prices = price1913 as unknown as Record<string, [string, number, string] | undefined>;
/** A range is drawn at its middle figure, in its own colour, so it does not pass for a high price. */
const middle = (v: string) => { const p = v.split("-").map(Number); return p.length > 1 ? (p[0] + p[1]) / 2 : p[0]; };
const RANGE_COLOR = "#9a86b8";
/** Whose names stand first when names would cover one another: the two main streets of the town. */
const readHash = () => {
  const q = new URLSearchParams(window.location.hash.slice(1));
  return { metric: METRICS.find((k) => k === q.get("m")) ?? "price", view: VIEWS.find((v) => v.id === q.get("v"))?.id ?? "city" };
};
const PRICE_STEPS: [number, string][] = [[100, "#7a1d3a"], [50, "#c2453f"], [25, "#e98b3a"], [10, "#f2c14e"], [0, "#f7e7b0"]];
const priceColor = (v: number) => PRICE_STEPS.find(([min]) => v >= min)![1];
const HIGH = { price: 3.5, share: 6 }; // metres of column per yen, per percent

/** The tiles of today's map, drawn once into one picture of the city. */
const GROUND_BOX = [-3600, -3700, 3900, 5100], SCALE = 3;
async function ground(): Promise<HTMLCanvasElement> {
  const [x0, y0, x1, y1] = GROUND_BOX, span = meta.size * meta.res.now, [bx, by] = meta.now_box;
  const canvas = document.createElement("canvas");
  canvas.width = (x1 - x0) / SCALE; canvas.height = (y1 - y0) / SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#eef0f2"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await Promise.all((meta.tiles.now as string[]).map(async (k) => {
    const [i, j] = k.split("_").map(Number), x = bx + i * span, y = by + j * span;
    if (x > x1 || x + span < x0 || y > y1 || y + span < y0) return;
    const img = new Image();
    img.src = `/data/eras/now/${k}.webp`;
    await img.decode();
    ctx.drawImage(img, (x - x0) / SCALE, (y - y0) / SCALE, span / SCALE + 0.5, span / SCALE + 0.5);
  }));
  // the edges of the picture fade into the paper, so it does not lie there as a cut-out board
  for (const [gx0, gy0, gx1, gy1] of [[0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]]) {
    const w = canvas.width, h = canvas.height, edge = 0.14;
    const fade = ctx.createLinearGradient(gx0 * w, gy0 * h, gx0 * w + (gx1 - gx0) * w * edge, gy0 * h + (gy1 - gy0) * h * edge);
    fade.addColorStop(0, "#eef0f2"); fade.addColorStop(1, "#eef0f200");
    ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h);
  }
  return canvas;
}

export default function Map3D({ view, onDong }: { view: View; onDong: (eid: string) => void }) {
  const { t, T, code, dong, pct } = useLang();
  const box = useRef<HTMLDivElement>(null), map = useRef<maplibre.Map | null>(null);
  const [metric, setMetric] = useState<Metric>(() => readHash().metric), [at, setAt] = useState<(typeof VIEWS)[number]["id"]>(() => readHash().view);
  const hover = useRef<maplibre.Popup | null>(null), said = useRef<(eid: string) => string>(() => "");
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [picked, setPicked] = useState<string | null>(null);

  const dongs = useMemo(() => view.dongs.map((d) => {
    const shape = view.map.shapes.find((s) => s.eid === d.eid)!, p = prices[d.eid], l = lead(d);
    return { d, shape, price: p ? p[0] : null, lead: l.first };
  }), [view]);
  const valueOf = (x: (typeof dongs)[number], m: Metric) => (m === "price" ? (x.price === null ? null : middle(x.price)) : m === "lead" ? x.lead.area_pct ?? 0 : x.d.groups[m].area_pct ?? 0);
  const features = useMemo(() => (m: Metric) => ({
    type: "FeatureCollection" as const,
    features: dongs.map((x) => {
      const v = valueOf(x, m);
      const color = v === null ? "#c9ced6" : m === "price" ? (x.price!.includes("-") ? RANGE_COLOR : priceColor(v)) : m === "lead" ? groupOf(x.lead.key).color : tint(groupOf(m).color, 0.25 + (0.75 * v) / 100);
      return {
        type: "Feature" as const, properties: { eid: x.d.eid, color, height: v === null ? 0 : v * (m === "price" ? HIGH.price : HIGH.share) },
        geometry: { type: "MultiPolygon" as const, coordinates: ringsOfPath(x.shape.path).map((r) => { const ring = []; for (let i = 0; i < r.length; i += 2) ring.push(toLngLat(r[i], r[i + 1])); ring.push(ring[0]); return [ring]; }) },
      };
    }),
  }), [dongs]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id: (typeof VIEWS)[number]["id"], duration = 900) => {
    const v = VIEWS.find((x) => x.id === id)!, m = map.current;
    setAt(id); setPicked(null);
    if (!m) return;
    // the price view of the whole town looks at where prices are recorded, not at the blank south
    const only = v.dongs ?? (readHash().metric === "price" ? dongs.filter((x) => x.price !== null).map((x) => x.d.dong) : null);
    const boxes = view.map.shapes.filter((s) => !only || only.includes(view.dongs.find((d) => d.eid === s.eid)!.dong)).map((s) => s.box);
    const west = Math.min(...boxes.map((b) => b[0])), north = Math.min(...boxes.map((b) => b[1])), east = Math.max(...boxes.map((b) => b[2])), south = Math.max(...boxes.map((b) => b[3]));
    const cam = m.cameraForBounds([toLngLat(west, south), toLngLat(east, north)], { padding: 60, bearing: v.bearing })!;
    m.easeTo({ center: cam.center, zoom: cam.zoom! + v.zoom, pitch: v.pitch, bearing: v.bearing, duration });
  };

  useEffect(() => {
    let off = false;
    let m: maplibre.Map;
    try {
      m = new maplibre.Map({
        container: box.current!, attributionControl: false, maxPitch: 70, center: toLngLat(0, 0), zoom: 12,
        style: { version: 8, sources: {}, layers: [{ id: "paper", type: "background", paint: { "background-color": "#eef0f2" } }] },
      });
    } catch { setFailed(true); return; }
    map.current = m;
    m.on("load", async () => {
      const picture = await ground().catch(() => null);
      if (off) return;
      if (picture) {
        const [x0, y0, x1, y1] = GROUND_BOX;
        m.addSource("ground", { type: "canvas", canvas: picture, animate: false, coordinates: [toLngLat(x0, y0), toLngLat(x1, y0), toLngLat(x1, y1), toLngLat(x0, y1)] });
        m.addLayer({ id: "ground", type: "raster", source: "ground", paint: { "raster-opacity": 0.85 } });
      }
      m.addSource("dongs", { type: "geojson", data: features("price") });
      m.addLayer({ id: "edges", type: "line", source: "dongs", paint: { "line-color": "#4a505a", "line-width": 0.8 } });
      m.addLayer({ id: "columns", type: "fill-extrusion", source: "dongs", paint: { "fill-extrusion-color": ["get", "color"], "fill-extrusion-height": ["get", "height"], "fill-extrusion-opacity": 0.88 } });
      // a click on bare ground closes the card
      m.on("click", (e) => setPicked((m.queryRenderedFeatures(e.point, { layers: ["columns"] })[0]?.properties?.eid as string) ?? null));
      hover.current = new maplibre.Popup({ closeButton: false, closeOnClick: false, className: "tip3d" });
      m.on("mousemove", "columns", (e) => { m.getCanvas().style.cursor = "pointer"; hover.current!.setLngLat(e.lngLat).setText(said.current(e.features![0].properties!.eid as string)).addTo(m); });
      m.on("mouseleave", "columns", () => { m.getCanvas().style.cursor = ""; hover.current?.remove(); });
      setReady(true);
      go(readHash().view, 0);
    });
    return () => { off = true; map.current = null; m.remove(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the chosen figure and viewpoint are kept in the address, so a scene can be passed on as a link
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.slice(1));
    q.set("page", "3d"); q.set("m", metric); q.set("v", at);
    history.replaceState(null, "", `#${q}`);
  }, [metric, at]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPicked(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  // the columns and the names on top of the tallest ones follow the chosen figure and language
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource("dongs") as maplibre.GeoJSONSource).setData(features(metric));
    const within = VIEWS.find((x) => x.id === at)!.dongs;
    const named = dongs.filter((x) => valueOf(x, metric) !== null && (metric === "price" || x.d.area_pyeong > 40000) && (!within || within.includes(x.d.dong)))
      .sort((a, b) => Number(FIRST.includes(b.d.dong)) - Number(FIRST.includes(a.d.dong)) || valueOf(b, metric)! - valueOf(a, metric)!).slice(0, within ? 12 : 16);
    const markers = named.map((x) => {
      const el = document.createElement("div"), v = valueOf(x, metric)!;
      el.className = "label3d";
      el.textContent = `${dong(x.d.dong)} ${metric === "price" ? (x.price!.includes("-") ? t("price.range", { a: x.price!.split("-")[0], b: x.price!.split("-")[1] }) : t("price.value", { v: x.price! })) : pct(v)}`;
      return { marker: new maplibre.Marker({ element: el, anchor: "bottom" }).setLngLat(toLngLat(x.shape.cx, x.shape.cy)).addTo(m), high: v * (metric === "price" ? HIGH.price : HIGH.share) };
    });
    // a marker sits on the ground; lift it by the height of its column as seen from this camera
    const lift = () => {
      const perPixel = (40075016.7 * Math.cos((m.getCenter().lat * Math.PI) / 180)) / (512 * 2 ** m.getZoom()), tilt = Math.sin((m.getPitch() * Math.PI) / 180);
      const taken: number[][] = [];
      for (const { marker, high } of markers) {
        const p = m.project(marker.getLngLat()), el = marker.getElement(), w = el.offsetWidth, h = el.offsetHeight, up = -(high / perPixel) * tilt;
        // on the column, else one, two or three lines above it
        const free = [0, 1, 2, 3].map((k) => up - k * (h + 2)).find((dy) => !taken.some(([l, t, r, b]) => p.x - w / 2 < r + 2 && p.x + w / 2 > l - 2 && p.y + dy - h < b + 2 && p.y + dy > t - 2));
        el.style.visibility = free === undefined ? "hidden" : "visible";
        marker.setOffset([0, free ?? up]);
        if (free !== undefined) taken.push([p.x - w / 2, p.y + free - h, p.x + w / 2, p.y + free]);
      }
    };
    lift();
    m.on("move", lift);
    m.once("idle", () => { lift(); box.current?.setAttribute("data-shown", `${metric}:${at}`); });
    m.triggerRepaint();
    return () => { m.off("move", lift); for (const { marker } of markers) marker.remove(); };
  }, [metric, at, ready, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const yen = (v: string) => (v.includes("-") ? t("price.range", { a: v.split("-")[0], b: v.split("-")[1] }) : t("price.value", { v }));
  said.current = (eid) => {
    const x = dongs.find((y) => y.d.eid === eid)!;
    return `${dong(x.d.dong)} · ${metric === "price" ? (x.price === null ? t("m3.nodata") : yen(x.price)) : metric === "lead" ? `${code("group", x.lead.key)} ${pct(x.lead.area_pct)}` : pct(x.d.groups[metric].area_pct)}`;
  };
  const chosen = picked ? dongs.find((x) => x.d.eid === picked)! : null;
  const priced = dongs.filter((x) => x.price !== null).length;
  return (
    <main className="map3d">
      <div className="m3Tools">
        <div className="stages" role="group" aria-label={t("m3.show")}>
          {METRICS.map((k) => <button key={k} data-metric={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>{k === "price" ? t("m3.price") : k === "lead" ? t("m3.lead") : t("m3.share", { name: code("group", k) })}</button>)}
        </div>
        <div className="stages" role="group" aria-label={t("m3.views")}>
          {VIEWS.map((v) => <button key={v.id} data-view={v.id} aria-pressed={at === v.id} onClick={() => go(v.id)}>{t(`m3.view.${v.id}`)}</button>)}
        </div>
        <span className="muted">{t("m3.how")}</span>
      </div>
      <div className="m3Title">
        <h2>{metric === "price" ? t("m3.title.price") : metric === "lead" ? t("m3.title.lead") : t("m3.title.share", { name: code("group", metric) })}</h2>
        <p>{metric === "price" ? T("m3.note.price", { n: n(priced) }) : t("m3.note.share")}</p>
      </div>
      <div className="m3Box">
        <div className="m3Map" ref={box} aria-label={t("m3.aria")} />
        <div className="m3Turn" role="group" aria-label={t("map.size")}>
          <button onClick={() => map.current?.zoomIn()} aria-label={t("map.in")}>＋</button>
          <button onClick={() => map.current?.zoomOut()} aria-label={t("map.outward")}>－</button>
          <button onClick={() => map.current?.easeTo({ bearing: map.current.getBearing() - 30 })} aria-label={t("m3.turn.left")}>↺</button>
          <button onClick={() => map.current?.easeTo({ bearing: map.current.getBearing() + 30 })} aria-label={t("m3.turn.right")}>↻</button>
          <button onClick={() => map.current?.easeTo({ pitch: map.current.getPitch() > 20 ? 0 : 58 })} aria-label={t("m3.tilt")}>{t("m3.tilt.short")}</button>
        </div>
        {failed && <p className="state">{t("m3.failed")}</p>}
        {!ready && !failed && <p className="state">{t("m3.loading")}</p>}
        {chosen && (
          <div className="m3Card">
            <button className="shut" onClick={() => setPicked(null)} aria-label={t("close")}>✕</button>
            <b>{dong(chosen.d.dong)}</b> {code("bu", chosen.d.bu)}
            <p>{t("price.title")}: {chosen.price === null ? t("m3.nodata") : chosen.price.includes("-") ? t("price.range", { a: chosen.price.split("-")[0], b: chosen.price.split("-")[1] }) : t("price.value", { v: chosen.price })}</p>
            <p>{code("group", chosen.lead.key)} {pct(chosen.lead.area_pct)} · {t("n.pyeong", { n: n(chosen.d.area_pyeong) })}</p>
            <button className="m3Go" onClick={() => onDong(chosen.d.eid)}>{t("quiz.tomap")}</button>
          </div>
        )}
      </div>
      <div className="m3Foot">
        <div className="m3Legend">
          {metric === "price"
            ? PRICE_STEPS.map(([min, c], i) => <span key={c}><i className="sw" style={{ background: c }} />{i ? t("m3.step", { a: String(min), b: String(PRICE_STEPS[i - 1][0]) }) : t("m3.step.top", { a: String(min) })}</span>)
            : metric === "lead" ? GROUPS.filter((g) => dongs.some((x) => x.lead.key === g.key)).map((g) => <span key={g.key}><i className="sw" style={{ background: g.color }} />{code("group", g.key)}</span>)
              : [10, 40, 70, 100].map((v) => <span key={v}><i className="sw" style={{ background: tint(groupOf(metric).color, 0.25 + (0.75 * v) / 100) }} />{pct(v)}</span>)}
          {metric === "price" && <><span><i className="sw" style={{ background: RANGE_COLOR }} />{t("m3.range")}</span><span><i className="sw" style={{ background: "#c9ced6" }} />{t("m3.nodata")}</span></>}
        </div>
        <p className="m3Source">{t("m3.source")}</p>
      </div>
    </main>
  );
}
