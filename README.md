# 오픈경성맵 · オープン京城マップ · Open Gyeongseong Map

- 사이트 · サイト · Site: <https://open-gyeongseong-map.vercel.app> ([日本語](https://open-gyeongseong-map.vercel.app/?lang=ja) · [English](https://open-gyeongseong-map.vercel.app/?lang=en))
- GitHub: <https://github.com/hosungseo/open-gyeongseong-map>

1912년 토지조사부에 적힌 경성(지금의 서울) 땅 주인을 동마다 살펴보는 개인 실험 도구입니다. **정부 공식 서비스가 아니며, 땅을 사고파는 곳도 아닙니다.** 값은 AI가 읽었고 사람 확인 전입니다. 당시 기록이며 지금 소유자와 관계없습니다.

## 한국어

- 동·필지별 지도, 이름·지번 찾기, 장부 원문 자리 표시, 네 시기(1907·1912·1936·지금) 비교, 블라인드 지도 퀴즈, 화면 안 「오류 제보 / 사료 보강」 창구, 동별 1913년 평당 시가(110개 동), 지도에 영역을 그려 1912년 필지를 바로 집계, 3D 입체 지도(1913년 시가·1912년 소유 비중), 1913~1938년 원전 해설과 1927년 관공서·시설 목록(각 문장에 서명·연도·코마). 한국어·일본어(`?lang=ja`)·영어(`?lang=en`).
- 실행: `cd web-dong && pnpm install && pnpm dev` → <http://127.0.0.1:4994>. 정적 배포: `pnpm build` → `web-dong/out/`.
- **장부 원문 그림은 이 저장소에 없습니다.** 장부 창의 그림을 보려면 국가기록원 원문을 직접 받아 `web-dong/public/scans/`에 두어야 합니다.
- 자료를 만드는 작업 도구와 작업 기록은 들어 있지 않습니다. `web-dong/public/data/`는 완성된 결과입니다.
- 고치거나 보태실 것은 [CONTRIBUTING.md](CONTRIBUTING.md)를 먼저 읽어 주십시오.

## 日本語

1912年の土地調査簿に記載された京城（現在のソウル）の土地所有者を、洞・町ごとに見る個人の実験ツールです。**政府の公式サービスではなく、土地を売買する場所でもありません。** 値はAIが読み取ったもので、人による確認前です。当時の記録であり、現在の所有者とは関係ありません。

