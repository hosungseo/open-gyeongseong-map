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
 * Positions are WGS84 (EPSG:4326). The map's internal display plane uses fixed local tangent-plane metres around Seoul
 * (x east, y south) shared with the pre-rendered raster tiles. Ground distances and geometric areas use the WGS84
 * ellipsoid directly (not Web Mercator and not unscaled degrees). The ledger is in pyeong (exact 400/121 m^2).
 */
const LON0 = 126.98, LAT0 = 37.56, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110990;
const WGS84_A = 6378137.0, WGS84_F = 1 / 298.257223563, WGS84_E2 = WGS84_F * (2 - WGS84_F), WGS84_E = Math.sqrt(WGS84_E2);
/** Statutory pyeong in square metres (400 / 121 m^2). */
export const PYEONG_M2 = 400 / 121;
// Maximum distance a doubt lot label point extends past view.lots[eid].box (confirmed-only bbox in legacy view.json).
const DOUBT_BBOX_PAD = 160;

/** Project WGS84 (lat, lng) to the map's internal display-plane metres [x east, y south]. */
/** @returns {[number, number]} */
export const toMetres = (lat, lng) => [(lng - LON0) * KX, (LAT0 - lat) * KY];
/** Inverse of toMetres: map display-plane metres (x, y) to WGS84 [lng, lat] (GeoJSON order). */
/** @returns {[number, number]} */
export const toLngLat = (x, y) => [x / KX + LON0, LAT0 - y / KY];

/** Exact WGS84 ellipsoidal [metres per deg lon, metres per deg lat] at `lat` degrees. */
/** @returns {[number, number]} */
export function wgs84Scale(lat) {
  const phi = (lat * Math.PI) / 180, s = Math.sin(phi), c = Math.cos(phi);
  const w = Math.sqrt(1 - WGS84_E2 * s * s);
  const m = (WGS84_A * (1 - WGS84_E2)) / (w * w * w);
  const n = WGS84_A / w;
  return [(Math.PI / 180) * n * c, (Math.PI / 180) * m];
}

/** WGS84 geodesic distance in metres (Vincenty inverse formula, sub-millimetre accuracy across Seoul). */
export function distanceMetres(lat1, lng1, lat2, lng2) {
  if (lat1 === lat2 && lng1 === lng2) return 0;
  const b = WGS84_A * (1 - WGS84_F);
  const u1 = Math.atan((1 - WGS84_F) * Math.tan((lat1 * Math.PI) / 180));
  const u2 = Math.atan((1 - WGS84_F) * Math.tan((lat2 * Math.PI) / 180));
  const L = ((lng2 - lng1) * Math.PI) / 180;
  const sinU1 = Math.sin(u1), cosU1 = Math.cos(u1), sinU2 = Math.sin(u2), cosU2 = Math.cos(u2);
  let lam = L, sinS = 0, cosS = 0, sigma = 0, cos2A = 0, cos2Sm = 0;
  for (let i = 0; i < 100; i++) {
    const sinL = Math.sin(lam), cosL = Math.cos(lam);
    const t1 = cosU2 * sinL, t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosL;
    sinS = Math.hypot(t1, t2);
    if (sinS === 0) return 0;
    cosS = sinU1 * sinU2 + cosU1 * cosU2 * cosL;
    sigma = Math.atan2(sinS, cosS);
    const sinA = (cosU1 * cosU2 * sinL) / sinS;
    cos2A = 1 - sinA * sinA;
    cos2Sm = cos2A ? cosS - (2 * sinU1 * sinU2) / cos2A : 0;
    const C = (WGS84_F / 16) * cos2A * (4 + WGS84_F * (4 - 3 * cos2A));
    const next = L + (1 - C) * WGS84_F * sinA * (sigma + C * sinS * (cos2Sm + C * cosS * (-1 + 2 * cos2Sm * cos2Sm)));
    if (Math.abs(next - lam) < 1e-12) { lam = next; break; }
    lam = next;
  }
  const u2v = (cos2A * (WGS84_A * WGS84_A - b * b)) / (b * b);
  const A = 1 + (u2v / 16384) * (4096 + u2v * (-768 + u2v * (320 - 175 * u2v)));
  const B = (u2v / 1024) * (256 + u2v * (-128 + u2v * (74 - 47 * u2v)));
  const dS = B * sinS * (cos2Sm + (B / 4) * (cosS * (-1 + 2 * cos2Sm * cos2Sm) - (B / 6) * cos2Sm * (-3 + 4 * sinS * sinS) * (-3 + 4 * cos2Sm * cos2Sm)));
  return b * A * (sigma - dS);
}

