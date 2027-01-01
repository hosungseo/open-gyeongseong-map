/**
 * Queries over the 1912 map: statistics inside a drawn area and what lies around a position.
 * Plain JavaScript with no dependency on React, the DOM or this app, so another client (for example smart glasses)
 * can use it with the published data files:
 *
 *   const get = (p) => fetch(`https://open-gyeongseong-map.vercel.app/data/${p}`).then((r) => r.json());
 *   const lookup = createLookup({ view: await get("view.json"), parcels: await get("parcels.json"),
 *     loadLots: (eid) => get(`lots/${eid}.json`), price, facilities });   // price1913.json, facilities1927.json
 *   await lookup.lookupByLatLng(37.5703, 126.9920, { radius: 100 });
 *
 * Positions are WGS84. Inside, the map uses flat metres around Seoul (x east, y south); the ledger is in pyeong.
 */
const LON0 = 126.98, LAT0 = 37.56, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110990;
/** @returns {[number, number]} */
export const toMetres = (lat, lng) => [(lng - LON0) * KX, (LAT0 - lat) * KY];
/** @returns {[number, number]} */
export const toLngLat = (x, y) => [x / KX + LON0, LAT0 - y / KY];

/** Ledger class -> owner group; the same table as GROUP_OF_CLASS of derive.ts, checked by the tests. */
export const GROUP_OF = {
  "국유(國)": "국유지", "이왕직": "이왕직", "조선인 개인": "조선인", "왕족·종친": "조선인", "일본인 개인": "일본인", "동양척식": "동양척식", "그 밖의 회사·은행": "그 밖의 회사",
  "중국인": "외국인", "그 밖의 외국인·외국 정부": "외국인", "학교·종교·단체": "학교·종교·단체", "동·정 공동": "학교·종교·단체", "가릴 수 없음": "가릴 수 없음",
};

/** Even-odd test over rings written as [x, y, x, y, …]. */
export function inRings(rings, x, y) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  return inside;
}
/** The rings of an outline written as an SVG path "M x y L x y … Z". */
/** @param {string} path @returns {number[][]} */
export const ringsOfPath = (path) => path.split("Z").filter(Boolean).map((part) => (part.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number));

/** An area is {type: "polygon", rings} or {type: "circle", x, y, r}, in map metres. */
export const inArea = (area, x, y) => (area.type === "circle" ? Math.hypot(x - area.x, y - area.y) <= area.r : inRings(area.rings, x, y));
export function boundsOf(area) {
  if (area.type === "circle") return [area.x - area.r, area.y - area.r, area.x + area.r, area.y + area.r];
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of area.rings) for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); }
  return b;
}

/** @param {{view: any, parcels: any, loadLots: (eid: string) => any, price?: Record<string, [string, number, string]>, facilities?: Record<string, any>}} files */
export function createLookup({ view, parcels, loadLots, price = {}, facilities = {} }) {
  const shapes = view.map.shapes.map((s) => ({ ...s, rings: ringsOfPath(s.path) }));
  const dongs = new Map(view.dongs.map((d) => [d.eid, d]));
  const lotOf = (eid, item, estimated) => {
    const row = parcels.rows[item[0]], d = dongs.get(eid);
    return { eid, dong: d.dong, hanja: d.hanja, row: item[0], jibun: row[1], jimok: row[2], pyeong: row[3], group: GROUP_OF[parcels.classes[row[7]]], estimated };
  };
  const dongOf = (eid) => {
    const d = dongs.get(eid), p = price[eid];
    return { eid, dong: d.dong, hanja: d.hanja, bu: d.bu, price1913: p ? { yenPerPyeong: p[0], printedName: p[2], page: p[1] } : null,
      facilities1927: (facilities[eid] ?? []).map(([kind, name, address, page]) => ({ kind, name, address, page })) };
  };

  /** Every lot with a shape whose centre lies in the area: confirmed ones, and estimated ones marked as such. */
  async function lotsIn(area) {
    const [x0, y0, x1, y1] = boundsOf(area);
    const near = Object.entries(view.lots).filter(([, l]) => l.box[2] >= x0 && l.box[0] <= x1 && l.box[3] >= y0 && l.box[1] <= y1).map(([eid]) => eid);
    const files = await Promise.all(near.map(async (eid) => [eid, await loadLots(eid)]));
    const out = [];
    for (const [eid, f] of files) for (const [list, estimated] of [[f.lots, false], [f.doubt, true]])
      for (const item of list) if (inArea(area, item[3], item[4])) out.push(lotOf(eid, item, estimated));
    return out;
  }

  /** Figures of the confirmed lots in an area; estimated ones are only counted. */
  async function statsIn(area) {
    const all = await lotsIn(area), sure = all.filter((l) => !l.estimated);
    const groups = {}, seen = new Map();
    let pyeong = 0, unread = 0;
    for (const l of sure) {
      const g = (groups[l.group] ??= { lots: 0, pyeong: 0 });
      g.lots++;
      if (l.pyeong === null) unread++; else { g.pyeong += l.pyeong; pyeong += l.pyeong; }
      seen.set(l.eid, (seen.get(l.eid) ?? 0) + 1);
    }
    for (const g of Object.values(groups)) g.pyeong = Math.round(g.pyeong * 10) / 10;
    return { lots: sure.length, estimated: all.length - sure.length, pyeong: Math.round(pyeong * 10) / 10, unread, groups,
      dongs: [...seen].sort((a, b) => b[1] - a[1]).map(([eid, lots]) => ({ ...dongOf(eid), lots })) };
  }

  /** What is at a position, and within `radius` metres of it. */
  async function lookupByLatLng(lat, lng, { radius = 0 } = {}) {
    const [x, y] = toMetres(lat, lng);
    const shape = shapes.find((s) => x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && inRings(s.rings, x, y));
    let lot = null;
    if (shape && view.lots[shape.eid]) {
      const f = await loadLots(shape.eid);
      const at = f.lots.find((l) => inRings(l[2], x, y)), maybe = at ? null : f.doubt.find((l) => inRings(l[2], x, y));
      lot = at ? lotOf(shape.eid, at, false) : maybe ? lotOf(shape.eid, maybe, true) : null;
    }
    const around = radius > 0 ? await lotsIn({ type: "circle", x, y, r: radius }) : [];
    const ids = [...new Set([...(shape ? [shape.eid] : []), ...around.map((l) => l.eid)])];
    return { position: { lat, lng, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }, dong: shape ? dongOf(shape.eid) : null, lot, radius, lots: around, dongs: ids.map(dongOf) };
  }

  return { lotsIn, statsIn, lookupByLatLng };
}