- 洞・町と土地ごとの地図、名前・地番の検索、帳簿の原本の位置表示、四つの時期の比較、地図あてクイズ、画面内の「誤りの報告 / 史料の追加」、洞・町ごとの1913年の坪当たり時価（110か所）、地図に範囲を描いて1912年の土地をすぐに集計、3D地図（1913年の時価・1912年の所有比率）、1913～1938年の原典解説と1927年の官公署・施設一覧（各文に書名・年・コマ）。韓国語・日本語（`?lang=ja`）・英語（`?lang=en`）。
- 実行：`cd web-dong && pnpm install && pnpm dev`。帳簿の原本画像はこのリポジトリに含まれません。
- 報告の前に [CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。

## English

A personal experiment that shows who owned land in Gyeongseong (today's Seoul) as written in the 1912 Land Survey Ledger, neighbourhood by neighbourhood. **It is not a government service and nothing is bought or sold here.** All values were read by AI and have not been checked by a person. They are historical records and say nothing about present owners.

- Lot-level map, search by name or lot number, position on the ledger page, a four-period comparison (1907, 1912, 1936, today), a blind map quiz, an in-screen “report an error / add a source” form, and 1913 land prices per pyeong for 110 neighbourhoods, figures for any area you draw on the map, a 3D view (1913 prices, 1912 ownership shares), and short notes from books of 1913–1938 with a 1927 list of offices and facilities (each with title, year and page frame). Korean, Japanese (`?lang=ja`) and English (`?lang=en`).
- Run: `cd web-dong && pnpm install && pnpm dev`. Ledger page images are not included.
- Read [CONTRIBUTING.md](CONTRIBUTING.md) before reporting.

## 원문 스캔 이미지 · 原本画像 · Scans

국가기록원의 토지조사부·지적원도 **원문 스캔 이미지는 이 저장소에 포함되어 있지 않습니다.** AI가 읽은 값과 필지 선만 있습니다. (1907·1936년 지도와 1914년 지도는 화면 비교용으로 줄여 만든 그림이 들어 있습니다.)
国家記録院の土地調査簿・地籍原図の**原本画像は含まれていません。**
The National Archives page scans of the ledgers and cadastral sheets are **not** included.

## 이 저장소는

작업 저장소의 git 이력을 옮기지 않고, 공개해도 되는 파일만 새로 담아 만듭니다.

## 위치로 조회하기 · Lookup by position

`web-dong/src/lib/lookup.mjs`는 화면과 무관한 순수 JavaScript 모듈입니다. 위경도를 넣으면 그 자리와 반경 안의 1912년 필지·동·1913년 시가·1927년 시설을 돌려줍니다.
It is a plain ES module without UI dependencies: give it a latitude and longitude and it returns the 1912 lots, neighbourhood, 1913 price and 1927 facilities at and around that point.

```js
import { createLookup } from "./web-dong/src/lib/lookup.mjs";
const site = "https://open-gyeongseong-map.vercel.app/data";
const get = (p) => fetch(`${site}/${p}`).then((r) => r.json());
const lookup = createLookup({ view: await get("view.json"), parcels: await get("parcels.json"), loadLots: (eid) => get(`lots/${eid}.json`) });
console.log(await lookup.lookupByLatLng(37.5796, 126.9849, { radius: 100 }));
```

1913년 시가와 1927년 시설은 `web-dong/src/lib/price1913.json`, `facilities1927.json`을 `price`, `facilities`로 함께 넘기면 담깁니다.
좌표는 지적원도를 맞춘 결과라 수십 m 어긋날 수 있습니다. Positions come from fitted 1912 sheets and may be off by tens of metres.

## 라이선스 · ライセンス · License

코드는 [MIT](LICENSE)입니다. 자료와 글꼴은 [DATA-LICENSE.md](DATA-LICENSE.md)를 따릅니다. 각 데이터층의 좌표계·원출처·이용조건·SHA-256·한계는 [DATA-PROVENANCE.json](DATA-PROVENANCE.json)에 정리했습니다.
コードは MIT、データとフォントは DATA-LICENSE.md に従います。各レイヤーの座標系・出典・SHA-256・制約は DATA-PROVENANCE.json にまとめています。
Code is MIT; data and fonts follow DATA-LICENSE.md. Layer CRS, sources, SHA-256 digests and limitations are recorded in [DATA-PROVENANCE.json](DATA-PROVENANCE.json).

## 출처 · 出典 · Sources

| 자료 | 만든 곳 / 소장 | 이용 조건 |
|---|---|---|
| 토지조사부, 지적원도 (1912) | 朝鮮總督府 臨時土地調査局 작성 · 국가기록원(https://www.archives.go.kr) 소장 | [공공누리 제1유형(출처표시)](https://www.archives.go.kr/next/neworgan/copyrightProtection.do) |
| 1907 『實測詳密 最新京城全圖』 | 森山美夫 저작·발행, 日韓書房 · 서울역사박물관 소장 | 공공누리 제1유형(출처표시) |
| 1936 『地番區劃入 大京城精圖』 | 至誠堂 발행 · 서울역사박물관 소장 | 공공누리 제1유형(출처표시) |
| 지금 지도, 퀴즈의 지금 동네 이름 | © OpenStreetMap contributors | Open Database License (ODbL) |
| 1914 『京城府市街疆界圖』, 1918 『朝鮮土地調査事業報告書』 | 十字屋 / 朝鮮總督府臨時土地調査局 · 일본 국립국회도서관 디지털컬렉션 | Public Domain Mark 1.0 |
| 1913년 정·동별 평당 시가 (1912년 장부와 다른 자료) | 青柳南冥 編『新撰京城案内』朝鮮研究会, 1913 · [일본 국립국회도서관 디지털컬렉션](https://dl.ndl.go.jp/pid/950750) | 보호기간 만료(Public Domain) |
| 원전 해설, 1927년 시설 목록 | 京城府史 · 徳寿宮史 · 朝鮮土地調査事業報告書 등 · [일본 국립국회도서관 디지털컬렉션](https://dl.ndl.go.jp/) ([DATA-LICENSE.md](DATA-LICENSE.md)) | 보호기간 만료(Public Domain) |
| 1912년 무렵 건물·시설 | 항목마다 화면에 그 원래 출처를 적습니다 | 항목의 출처를 확인하십시오 |
| 글꼴 Pretendard GOV, Noto Sans CJK JP | Kil Hyung-jin / Adobe | SIL Open Font License 1.1 |

## 정오표 / Errata

틀린 값은 [`errata.csv`](errata.csv)에 근거와 함께 한 줄을 덧붙여 Pull request로 보내 주십시오. 적는 법은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다. / Propose corrections, with evidence, as lines of [`errata.csv`](errata.csv).