const authalicQ = (phi) => {
  const sp = Math.sin(phi);
  return (1 - WGS84_E2) * (sp / (1 - WGS84_E2 * sp * sp) + (1 / (2 * WGS84_E)) * Math.log((1 + WGS84_E * sp) / (1 - WGS84_E * sp)));
};

/** Signed WGS84 ellipsoidal area (m^2) of a flat ring [x, y, x, y, …] in map metres. */
function ringAreaGeodesic(ring) {
  const n = ring.length;
  if (n < 6) return 0;
  let s = 0;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    const [lon1, lat1] = toLngLat(ring[i], ring[i + 1]);
    const [lon2, lat2] = toLngLat(ring[j], ring[j + 1]);
    s += (((lon2 - lon1) * Math.PI) / 180) * (authalicQ((lat1 * Math.PI) / 180) + authalicQ((lat2 * Math.PI) / 180)) / 2;
  }
  return s * ((WGS84_A * WGS84_A) / 2);
}

/** True WGS84 ellipsoidal area in m^2 of an area ({type: "polygon", rings} or {type: "circle", x, y, r, geo?}). */
export function areaMetres2(area) {
  if (area.type === "circle") {
    if (area.geo) return Math.PI * area.r * area.r;
    const [, lat] = toLngLat(area.x, area.y);
    const [kxGeo, kyGeo] = wgs84Scale(lat);
    return Math.PI * area.r * area.r * (kxGeo / KX) * (kyGeo / KY);
  }
  let s = 0;
  for (const r of area.rings) s += ringAreaGeodesic(r);
  return Math.abs(s);
}

/** True WGS84 ellipsoidal area in statutory pyeong (400/121 m^2). */
export const areaPyeong = (area) => areaMetres2(area) / PYEONG_M2;

/** Ledger class -> owner group; the same table as GROUP_OF_CLASS of derive.ts, checked by the tests. */
export const GROUP_OF = {
  "국유(國)": "국유지", "이왕직": "이왕직", "조선인 개인": "조선인", "왕족·종친": "조선인", "일본인 개인": "일본인", "동양척식": "동양척식", "그 밖의 회사·은행": "그 밖의 회사",
  "중국인": "외국인", "그 밖의 외국인·외국 정부": "외국인", "학교·종교·단체": "학교·종교·단체", "동·정 공동": "학교·종교·단체", "가릴 수 없음": "가릴 수 없음",
};

/**
 * Sum estimated/doubt parcel areas counting each distinct polygon outline once.
 * Fixes shared-outline double counting (notably Ichon-dong pair302: lots 302 & 303 share one 168,732.55 pyeong outline).
 * @param {any[]} doubtRows - `lotFile.doubt` array
 */
export function uniqueDoubtArea(doubtRows) {
  const seen = new Set();
  let naive = 0;
  let unique = 0;
  let uniqueShapes = 0;
  let duplicatesRemoved = 0;
  for (const d of doubtRows ?? []) {
    const area = Number(d[6]) || 0;
    naive += area;
    const key = String(d[2]);
    if (seen.has(key)) {
      duplicatesRemoved++;
    } else {
      seen.add(key);
      unique += area;
      uniqueShapes++;
    }
  }
  const r2 = (v) => Math.round(v * 100) / 100;
  return {
    rows: (doubtRows ?? []).length,
    unique_shapes: uniqueShapes,
    duplicates_removed: duplicatesRemoved,
    naive_area_pyeong: r2(naive),
    unique_area_pyeong: r2(unique),
    duplicate_area_pyeong: r2(naive - unique),
  };
}

/** Decode either row-major `parcels.rows` or lossless columnar `parcels.cols` into row tuples. */
export function rowsOfParcels(parcels) {
  if (Array.isArray(parcels.rows)) return parcels.rows;
  const cols = parcels.cols;
  if (!Array.isArray(cols) || !cols.length) return [];
  const n = cols[0].length, rows = new Array(n);
  for (let i = 0; i < n; i++) rows[i] = cols.map((c) => c[i]);
  return rows;
}

/** Decode a lot file encoded with integer decimeter deltas (`enc: "d10"`); passes plain files through unchanged. */
export function unpackLotFile(f) {
  if (f?.enc !== "d10") return f;
  const undelta = (ring) => {
    const out = new Array(ring.length);
    if (!ring.length) return out;
    let px = ring[0], py = ring[1];
    out[0] = px / 10; out[1] = py / 10;
    for (let i = 2; i < ring.length; i += 2) {
      px += ring[i]; py += ring[i + 1];
      out[i] = px / 10; out[i + 1] = py / 10;
    }
    return out;
  };
  const mapAt = (list, at) => list.map((item) => { const c = item.slice(); c[at] = item[at].map(undelta); return c; });
  return {
    sheets: f.sheets,
    lots: mapAt(f.lots, 2),
    doubt: mapAt(f.doubt, 2),
    cells: mapAt(f.cells, 1),
    spots: f.spots,
    lost: f.lost,
    blank: mapAt(f.blank, 0),
  };
}

