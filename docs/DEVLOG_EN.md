# Putting a 1912 land ledger on a map: what AI reading got wrong, and what caught it

[Open Gyeongseong Map](https://gyeongseong.seohosung.com/?lang=en) shows who was entered as owner of each lot in Gyeongseong (today's Seoul) in the 1912 Land Survey Ledger. It is a non-profit personal experiment. All values were read by AI and have not been checked by a person.

The input: ledger page scans of 186 neighbourhoods (1,474 spreads, 2,948 half-pages) and 1,058 cadastral sheets collected from the National Archives of Korea. The output: 33,456 lots. The first full reading pass took about 15 hours. Making it trustworthy enough to show took the rest of the work.

## 1. A comma worth 4,000 pyeong

The ledger writes areas in Chinese numerals and puts a mark (、) after the thousands. One area, 二、五二六 (2,526 pyeong), was read as 6,526: the leading 二 plus the comma looked like 六. Another 2,519 became 6,519.

We enlarged all 31 areas with a 6 in the thousands or ten-thousands place: 28 were right and 3 wrong, 2 of them because of the comma.

The same lot then taught a second lesson. A pass that tried to make the neighbourhood total come out “fixed” it to 3,526. At 4× zoom it was two strokes and a comma, and the area measured on the cadastral sheet was about 2,520. **A reader that knows the expected total will bend the digits toward it.**

## 2. Blind cross-reading

- Three different AI models read the ledger separately (2,948, 2,948 and 2,803 half-pages). Of 27,405 rows compared, the owner name was identical in all three for 17,061 (62.26%).
- For areas, we cut out 11,666 cells, shuffled them across neighbourhoods and had two AIs read them. Neither was told the current value, the neighbourhood, the total, the area measured on the map, or the other's answer.
- 39 cells were corrected. 147 where the readings split kept their value and are shown as “area uncertain”.
- Neighbourhoods whose sum matches the ledger's own total went from 125 to 143 of the 177 that have a total.
- One model habitually merged two separate strokes into one digit (一一九 as 29), so it was left out of the deciding reads.
- The reading instruction says not to fill a blank from the sequence of neighbouring numbers. Write null instead.

Agreement between AIs is not truth. That is why the site says “AI-matched”, never “verified”.

## 3. The lots that ran off the frame

645 outlines had a side with no line. 615 of them sat where two sheets join. The original sheets draw a lot in full, out into the margin beyond the ruled frame, and leave it off the neighbouring sheet. We had been cropping every image at the frame.

## 4. Flat map, round Earth

The drawing plane is a local flat projection in metres (x = (lng − 126.98) × 88245.08, y = (37.56 − lat) × 110990), shared by the SVG lots and the raster tiles. Against the WGS84 ellipsoid it is short by 0.12% east–west at the origin, about 9 m across a 7 km city, and 0.13% in total area. Fine for drawing, not for measuring: distances and geometric areas in `lookup.mjs` are computed on the ellipsoid (Vincenty inverse and an authalic area). Ownership shares still add up the areas printed in the ledger, not polygon geometry.

Aligning sheets to today's map has its own traps: of 376 sheets re-measured, 241 moved by more than 1 m; one with a misread sheet number was 838 m away; 8 had been scanned upside down.

## 5. No tiles, no server

- Neighbourhood shapes are written as relative SVG paths at 0.1 m: the file for all 186 went from about 1.2 MB to 835 KB raw, roughly 189 KB gzipped.
- Lots are one file per neighbourhood, loaded when opened: median about 6 KB gzipped, about 1.7 MB for all 186 together.
- PMTiles would have put MapLibre into the first screen and cost more than the whole city's vectors, so the 2D map is plain SVG. MapLibre loads only for the 3D view.
- No third-party requests. Visits are counted by Vercel Web Analytics served from the same origin.

## 6. What is still wrong

Of 33,456 lots, 25,858 (77.3%) are AI-matched to a position; 5,120 are estimates, 663 uncertain and 1,815 not drawn. 148 rows were originally marked unread; after a strict blind second-pass cross-check between two AIs (49 overrides: 12 exact-match names including 4 metal-radical characters, 34 missing lot numbers marked `欠番` / `missing lot no.`, 1 struck-out row, and 2 column-highlight fixes) plus 2 reader-verified corrections (`洪興乭`, `朴羲敬`), **99 rows (0.30%)** remain unread. Sheet positions can be off by tens of metres. If you can read 1912 handwriting, [errata.csv](https://github.com/hosungseo/open-gyeongseong-map/blob/main/errata.csv) is waiting.

Code (MIT) and data: https://github.com/hosungseo/open-gyeongseong-map
