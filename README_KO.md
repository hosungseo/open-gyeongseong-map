<div align="center">

# 오픈경성맵

<p><a href="README.md">English</a> · <strong>한국어</strong> · <a href="README_JA.md">日本語</a></p>

<p><strong>1912년 경성은 누구 땅이었나. 지도에서 한 필지씩 읽어 봅니다.</strong></p>

<p><a href="https://gyeongseong.seohosung.com/"><strong>바로 보기 → gyeongseong.seohosung.com</strong></a></p>

<a href="https://gyeongseong.seohosung.com/"><img src="assets/hero_demo_en.webp" alt="15초 둘러보기: 1912년 경성 지도, 정동의 한 필지와 장부 원문, 네 시기 비교, 1913년 땅값 3D (화면 글은 영어)" width="100%"></a>

</div>

1912년 토지조사부를 같은 조사에서 만든 지적원도 위에 얹은 지도입니다. **186개 동, 33,456필지**입니다.

> **먼저 읽어 주십시오.** 개인이 비영리로 만든 실험이며 정부 공식 서비스가 아닙니다. 모든 값은 **AI가 원문 그림을 읽은 것이고 사람 확인 전**입니다. 당시 기록이며 지금 소유자와 관계없습니다. 땅을 사고파는 곳도 아닙니다.

## 이렇게 둘러보면 재미있습니다