/** Even-odd test over rings written as [x, y, x, y, …]. */
export function inRings(rings, x, y) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  return inside;
}
/** The rings of an outline written as an SVG path "M x y L x y … Z" or relative "M x y l dx dy … Z". */
/** @param {string} path @returns {number[][]} */
export function ringsOfPath(path) {
  const rings = [];
  for (const part of path.split("Z")) {
    if (!part) continue;
    const tokens = part.match(/[MLl]|-?\d+(?:\.\d+)?/g);
    if (!tokens) continue;
    const out = [];
    let cmd = "M", cx = 0, cy = 0, i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if (tok === "M" || tok === "L" || tok === "l") { cmd = tok; i++; continue; }
      const x = Number(tok), y = Number(tokens[i + 1]); i += 2;
      if (cmd === "l") {
        cx = Math.round((cx + x) * 10) / 10;
        cy = Math.round((cy + y) * 10) / 10;
      } else {
        cx = x; cy = y;
        if (cmd === "M") cmd = "L";
      }
      out.push(cx, cy);
    }
    rings.push(out);
  }
  return rings;
}

/** An area is {type: "polygon", rings} or {type: "circle", x, y, r, lat?, lng?, geo?}. */
export const inArea = (area, x, y) => {
  if (area.type !== "circle") return inRings(area.rings, x, y);
  if (area.geo) {
    const [lng, lat] = toLngLat(x, y);
    return distanceMetres(area.lat, area.lng, lat, lng) <= area.r;
  }
  return Math.hypot(x - area.x, y - area.y) <= area.r;
};
export function boundsOf(area) {
  if (area.type === "circle") {
    if (area.geo) {
      const [kxGeo, kyGeo] = wgs84Scale(area.lat);
      const rx = (area.r * KX) / kxGeo + 1, ry = (area.r * KY) / kyGeo + 1;
      return [area.x - rx, area.y - ry, area.x + rx, area.y + ry];
    }
    return [area.x - area.r, area.y - area.r, area.x + area.r, area.y + area.r];
  }
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of area.rings) for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); }
  return b;
}

/** @param {{view: any, parcels: any, loadLots: (eid: string) => any, price?: Record<string, [string, number, string]>, facilities?: Record<string, any>}} files */
export function createLookup({ view, parcels, loadLots, price = {}, facilities = {} }) {
  const rows = rowsOfParcels(parcels);
  const shapes = view.map.shapes.map((s) => ({ ...s, rings: ringsOfPath(s.path) }));
  const dongs = new Map(view.dongs.map((d) => [d.eid, d]));
  const lotOf = (eid, item, estimated) => {
    const row = rows[item[0]], d = dongs.get(eid);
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
    const pad = DOUBT_BBOX_PAD;
    const near = Object.entries(view.lots).filter(([, l]) => l.box[2] + pad >= x0 && l.box[0] - pad <= x1 && l.box[3] + pad >= y0 && l.box[1] - pad <= y1).map(([eid]) => eid);
    const files = await Promise.all(near.map(async (eid) => [eid, unpackLotFile(await loadLots(eid))]));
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

  /** What is at a position, and within `radius` true WGS84 metres of it. */
  async function lookupByLatLng(lat, lng, { radius = 0 } = {}) {
    const [x, y] = toMetres(lat, lng);
    const shape = shapes.find((s) => x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && inRings(s.rings, x, y));
    let lot = null;
    if (shape && view.lots[shape.eid]) {
      const f = unpackLotFile(await loadLots(shape.eid));
      const at = f.lots.find((l) => inRings(l[2], x, y)), maybe = at ? null : f.doubt.find((l) => inRings(l[2], x, y));
      lot = at ? lotOf(shape.eid, at, false) : maybe ? lotOf(shape.eid, maybe, true) : null;
    }
    const around = radius > 0 ? await lotsIn({ type: "circle", x, y, r: radius, lat, lng, geo: true }) : [];
    const ids = [...new Set([...(shape ? [shape.eid] : []), ...around.map((l) => l.eid)])];
    return { position: { lat, lng, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }, dong: shape ? dongOf(shape.eid) : null, lot, radius, lots: around, dongs: ids.map(dongOf) };
  }

  return { lotsIn, statsIn, lookupByLatLng };
}
