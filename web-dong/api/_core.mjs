import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GROUP_OF, createLookup, rowsOfParcels, uniqueDoubtArea, unpackLotFile } from "../src/lib/lookup.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const MAX_RADIUS = 500;
const MAX_LOOKUP_LOTS = 200;
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;
const MAX_QUERY_LEN = 64;
const MAX_BODY_BYTES = 64 * 1024;

export const API_META = {
  project: "Open Gyeongseong Map (오픈경성맵 · オープン京城マップ)",
  version: "1.4.0",
  edition: "1.3.7",
  site: "https://gyeongseong.seohosung.com",
  repository: "https://github.com/hosungseo/open-gyeongseong-map",
  license: "MIT (code); KOGL Type 1 / NDL Public Domain / ODbL 1.0 (data)",
  crs: {
    storage: "EPSG:4326 (OGC:CRS84)",
    metric: "WGS84 ellipsoid geodesic",
    pyeong_m2: "400/121",
  },
  sources: {
    ledger_1912: "National Archives of Korea (국가기록원), 1912 Land Survey Ledger & 1:600 Cadastral Sheets (KOGL Type 1)",
    price_1913: "Shinsen Keijo Annai (1913), National Diet Library of Japan Digital Collections (Public Domain)",
    facilities_1927: "Keijo Urban Planning Survey (1927), National Diet Library of Japan Digital Collections (Public Domain)",
    seoul_2026: "Seoul Open Data Plaza & MOLIT (2026-01-01 official land prices, building registry main buildings, 2025-2026 trades, parks & culture venues; anonymous aggregates only)",
  },
  disclaimer:
    "AI-cross-checked readings from historical scans prior to full human verification. Records reflect 1912 (and 1913/1927 companion data) only and are unrelated to present-day owners.",
};

const BASE = 0xac00;
const Y_VOWELS = new Set([2, 3, 6, 7, 12, 17, 20]);

function foldSound(s) {
  let out = "";
  for (const ch of String(s ?? "")) {
    const c = ch.charCodeAt(0) - BASE;
    if (c < 0 || c > 11171) {
      if (ch !== " ") out += ch;
      continue;
    }
    const a = Math.floor(c / 588);
    const y = Y_VOWELS.has(Math.floor((c % 588) / 28));
    out += String.fromCharCode(BASE + ((a === 5 || a === 2) && y ? 11 : a === 5 ? 2 : a) * 588 + (c % 588));
  }
  return out;
}

function foldHanja(s, variants) {
  let out = "";
  for (const c of String(s ?? "").normalize("NFKC")) {
    if (c === " ") continue;
    out += variants[c] ?? c;
  }
  return out;
}

