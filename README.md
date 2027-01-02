<div align="center">

# Open Gyeongseong Map

<p><strong>English</strong> · <a href="README_KO.md">한국어</a> · <a href="README_JA.md">日本語</a></p>

<p><strong>Who owned the land of Seoul in 1912? Read it lot by lot, on the map.</strong></p>

<p><a href="https://gyeongseong.seohosung.com/?lang=en"><strong>Live demo → gyeongseong.seohosung.com</strong></a></p>

<a href="https://gyeongseong.seohosung.com/?lang=en"><img src="assets/hero_demo_en.webp" alt="15-second tour: the 1912 map of Gyeongseong, one lot in Jeong-dong with its ledger page, four periods side by side, and 1913 land prices in 3D" width="100%"></a>

</div>

Gyeongseong was the name of Seoul under Japanese rule. This map puts the 1912 Land Survey Ledger (土地調査簿) onto the cadastral sheets of the same survey: **33,456 lots in 186 neighbourhoods**.

> **Read this first.** A non-profit personal experiment, not a government service. Every value was **read from page scans by AI and has not been checked by a person**. These are records of 1912 and say nothing about present owners. Nothing is bought or sold here.

## Why It's Fun to Explore

- **Stand on a palace-side lot and move through time.** One lot in Jeong-dong, 20,282 pyeong, entered under the Yi Royal Household Office, laid on maps of 1907, 1912, 1936 and today. → [Open the four-period view](https://gyeongseong.seohosung.com/?lang=en#dong=0014115846&lot=5&cmp=1)
- **One neighbourhood changes the whole picture.** State land is the largest group by area (41.4%), and more than half of it lies in Hangang-tong, a neighbourhood of only 16 lots and 1.44 million pyeong. → [Hangang-tong](https://gyeongseong.seohosung.com/?lang=en#dong=0014115512), then switch “Leave out Hangang-tong” on the first screen.
- **Two main streets, two different towns.** In Jongno 4-jeongmok 182 of 192 lots are under Korean individuals' names ([see](https://gyeongseong.seohosung.com/?lang=en#dong=0014115662)); in Bon-jeong 2-jeongmok 104 of 110 are under Japanese individuals' names ([see](https://gyeongseong.seohosung.com/?lang=en#dong=0014116234)). Groups are estimated from names and addresses.
- **What did a pyeong cost?** Street-front prices printed in 1913 for 110 neighbourhoods, standing up in 3D. → [3D view](https://gyeongseong.seohosung.com/?lang=en#page=3d&m=price&v=jongno)
- **Can you find it today?** A five-question blind map quiz. → [Quiz](https://gyeongseong.seohosung.com/?lang=en#page=quiz)

## Features

- Lot-level map coloured by owner group, with colour and a letter for each group
- Search by owner name, lot number or neighbourhood, including today's place names
- The position of each entry on its ledger page
- Four periods side by side: 1907, 1912, 1936, today
- Draw an area and get its 1912 figures (WGS84 geodesic distance and area)
- 3D view of 1913 prices and 1912 ownership shares
- **Multi-era switcher (`v1.4.0`, lazy-loaded, 53.5 KiB gzip total)**: One-line **`1912 | 1927 | 1936 | 1950 Suburbs | 2026`** tab switcher (`?era=`):
  - **1927**: 186-dong 1925 population density, 1913 land prices, 1912→1927 V-World moves (`4,298`), 89 facilities filter, 1914–1925 benchmark chart, and 35 notices.
  - **1936**: Old Gyeongseong (186 dongs) vs 9 annexed zones (`3.7×` expansion; `siheung_north 5.37×` vs `yeongdeungpo 1.94×`, `ttukdo*`), linked to the **1936 City Plan overlay**, V-World 1928–1945 (`34,428` moves), 12 notices, and 8 road grades.
  - **1950 Suburbs**: Anonymous **dong/ri aggregate-only** cards (Sangam, Galhyeon, Bukgajwa, Eonju 7-ri, Seocho, Banpo; `0` personal names, `0` individual parcel rows) + V-World **1982 / 1986 / 1988 Yeongdong readjustment 3-wave chart**.
  - **2026** (`12.2 KiB` gzip): 1913→2026 dong-level official land price choropleth (`205,911` valid parcels, `114,953` main buildings; **Spearman ρ = 0.6918**, 1:1 clean excl. Changsin **0.7197**), **4 historic land-price cliffs** (`Jongno 3–Bongik 12.5×→3.14×`, `Jongno 4–5 11.43×→1.29×`, `Gwanghwamun–Samcheong 26.67×→3.93×`, `Chungmuro 1–Hoehyeon 3 5.33×→9.44×`), **113-year owner-group Dong-FE OLS** (private gaps vanish; State `-33.2%` strict / Yi Royal Household `-48.0%` all 1:1), 5-district summary, **28 mapped parks**, **503 cultural venues**, **31,390 trades**, and 15 oldest registry buildings (Seoul Open Data Plaza · MOLIT 2026, `0` personal names).
- **Seoul History Archive historical map overlays (`v1.3.0`, KOGL Type 1, lazy-loaded)**: Toggleable overlays for **1936 City Plan** (`서3156`, 774 KB, affine WGS84 RMS 89.8 m), **1940 Cadastral Detail** (`서13211`, 628 KB, RMS 23.5 m), and **1946 Lot Division Map** (`서11450`, 622 KB, RMS 27.9 m) with an opacity slider (default 65%, 0–100%).
- **Seoul 133-Year Land Chronicle (`v1.2.0` / `v1.2.1`, lazy-loaded)**: 172 official gazette & sillok notices (1896–1983) with 16 notice-to-execution lags, 1914–1925 NDL sale prices/rents/yields (9 benchmarks) and 1923/1925 population density (197 rows), a **Fate & Population** tab inside each neighbourhood panel (186 dongs × V-World 114-year parcel transitions + **NIKH HGIS 1914·1936·1943 boundary changes**), **5 curated stories (30 steps)**, **6 landmark timelines** with RELJIBN lineage highlights (99.99% join rate), **184 Seoul Future Heritage sites** (`8.5 KB` gzip), and **NIKH modern-geography symbols (169) & 1935 rail lines (4 stations)** (`9.6 KB` gzip).
- **5 thematic walking tours (25 stops)** with 2-line historical commentary in Korean, Japanese and English (Jeong-dong legations, Bonjeong 2-jeongmok, state vs. royal palaces, Oriental Development Co. holdings, and 1913 land-price TOP 10)
- Short cited notes from books of 1913–1938, and a 1927 list of offices and facilities (**89/93 matched across 51 neighbourhoods** after v1.1 address normalization; Ichon-dong `pair302` shared outline deduplicated via `uniqueDoubtArea`)
- Korean, Japanese and English

## How sure is it?

| Lots | Meaning |
|---|---|
| 29,084 (86.9%, 87.1% excl. 64 missing lot nos.) | **AI-matched**: ledger entry and cadastral lot agree between AI readings (`v1.3.0`) |
| 1,958 | Estimated position, drawn pale and slanted |
| 619 | Position uncertain |
| 1,795 | In the ledger list only, not drawn |

- “AI-matched” is not “verified”. Nobody has checked these by hand.
- Pure missing-lot rows (`결번` / `欠番`, 64 rows: Namdaemun-tong 3-jeongmok 63, Sung 3-dong 1) are reported alongside the raw 33,456 ledger count so both denominators stay transparent (33,392 valid rows; **87.1%** lot-matched, **93.2%** of printed ledger area).
- **v1.3.0** promoted Wave 3 (`+146` lots, `+80,956` pyeong) and Wave 4 (`+269` lots, `+95,488` pyeong) — **`+415` lots total**, `0.0 m²` neighbor overlap, `28,669 → 29,084` (**87.10%** valid / **93.17%** area) — and added 3 lazy-loaded KOGL Type 1 historical map overlays from the Seoul History Archive (1936 · 1940 · 1946) with an opacity slider (default 65%).
- **v1.2.1** added Wave 2 (`+584` net zero-overlap lots, `28,085 → 28,669`, breaking **90.5%** of ledger area; Namdaemun-tong 1-jeongmok lot 6 held to avoid swallowing tiny lot 5), restored 31 unanimous `gs99` unread owner names (`99 → 68` rows, `0.20%`), and added lazy-loaded overlays for **Seoul Future Heritage (184 sites)** and **NIKH HGIS (169 modern-geo symbols, 1935 rail lines / 4 stations, and 1914·1936·1943 admin boundary changes across 179 dongs)**.
- **v1.1.1** fixed the `BJCA000404` (+200 m N) misregistration, extended Namdaemun-tong 1-jeongmok 55 m south along real 1:600 vertices, applied the exact mathematical `±0.5 pyeong` ledger integer rounding gate (zero polygon distortion), and promoted 2,227 zero-overlap lots (`25,858 → 28,085`).
- After the blind second-pass cross-check (49 overrides), 31 unanimous `gs99` restorations, and 2 reader-verified corrections from [`errata.csv`](errata.csv) (`洪興乭`, `朴羲敬`), **68 rows (0.20%)** remain unread (down from 148).
- Sheet positions can be off by tens of metres.
- Owner groups (Korean or Japanese individuals) are estimates from names and addresses.
- Read the engineering write-up: [DEVLOG_EN.md](docs/DEVLOG_EN.md) · [DEVLOG_JA.md](docs/DEVLOG_JA.md).

## Use the data (REST API, MCP & ES module)

Public read-only endpoints on `https://gyeongseong.seohosung.com` (CORS enabled, no API key; every response includes provenance metadata and AI-reading disclaimer):

```sh
# Coordinate lookup (radius 0–500 m, WGS84 geodesic)
curl "https://gyeongseong.seohosung.com/api/lookup?lat=37.5796&lng=126.9849&radius=100"

# Search lots by owner, dong, or lot number (limit 1–50)
curl "https://gyeongseong.seohosung.com/api/search?q=%EB%8F%99%EC%96%91%EC%B2%99%EC%8B%9D&limit=20"

# Neighbourhood summary + 1913 price + 1927 facilities + errata
curl "https://gyeongseong.seohosung.com/api/dong?id=0014115998"
```

**Remote MCP (Streamable HTTP JSON-RPC 2.0):** `https://gyeongseong.seohosung.com/api/mcp`
Tools: `lookup_by_latlng`, `search_lots`, `get_dong_summary`, `list_contributors`.

`web-dong/src/lib/lookup.mjs` is also a plain ES module with no UI dependencies:

```js
import { createLookup } from "./web-dong/src/lib/lookup.mjs";

const get = (p) => fetch(`https://gyeongseong.seohosung.com/data/${p}`).then((r) => r.json());
const lookup = createLookup({
  view: await get("view.json"),
  parcels: await get("parcels.json"),
  loadLots: (eid) => get(`lots/${eid}.json`),
});
console.log(await lookup.lookupByLatLng(37.5796, 126.9849, { radius: 100 }));
```

## Run it

```sh
cd web-dong && pnpm install && pnpm dev   # http://127.0.0.1:4994
```

Original ledger and cadastral scans are not in this repository.

## Sources

| Material | Holder | Terms |
|---|---|---|
| Land Survey Ledger and cadastral sheets (1912) | National Archives of Korea (국가기록원) | [KOGL Type 1 (공공누리 제1유형)](https://www.archives.go.kr/next/neworgan/copyrightProtection.do) |
| 1907 and 1936 maps | Seoul Museum of History | KOGL Type 1 |
| Today's map and place names | © OpenStreetMap contributors | ODbL |
| 1913 land prices: 『新撰京城案内』 | National Diet Library, Japan ([pid 950750](https://dl.ndl.go.jp/pid/950750)) | Public domain |
| Period accounts and the 1927 list | National Diet Library, Japan | Public domain |

## Licence and provenance

Code is [MIT](LICENSE). Data and fonts follow [DATA-LICENSE.md](DATA-LICENSE.md). Coordinate systems, sources, checksums and limitations of each layer are in [DATA-PROVENANCE.json](DATA-PROVENANCE.json).

## Contributors

Thanks to everyone who checks original scans and reports corrections — even a single character matters. Accepted entries in [`errata.csv`](errata.csv) automatically appear on both the lot card and the **Contributors & errata** list on the website (text links only, no external avatar requests).

- **[@Whitedove123](https://github.com/Whitedove123)** — 3 verified scan reports:
  - [Issue #1](https://github.com/hosungseo/open-gyeongseong-map/issues/1): Bongnaejeong 4-jeongmok 137 (`못 읽음` → `洪興乭`)
  - [Issue #2](https://github.com/hosungseo/open-gyeongseong-map/issues/2): Geumjeong 154 (`朴義못 읽음` → `朴羲敬`)
  - [Issue #3](https://github.com/hosungseo/open-gyeongseong-map/issues/3): Sampantong 365 (`崔福못 읽음` → `崔福鉉`, confirmed)

## Found a mistake?

Add one line, with its evidence, to [`errata.csv`](errata.csv) and send a pull request, or use “Report an error / add a source” on the site. See [CONTRIBUTING.md](CONTRIBUTING.md). AI help is fine if you opened the original yourself. Every accepted correction is credited automatically on the live lot card and the contributors list.
