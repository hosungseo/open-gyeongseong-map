import App from "@/components/App";
import { FAQ_ITEMS, REPO, SITE, UPDATED } from "@/lib/seo";

export default function Page() {
  return (
    <>
      <App />
      <footer className="seoFooter" aria-label="오픈경성맵 안내 및 자주 묻는 질문">
        <div className="seoInner">
          <div className="seoIntro">
            <h2>오픈경성맵 · オープン京城マップ · Open Gyeongseong Map</h2>
            <p>
              1912년 토지조사부와 지적원도에 기록된 경성(현재의 서울) <strong>186개 동 · 33,456필지</strong>의 땅 주인 구성을 지도와 표로 살피는 개인 오픈소스 실험 도구입니다.
              1913년 정·동별 평당 시가(110개 동), 1927년 관공서·시설 목록(51개 동·89건), 일본 국립국회도서관 디지털컬렉션 원전 해설(9권·29건), 테마 산책 코스 5선(25정거장), 네 시기 지도 비교(1907·1912·1936·현재), 3D 입체 지도와 영역 집계를 제공합니다.
            </p>
            <p className="seoMeta">
              좌표계: <strong>EPSG:4326 (WGS84 / OGC:CRS84)</strong> · 측지 거리·면적 계산(법정 평 400/121 m²) · 코드 라이선스: MIT · 최종 갱신: <time dateTime={UPDATED}>{UPDATED}</time>
            </p>
            <p className="seoLinks">
              <a href={`${SITE}/`}>한국어</a>
              <a href={`${SITE}/?lang=ja`}>日本語</a>
              <a href={`${SITE}/?lang=en`}>English</a>
              <a href={`${SITE}/DATA-PROVENANCE.json`}>DATA-PROVENANCE.json</a>
              <a href={`${SITE}/llms.txt`}>llms.txt</a>
              <a href={REPO}>GitHub</a>
            </p>
          </div>
          <div className="seoFaq">
            <h2>자주 묻는 질문</h2>
            <dl>
              {FAQ_ITEMS.map(({ q, a }) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="seoSource">
            출처: 국가기록원(1912 토지조사부·지적원도, 공공누리 제1유형) · 서울역사박물관(1907·1936 지도, 공공누리 제1유형) · 일본 국립국회도서관 디지털컬렉션(1913 시가·1927 시설·1913~1938 원전 해설, 보호기간 만료) · © OpenStreetMap contributors(ODbL 1.0).
            모든 값은 AI가 교차 판독한 결과(사람 확인 전)이며 당시 기록으로 현재 소유자와 관계없습니다. 정부 공식 서비스가 아니며 원문 스캔 이미지는 포함하지 않습니다.
          </p>
        </div>
      </footer>
    </>
  );
}