function resolvePaths() {
  const candidates = [
    // Deployed Vercel bundle ($SITE/)
    { data: join(process.cwd(), "data"), lib: join(HERE, "_lib") },
    { data: resolve(HERE, "..", "data"), lib: join(HERE, "_lib") },
    // Repository / open-source export (web-dong/)
    { data: resolve(HERE, "..", "public", "data"), lib: resolve(HERE, "..", "src", "lib") },
    { data: join(process.cwd(), "public", "data"), lib: join(process.cwd(), "src", "lib") },
  ];
  for (const c of candidates) {
    if (existsSync(join(c.data, "view.json")) && existsSync(join(c.data, "parcels.json"))) {
      return c;
    }
  }
  throw new Error("Open Gyeongseong Map data files not found");
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

let cached = null;
function loadStore() {
  if (cached) return cached;
  const paths = resolvePaths();
  const view = readJson(join(paths.data, "view.json"));
  const parcels = readJson(join(paths.data, "parcels.json"));
  const price = existsSync(join(paths.lib, "price1913.json")) ? readJson(join(paths.lib, "price1913.json")) : {};
  const facilities = existsSync(join(paths.lib, "facilities1927.json")) ? readJson(join(paths.lib, "facilities1927.json")) : {};
  const errata = existsSync(join(paths.lib, "errata.json")) ? readJson(join(paths.lib, "errata.json")) : [];

  const rows = rowsOfParcels(parcels);
  const variants = parcels.variants ?? {};
  const lotCache = new Map();
  const loadLots = (eid) => {
    if (!/^\d{10}$/.test(eid)) throw new Error(`invalid eid: ${eid}`);
    if (!lotCache.has(eid)) {
      lotCache.set(eid, readJson(join(paths.data, "lots", `${eid}.json`)));
    }
    return lotCache.get(eid);
  };

  const errataById = new Map();
  const errataByEid = new Map();
  for (const e of errata) {
    const idList = errataById.get(e.id) ?? [];
    idList.push(e);
    errataById.set(e.id, idList);
    const eidList = errataByEid.get(e.eid) ?? [];
    eidList.push(e);
    errataByEid.set(e.eid, eidList);
  }

  const dongByEid = new Map(view.dongs.map((d) => [d.eid, d]));
  const dongIndex = view.dongs.map((d, i) => ({
    i,
    eid: d.eid,
    dong: d.dong,
    hanja: d.hanja,
    foldDong: foldHanja(d.dong, variants),
    foldHanja: foldHanja(d.hanja, variants).replace(/[1-7](?=丁)/g, (x) => "一二三四五六七"[Number(x) - 1]).replaceAll("太平", "大平"),
  }));

  const searchRows = rows.map((r, id) => {
    const d = view.dongs[r[0]];
    const cls = parcels.classes[r[7]];
    return {
      id,
      eid: d.eid,
      dong: d.dong,
      hanja: d.hanja,
      bu: d.bu,
      jibun: r[1],
      jimok: r[2],
      pyeong: r[3],
      name: r[4],
      sound: r[5],
      cls,
      group: GROUP_OF[cls],
      shared: r[8] === 1,
      page: parcels.pages[r[9]]?.[1] ?? null,
      marks: (r[12] ?? []).map((m) => parcels.marks[m]),
      foldName: foldHanja(r[4], variants),
      foldSound: foldSound(r[5]),
    };
  });

  const lookup = createLookup({ view, parcels, loadLots, price, facilities });
  cached = { view, parcels, rows, variants, price, facilities, errata, errataById, errataByEid, dongByEid, dongIndex, searchRows, lookup, loadLots };
  return cached;
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function formatErrata(list) {
  return (list ?? []).map((e) => ({
    id: e.id,
    dong: e.dong,
    jibun: e.jibun,
    field: e.field,
    previous_value: e.prev,
    verified_value: e.next,
    contributor: `@${e.by}`,
    profile_url: `https://github.com/${e.by}`,
    issue: e.issue,
    issue_url: e.url,
  }));
}

function enrichLot(store, lot) {
  if (!lot) return null;
  const r = store.searchRows[lot.row];
  const recordId = `${lot.eid}-${lot.row}`;
  const credits = formatErrata(store.errataById.get(recordId));
  return {
    id: recordId,
    eid: lot.eid,
    dong: lot.dong,
    hanja: lot.hanja,
    jibun: lot.jibun,
    jimok: lot.jimok,
    pyeong: lot.pyeong,
    owner_name: r.name,
    owner_sound: r.sound,
    owner_class: r.cls,
    owner_group: r.group,
    shared: r.shared,
    marks: r.marks,
    page: r.page,
    estimated: lot.estimated,
    ...(credits.length ? { errata: credits } : {}),
  };
}

function parseFiniteNumber(raw, name, { min, max }) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    throw new ApiError(400, `Missing required parameter: ${name}`);
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new ApiError(400, `Invalid numeric parameter: ${name}`);
  if (n < min || n > max) throw new ApiError(400, `Parameter ${name} must be between ${min} and ${max}`);
  return n;
}

function parseLimit(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return DEFAULT_LIMIT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > MAX_LIMIT) {
    throw new ApiError(400, `Parameter limit must be an integer between 1 and ${MAX_LIMIT}`);
  }
  return n;
}

export async function runLookup({ lat, lng, radius }) {
  const latN = parseFiniteNumber(lat, "lat", { min: -90, max: 90 });
  const lngN = parseFiniteNumber(lng, "lng", { min: -180, max: 180 });
  const radN =
    radius === undefined || radius === null || String(radius).trim() === ""
      ? 100
      : parseFiniteNumber(radius, "radius", { min: 0, max: MAX_RADIUS });

  const store = loadStore();
  const res = await store.lookup.lookupByLatLng(latN, lngN, { radius: radN });
  const totalLots = res.lots.length;
  const truncated = totalLots > MAX_LOOKUP_LOTS;
  const lots = (truncated ? res.lots.slice(0, MAX_LOOKUP_LOTS) : res.lots).map((l) => enrichLot(store, l));
  return {
    position: res.position,
    radius_m: radN,
    max_radius_m: MAX_RADIUS,
    dong: res.dong,
    lot: enrichLot(store, res.lot),
    lots_total: totalLots,
    lots_truncated: truncated,
    lots,
    dongs: res.dongs,
    meta: API_META,
  };
}