- **궁궐 곁 한 필지를 시대를 넘겨 봅니다.** 장부에 李王職으로 적힌 정동의 20,282평을 1907·1912·1936·지금 지도에 겹칩니다. → [네 시기 비교](https://gyeongseong.seohosung.com/#dong=0014115846&lot=5&cmp=1)
- **동 하나가 전체 그림을 바꿉니다.** 넓이로는 국유지가 41.4%로 가장 넓은데, 그 절반 넘게가 필지는 16개뿐이고 넓이는 144만 평인 한강통에 있습니다. → [한강통](https://gyeongseong.seohosung.com/#dong=0014115512), 첫 화면의 「한강통 빼고 보기」도 눌러 보십시오.
- **두 큰길, 전혀 다른 동네.** 종로4정목은 192필지 가운데 182필지가 조선인 개인 이름([보기](https://gyeongseong.seohosung.com/#dong=0014115662)), 본정2정목은 110필지 가운데 104필지가 일본인 개인 이름입니다([보기](https://gyeongseong.seohosung.com/#dong=0014116234)). 갈래는 이름과 주소로 나눈 추정입니다.
- **평당 얼마였을까.** 1913년에 인쇄된 큰길가 시가를 110개 동에 세웠습니다. → [3D 보기](https://gyeongseong.seohosung.com/#page=3d&m=price&v=jongno)
- **지금 어디인지 맞혀 보기.** 5문제 블라인드 지도 퀴즈. → [퀴즈](https://gyeongseong.seohosung.com/#page=quiz)

## 기능

갈래별 색과 글자를 함께 쓰는 필지 지도 · **서울역사아카이브 공공누리 제1유형 고지도 오버레이 3종(`v1.3.0`, 지연 로딩: 1936 시가지계획·1940 지번정밀도·1946 지번구획도, 투명도 0~100%, 아핀 WGS84 정합 오차 명시)** · **서울 133년 토지 연대기(`v1.2.0`/`v1.2.1`, 지연 로딩: 관보·법령 172건 + 시차 16건, 1914~1925 지가·수익률, 동별 운명·인구·1914·1936·1943 행정구역 변천 탭, 스토리 5편 & 6대 랜드마크 족보, 서울미래유산 184건, 국편 HGIS 근대지리 169건·1935 철도 4개 역)** · **테마 산책 코스 5선(25정거장, 2줄 해설)** · 이름·지번·동 검색(지금 지명 포함) · 장부 원문의 자리 표시 · 네 시기 비교 · 영역을 그려 바로 집계(WGS84 측지 거리·면적, 이촌동 `pair302` 공유 외곽선 중복 제거) · 3D 보기 · 1913~1938년 원전 해설과 1927년 시설 목록(**51개 동 · 89/93건 매칭**) · 한국어·일본어·영어

## 얼마나 믿을 수 있나

| 필지 | 뜻 |
|---|---|
| 29,084 (86.9% · 결번 64 제외 유효 33,392 기준 87.1%) | **확정**: 장부와 도면의 필지를 AI끼리 맞춰 본 값 (`v1.3.0`) |
| 1,958 | 추정 자리(연한 색 빗금) |
| 619 | 자리 불확실 |
| 1,795 | 목록에만 있고 지도에 없음 |

- 「확정」은 사람이 검증했다는 뜻이 아닙니다. 도면 자리는 수십 m 어긋날 수 있습니다.
- 장부 원문 결번 64건(남대문통3정목 63·숭3동 1)을 분모에서 분리 병기해 전체 33,456필지 기준(86.9%)과 유효 33,392필지 기준(87.1%, 장부 면적 기준 **93.2%**)을 투명하게 보여 줍니다.
- **v1.3.0**에서 Wave 3(`+146필지 · +80,956평`)과 Wave 4(`+269필지 · +95,488평`) 총 **+415필지**(이웃 겹침 0.0m², `28,669 → 29,084`, 유효 **87.10%** · 면적 **93.17%**)를 확정 승격하고, **서울역사아카이브 공공누리 제1유형 고지도 3종(1936·1940·1946)** 투명도 오버레이(지연 로딩, 기본 65%, 아핀 WGS84 정합 오차 1936 RMS 89.8m / 1940 23.5m / 1946 27.9m)를 추가했습니다.
- **v1.2.1**에서 Wave 2 확정 승격 **+584필지**(중복 0.0m² 검증, `남대문통1정목 6`은 인접 `tiny` 필지 `5` 보호로 보류, `28,085 → 28,669`, 면적 **90.5%** 돌파), `gs99` 만장일치 미판독 이름 **31건** 복원(`99 → 68행`, `0.20%`), **서울미래유산 184건**(지연 로딩 8.5KB gzip)과 **국편 HGIS 근대지리 169건·1935 철도망(영등포·노량진·용산·경성 4개 역)·1914/1936/1943 행정구역 변천 179개 동**(지연 로딩 9.6KB gzip) 레이어를 추가했습니다.
- **v1.1.1**에서 합동 `BJCA000404` 도엽 북방 200m 오등록 수정, 남대문통1정목 남단 55m 확장, 장부 1평 정수 반올림(±0.5평, 도형 변형 없음) 면적 게이트 보정으로 중복 없는 2,227필지를 추가 확정했습니다(`25,858 → 28,085`).
- 두 AI 블라인드 2차 교차 판독(49건)과 `gs99` 만장일치 복원(31건), 독자 제보 검증 2건([`errata.csv`](errata.csv): `洪興乭`, `朴羲敬`)을 합쳐 총 **82건**을 반영해, 미판독 이름은 **148행 → 68행(0.20%)**으로 줄었습니다.
- 개발기: [DEVLOG_EN.md](docs/DEVLOG_EN.md) · [DEVLOG_JA.md](docs/DEVLOG_JA.md).

## 자료 쓰기 (REST API · MCP · 모듈)

API 키 없이 바로 호출할 수 있는 읽기 전용 엔드포인트입니다(CORS 허용, 모든 응답에 출처 및 AI 판독·사람 확인 전 안내 메타 포함):

```sh
# 좌표 조회 (반경 0~500m, WGS84 측지)
curl "https://gyeongseong.seohosung.com/api/lookup?lat=37.5796&lng=126.9849&radius=100"

# 동·지번·소유자명 검색 (limit 1~50)
curl "https://gyeongseong.seohosung.com/api/search?q=%EB%8F%99%EC%96%91%EC%B2%99%EC%8B%9D&limit=20"

# 동별 요약·소유 비율·1913 시가·1927 시설·기여자 정정 이력
curl "https://gyeongseong.seohosung.com/api/dong?id=0014115998"
```

**원격 MCP (Streamable HTTP JSON-RPC 2.0):** `https://gyeongseong.seohosung.com/api/mcp`
도구: `lookup_by_latlng`, `search_lots`, `get_dong_summary`, `list_contributors`.

`web-dong/src/lib/lookup.mjs`에 위경도를 넣어 클라이언트에서 직접 조회할 수도 있습니다. 사용 예는 [영어 README](README.md#use-the-data-rest-api-mcp--es-module)에 있습니다.

```sh
cd web-dong && pnpm install && pnpm dev   # http://127.0.0.1:4994
```

## 기여자

원문 스캔을 직접 확인해 교정을 제보해 주신 분들께 감사드립니다. 한 글자의 작은 교정도 [`errata.csv`](errata.csv)에 반영되면 **웹사이트의 해당 필지 카드와 「기여자 · 정정 이력」 목록에 자동으로 이름이 올라갑니다**(외부 아바타 이미지 없이 일반 링크로 표시).

- **[@Whitedove123](https://github.com/Whitedove123)** — 원문 확인·제보 3건
  - [Issue #1](https://github.com/hosungseo/open-gyeongseong-map/issues/1): 봉래정4정목 137 (`못 읽음` → `洪興乭`)
  - [Issue #2](https://github.com/hosungseo/open-gyeongseong-map/issues/2): 금정 154 (`朴義못 읽음` → `朴羲敬`)
  - [Issue #3](https://github.com/hosungseo/open-gyeongseong-map/issues/3): 삼판통 365 (`崔福못 읽음` → `崔福鉉`, 원문 확인)

## 출처 · 이용 조건 · 제보

- 토지조사부·지적원도(1912): 국가기록원 소장, [공공누리 제1유형(출처표시)](https://www.archives.go.kr/next/neworgan/copyrightProtection.do). 원문 스캔은 저장소에 넣지 않았습니다.
- 1907·1936년 지도: 서울역사박물관 소장, 공공누리 제1유형. 지금 지도: © OpenStreetMap contributors (ODbL).
- 1913년 시가·원전 해설·1927년 목록: 일본 국립국회도서관 디지털컬렉션(보호기간 만료).
- 코드는 [MIT](LICENSE), 자료와 글꼴은 [DATA-LICENSE.md](DATA-LICENSE.md), 층별 좌표계·출처·체크섬·한계는 [DATA-PROVENANCE.json](DATA-PROVENANCE.json).
- 틀린 값은 근거와 함께 [`errata.csv`](errata.csv)에 한 줄을 덧붙여 Pull request로 보내 주십시오. 적는 법은 [CONTRIBUTING.md](CONTRIBUTING.md).
