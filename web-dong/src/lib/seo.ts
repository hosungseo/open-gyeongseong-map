import { WORDS } from "./words";

export const SITE = "https://gyeongseong.seohosung.com";
export const UPDATED = "2027-01-02";
export const REPO = "https://github.com/hosungseo/open-gyeongseong-map";

export const FAQ_ITEMS = [
  {
    q: "오픈경성맵은 무엇을 보여 주는 지도인가요?",
    a: "1912년 토지조사부와 지적원도에 기록된 경성(현재의 서울) 186개 동·33,456필지의 땅 주인 구성을 지도와 표로 보여 주는 개인 오픈소스 실험 도구입니다. 정부 공식 서비스가 아니며 땅을 거래하는 곳이 아닙니다.",
  },
  {
    q: "필지 수와 자료 범위는 어떻게 되나요?",
    a: "1912년 경성부 186개 동 총 33,456필지(결번 64건 제외 유효 33,392필지)를 담고 있으며, 지적원도와 일치하는 확정 필지 29,084건(전체 86.9%, 유효 87.1%, 장부 면적 93.2%)·추정 1,958건·위치 후보 619건·목록만 1,795건으로 구분해 표시합니다. 서울역사아카이브 고지도 오버레이(1936·1940·1946), 1913년 시가(110개 동), 1927년 시설(51개 동·89건), 원전 해설(9권·29건), 서울미래유산 184건 및 국편 HGIS(근대지리 169건·1935 철도·행정구역 변천)를 함께 확인할 수 있습니다.",
  },
  {
    q: "데이터의 좌표계와 면적 계산 기준은 무엇인가요?",
    a: "저장 및 인터체인지 좌표계는 EPSG:4326(OGC:CRS84, WGS84)이며, 거리·기하 면적은 Web Mercator 왜곡 없이 WGS84 타원체 측지 계산(법정 평 400/121 m²)으로 산정합니다. 소유 통계 면적은 도면 면적이 아니라 1912년 장부 원문 면적(평)의 합계입니다.",
  },
  {
    q: "원자료의 출처와 라이선스는 어떻게 되나요?",
    a: "코드는 MIT 라이선스이며, 1912년 토지조사부·지적원도는 국가기록원 소장(공공누리 제1유형), 1907·1936년 지도는 서울역사박물관(공공누리 제1유형), 현재 지도는 OpenStreetMap contributors(ODbL 1.0), 1913년 시가·1927년 시설·원전 해설은 일본 국립국회도서관 디지털컬렉션(보호기간 만료)을 출처로 합니다. 원문 스캔 이미지는 저장소에 포함하지 않습니다.",
  },
  {
    q: "자료 이용 시 유의할 한계는 무엇인가요?",
    a: "모든 값은 AI가 원문 스캔을 교차 판독한 결과이며 사람에 의한 전수 확인 전입니다. 지적원도 정합 위치는 현재 좌표와 수십 m 어긋날 수 있고, 기록은 1912년 당시 기준이므로 현재 소유자와 무관합니다.",
  },
] as const;

export const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${SITE}/#app`,
      name: `${WORDS.title[0]} · ${WORDS.title[1]} · ${WORDS.title[2]}`,
      url: `${SITE}/`,
      description: `${WORDS.subtitle[0]}. 1912년 경성부 186개 동·33,456필지 토지조사부·지적원도 시각화 및 WGS84(EPSG:4326) 위치 조회 오픈소스 웹 지도.`,
      applicationCategory: "ReferenceApplication",
      operatingSystem: "Any",
      inLanguage: ["ko", "ja", "en"],
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      codeRepository: REPO,
      dateModified: UPDATED,
      sameAs: [REPO],
    },
    {
      "@type": "Dataset",
      "@id": `${SITE}/#dataset`,
      name: "1912 Gyeongseong Land Survey Ledger & Cadastral Outlines (Open Gyeongseong Map)",
      alternateName: ["오픈경성맵 1912 경성부 토지조사부 데이터셋", "オープン京城マップ 1912年京城府土地調査簿データ"],
      description: "Structured dataset of 186 neighbourhoods and 33,456 parcels (33,392 valid excluding 64 missing lot numbers; 28,085 AI-matched outlines, 89.9% by area) from the 1912 Land Survey Ledger and 1:600 cadastral sheets of Gyeongseong (Seoul), with 1913 land prices (110 dongs), 1927 facilities (51 dongs, 89 entries), 29 primary-source notes from 1913-1938, and 5 thematic walking tours (25 stops). Storage CRS: EPSG:4326 (OGC:CRS84). AI-read prior to full human verification; original scan images excluded.",
      url: `${SITE}/`,
      identifier: `${SITE}/DATA-PROVENANCE.json`,
      license: "https://opensource.org/licenses/MIT",
      inLanguage: ["ko", "ja", "en"],
      temporalCoverage: "1912/1938",
      dateModified: UPDATED,
      isAccessibleForFree: true,
      spatialCoverage: {
        "@type": "Place",
        name: "Gyeongseong (Seoul), Korea — EPSG:4326",
        geo: { "@type": "GeoShape", box: "37.515032 126.941529 37.591334 127.022494" },
      },
      variableMeasured: [
        "EPSG:4326 (WGS84 / OGC:CRS84) storage coordinates",
        "1912 ledger parcel area (pyeong, exact 400/121 m2)",
        "Ownership category and land category (jimok)",
        "1913 land price per pyeong (yen)",
        "1927 public office and facility locations",
      ],
      distribution: [
        { "@type": "DataDownload", name: "DATA-PROVENANCE.json", encodingFormat: "application/json", contentUrl: `${SITE}/DATA-PROVENANCE.json` },
        { "@type": "DataDownload", name: "view.json", encodingFormat: "application/json", contentUrl: `${SITE}/data/view.json` },
        { "@type": "DataDownload", name: "parcels.json", encodingFormat: "application/json", contentUrl: `${SITE}/data/parcels.json` },
      ],
      isBasedOn: [
        { "@type": "CreativeWork", name: "Land Survey Ledger & 1:600 Cadastral Sheets (1912)", publisher: "National Archives of Korea (국가기록원)", url: "https://www.archives.go.kr", license: "https://www.archives.go.kr/next/neworgan/copyrightProtection.do" },
        { "@type": "Map", name: "1907 & 1936 Historical Maps of Gyeongseong", publisher: "Seoul Museum of History (서울역사박물관)" },
        { "@type": "CreativeWork", name: "1913-1938 Historical Reference Books", publisher: "National Diet Library of Japan Digital Collections (国立国会図書館)", url: "https://dl.ndl.go.jp/" },
        { "@type": "Dataset", name: "OpenStreetMap current map tiles and place points", publisher: "OpenStreetMap contributors", url: "https://www.openstreetmap.org/copyright", license: "https://opendatacommons.org/licenses/odbl/1-0/" },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE}/#faq`,
      inLanguage: "ko",
      mainEntity: FAQ_ITEMS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};