export function runSearch({ q, limit, dong, jibun }) {
  const rawQ = String(q ?? "").trim();
  if (!rawQ) throw new ApiError(400, "Missing required parameter: q");
  if (rawQ.length > MAX_QUERY_LEN) throw new ApiError(400, `Parameter q must be at most ${MAX_QUERY_LEN} characters`);
  const lim = parseLimit(limit);

  const store = loadStore();
  const h = foldHanja(rawQ, store.variants);
  const s = foldSound(rawQ);
  const cleanJibun = String(jibun ?? "").trim().replace(/(번지|番地)$/, "");
  const cleanDong = String(dong ?? "").trim();
  const hDong = cleanDong ? foldHanja(cleanDong, store.variants).replace(/[1-7](?=丁)/g, (x) => "一二三四五六七"[Number(x) - 1]).replaceAll("太平", "大平") : "";

  const dongMatchSet = new Set();
  for (const d of store.dongIndex) {
    if (d.eid === rawQ || d.dong.includes(rawQ) || d.foldDong.includes(h) || d.foldHanja.includes(h)) {
      dongMatchSet.add(d.eid);
    }
  }
  const dongFilterSet = hDong
    ? new Set(
        store.dongIndex
          .filter((d) => d.eid === cleanDong || d.dong.includes(cleanDong) || d.foldHanja.includes(hDong))
          .map((d) => d.eid),
      )
    : null;

  // Support "봉래정4정목 137" compound queries naturally.
  const compound = rawQ.match(/^(.+?)\s+(\d+(?:-\d+)?)(?:번지|番地)?$/);
  const cDong = compound ? foldHanja(compound[1], store.variants).replace(/[1-7](?=丁)/g, (x) => "一二三四五六七"[Number(x) - 1]).replaceAll("太平", "大平") : "";
  const cLot = compound ? compound[2] : "";
  const compoundDongs = compound
    ? new Set(store.dongIndex.filter((d) => d.dong.includes(compound[1]) || d.foldHanja.includes(cDong)).map((d) => d.eid))
    : null;

  const isLotToken = /^\d+(?:-\d+)?(?:번지|番地)?$/.test(rawQ);
  const qLot = isLotToken ? rawQ.replace(/(번지|番地)$/, "") : "";

  const exactOwner = [];
  const other = [];
  for (const r of store.searchRows) {
    if (dongFilterSet && !dongFilterSet.has(r.eid)) continue;
    if (cleanJibun && !(r.jibun === cleanJibun || r.jibun.startsWith(`${cleanJibun}-`))) continue;

    let matched = false;
    if (compoundDongs && compoundDongs.size > 0 && compoundDongs.has(r.eid) && (r.jibun === cLot || r.jibun.startsWith(`${cLot}-`))) {
      matched = true;
    } else if (dongMatchSet.has(r.eid)) {
      matched = true;
    } else if (qLot && (r.jibun === qLot || r.jibun.startsWith(`${qLot}-`))) {
      matched = true;
    } else if ((h && r.foldName.includes(h)) || (s && r.foldSound.includes(s))) {
      matched = true;
    }

    if (!matched) continue;
    const isExact = (h && r.foldName === h) || (s && r.foldSound === s) || (compound && matched && r.jibun === cLot);
    if (isExact) exactOwner.push(r);
    else other.push(r);
  }

  const all = [...exactOwner, ...other];
  const slice = all.slice(0, lim).map((r) => {
    const id = `${r.eid}-${r.id}`;
    const credits = formatErrata(store.errataById.get(id));
    return {
      id,
      eid: r.eid,
      dong: r.dong,
      hanja: r.hanja,
      bu: r.bu,
      jibun: r.jibun,
      jimok: r.jimok,
      pyeong: r.pyeong,
      owner_name: r.name,
      owner_sound: r.sound,
      owner_class: r.cls,
      owner_group: r.group,
      shared: r.shared,
      marks: r.marks,
      page: r.page,
      ...(credits.length ? { errata: credits } : {}),
    };
  });

  return {
    query: rawQ,
    limit: lim,
    max_limit: MAX_LIMIT,
    total: all.length,
    truncated: all.length > lim,
    results: slice,
    meta: API_META,
  };
}

export function runDong({ id, name }) {
  const cleanId = String(id ?? "").trim();
  const cleanName = String(name ?? "").trim();
  if (!cleanId && !cleanName) {
    throw new ApiError(400, "Missing required parameter: id (10-digit dong eid) or name");
  }
  const store = loadStore();
  let d = null;
  if (cleanId) {
    if (!/^\d{10}$/.test(cleanId)) throw new ApiError(400, "Parameter id must be a 10-digit dong identifier");
    d = store.dongByEid.get(cleanId) ?? null;
  } else {
    const h = foldHanja(cleanName, store.variants).replace(/[1-7](?=丁)/g, (x) => "一二三四五六七"[Number(x) - 1]).replaceAll("太平", "大平");
    const hit =
      store.dongIndex.find((x) => x.dong === cleanName || x.hanja === cleanName || x.foldHanja === h) ??
      store.dongIndex.find((x) => x.dong.includes(cleanName) || x.foldHanja.includes(h));
    d = hit ? store.dongByEid.get(hit.eid) ?? null : null;
  }
  if (!d) throw new ApiError(404, `Neighbourhood not found: ${cleanId || cleanName}`);

  const stage = store.view.lots[d.eid];
  const lotFile = stage ? unpackLotFile(store.loadLots(d.eid)) : null;
  const doubtArea = lotFile ? uniqueDoubtArea(lotFile.doubt) : null;
  const p = store.price[d.eid];
  const facs = (store.facilities[d.eid] ?? []).map(([kind, facName, address, page]) => ({
    kind,
    name: facName,
    address,
    page,
  }));
  const ownershipGroups = Object.entries(d.groups)
    .map(([group, v]) => ({ group, ...v }))
    .sort((a, b) => b.area_pyeong - a.area_pyeong);

  return {
    dong: {
      eid: d.eid,
      dong: d.dong,
      hanja: d.hanja,
      bu: d.bu,
      book_mngno: d.book_mngno,
      parcels: d.parcels,
      area_pyeong: d.area_pyeong,
      area_unread: d.area_unread,
      co_owned: d.co_owned,
      ledger_total: d.ledger_total,
    },
    lot_stages: stage
      ? {
          confirmed: stage.n,
          estimated: stage.doubt,
          placed: stage.placed,
          list_only: stage.list,
          blank: stage.blank,
        }
      : null,
    doubt_area_summary: doubtArea,
    ownership_groups: ownershipGroups,
    classes: d.classes,
    jimok: d.jimok,
    price1913: p ? { yen_per_pyeong: p[0], printed_name: p[2], page: p[1] } : null,
    facilities1927: facs,
    errata: formatErrata(store.errataByEid.get(d.eid)),
    meta: API_META,
  };
}

export function runContributors() {
  const store = loadStore();
  const byUser = new Map();
  for (const e of store.errata) {
    const list = byUser.get(e.by) ?? [];
    list.push(e);
    byUser.set(e.by, list);
  }
  const contributors = [...byUser.entries()]
    .map(([handle, items]) => ({
      handle: `@${handle}`,
      profile_url: `https://github.com/${handle}`,
      count: items.length,
      issues: items.map((x) => x.issue).filter((x) => x !== null),
    }))
    .sort((a, b) => b.count - a.count || a.handle.localeCompare(b.handle));

  return {
    source: "https://github.com/hosungseo/open-gyeongseong-map/blob/main/errata.csv",
    total_contributors: contributors.length,
    total_entries: store.errata.length,
    contributors,
    entries: formatErrata(store.errata),
    meta: API_META,
  };
}

export const MCP_TOOLS = [
  {
    name: "lookup_by_latlng",
    description:
      "Look up the 1912 Gyeongseong neighbourhood, parcel (if any), nearby parcels within a WGS84 geodesic radius (0-500 m), 1913 land price, and 1927 facilities at a latitude/longitude coordinate.",
    inputSchema: {
      type: "object",
      properties: {
        lat: { type: "number", description: "WGS84 latitude (e.g. 37.5796)" },
        lng: { type: "number", description: "WGS84 longitude (e.g. 126.9849)" },
        radius: { type: "number", description: "Search radius in metres (0-500, default 100)", minimum: 0, maximum: 500 },
      },
      required: ["lat", "lng"],
      additionalProperties: false,
    },
  },
  {
    name: "search_lots",
    description:
      "Search 33,456 lots of the 1912 Gyeongseong Land Survey Ledger by neighbourhood name (Korean/Hanja), lot number (jibun), or owner name (Hangul/Hanja, including variant forms).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (e.g. 동양척식, 봉래정4정목 137, 嘉會洞)" },
        limit: { type: "integer", description: "Maximum number of results to return (1-50, default 20)", minimum: 1, maximum: 50 },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "get_dong_summary",
    description:
      "Get ownership summary, parcel counts, land categories, 1913 land price, 1927 facilities, and accepted contributor errata for a 1912 Gyeongseong neighbourhood.",
    inputSchema: {
      type: "object",
      properties: {
        dong_id: { type: "string", description: "10-digit neighbourhood ledger ID (e.g. 0014115998)" },
        dong_name: { type: "string", description: "Neighbourhood name in Korean or Hanja (e.g. 봉래정4정목, 蓬萊町四丁目)" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_contributors",
    description:
      "List accepted community contributors and lot-level scan verification errata synced from errata.csv.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

const SUPPORTED_PROTOCOLS = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);

export async function handleMcpRpc(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return { status: 400, body: { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } } };
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const id = msg.id ?? null;

  // Notifications have no id and receive 202 Accepted with no body.
  if (!hasId || msg.method.startsWith("notifications/")) {
    return { status: 202, body: null };
  }

  if (msg.method === "initialize") {
    const asked = msg.params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOLS.has(asked) ? asked : "2025-03-26";
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: "open-gyeongseong-map", version: "1.0.0" },
        },
      },
    };
  }

  if (msg.method === "ping") {
    return { status: 200, body: { jsonrpc: "2.0", id, result: {} } };
  }

  if (msg.method === "tools/list") {
    return { status: 200, body: { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } } };
  }

  if (msg.method === "tools/call") {
    const name = msg.params?.name;
    const args = msg.params?.arguments ?? {};
    if (!name || typeof name !== "string") {
      return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing tool name" } } };
    }
    try {
      let data;
      if (name === "lookup_by_latlng") {
        data = await runLookup({ lat: args.lat, lng: args.lng, radius: args.radius });
      } else if (name === "search_lots") {
        data = runSearch({ q: args.query, limit: args.limit });
      } else if (name === "get_dong_summary") {
        data = runDong({ id: args.dong_id, name: args.dong_name });
      } else if (name === "list_contributors") {
        data = runContributors();
      } else {
        return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${name}` } } };
      }
      return {
        status: 200,
        body: {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
            isError: false,
          },
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        status: 200,
        body: {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify({ error: message, meta: API_META }, null, 2) }],
            isError: true,
          },
        },
      };
    }
  }

  return { status: 200, body: { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${msg.method}` } } };
}

export function setCors(res, methods) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
}

export function sendJson(res, status, payload, cache = false) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache ? "public, s-maxage=3600, stale-while-revalidate=86400" : "no-store");
  res.end(JSON.stringify(payload));
}

export function getQuery(req) {
  const u = new URL(req.url || "/", "http://api.local");
  return Object.fromEntries(u.searchParams.entries());
}

export function makeGetHandler(fn) {
  return async function handler(req, res) {
    setCors(res, "GET, OPTIONS");
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET, OPTIONS");
      sendJson(res, 405, { error: "Method not allowed. Use GET.", meta: API_META });
      return;
    }
    try {
      const q = { ...getQuery(req), ...(req.query && typeof req.query === "object" ? req.query : null) };
      const data = await fn(q);
      sendJson(res, 200, data, true);
    } catch (err) {
      if (err instanceof ApiError) {
        sendJson(res, err.status, { error: err.message, meta: API_META });
      } else {
        sendJson(res, 500, { error: "Internal server error", meta: API_META });
      }
    }
  };
}

export async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body);
    return JSON.parse(raw);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > MAX_BODY_BYTES) throw new ApiError(413, "Request body too large");
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) throw new ApiError(400, "Empty JSON body");
  return JSON.parse(text);
}
