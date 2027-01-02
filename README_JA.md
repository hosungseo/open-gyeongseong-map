<div align="center">

# オープン京城マップ

<p><a href="README.md">English</a> · <a href="README_KO.md">한국어</a> · <strong>日本語</strong></p>

<p><strong>1912年の京城、土地は誰のものだったか。地図で一筆ずつ読めます。</strong></p>

<p><a href="https://gyeongseong.seohosung.com/?lang=ja"><strong>公開ページ → gyeongseong.seohosung.com</strong></a></p>

<a href="https://gyeongseong.seohosung.com/?lang=ja"><img src="assets/hero_demo_en.webp" alt="15秒の紹介：1912年の京城の地図、貞洞の一筆と帳簿の原本、四つの時期の比較、1913年の時価の3D表示（画面は英語）" width="100%"></a>

</div>

1912年の土地調査簿を、同じ調査で作られた地籍原図の上に載せた地図です。**186の洞・町、33,456筆**。

> **はじめにお読みください。** 個人が非営利で作った実験で、政府の公式サービスではありません。値はすべて**AIが原本の画像から読み取ったもので、人による確認前**です。当時の記録であり、現在の所有者とは関係ありません。土地を売買する場所でもありません。

## 表示の約束：「AI照合済み」

地図で「AI照合済み」と表示する土地は、帳簿の記載と地籍図の区画を**AI同士で照合した**ものです。人が確かめたという意味ではないため、「確定」「検証済み」とは書きません。

| 筆数 | 意味 |
|---|---|
| 29,084（86.9%・欠番64を除く有効33,392基準87.1%） | AI照合済み（`v1.3.0`） |
| 1,958 | 推定の位置（薄い色の斜線） |
| 619 | 位置が不確か |
| 1,795 | 帳簿の一覧のみで、地図には未掲載 |

- 帳簿原本の欠番64件（南大門通三丁目63・崇三洞1）を分母から分離併記し、全33,456筆基準（86.9%）と有効33,392筆基準（87.1%、帳簿面積基準**93.2%**）を透明に表示します。
- **v1.3.0**でWave 3（+146筆・+80,956坪）とWave 4（+269筆・+95,488坪）の計**+415筆**（重なり0.0m²、`28,669 → 29,084`、有効**87.10%**・面積**93.17%**）および**ソウル歴史アーカイブ（公共ヌリ第1類型）古地図3種重ね合わせ（1936 市街地計画・1940 地番精密図・1946 地番区画図、遅延読込、透明度0〜100%・初期値65%、アフィンWGS84整合誤差 RMS 1936: 89.8m / 1940: 23.5m / 1946: 27.9m）**を追加しました。
- **v1.2.1**でWave 2（**+584筆**、重なり0.0m²検証、`南大門通一丁目 6`は隣接tiny筆`5`保護のため保留、`28,085 → 28,669`、面積**90.5%**突破）、`gs99`全員一致の未読氏名**31件**復元（`99 → 68行`、0.20%）、**ソウル未来遺産184件**（遅延読込 8.5KB gzip）および**国史編纂委員会HGIS（近代地理シンボル169件・1935年鉄道網4駅・1914/1936/1943年行政区域変遷179洞）**（遅延読込 9.6KB gzip）を追加しました。
- **v1.1.1**で蛤洞 `BJCA000404` 図葉の北方200m誤登録修正、南大門通一丁目南端の55m拡張、1坪整数丸め（±0.5坪・図形変形なし）面積ゲート補正を適用し、重複のない2,227筆を追加反映しました（`25,858 → 28,085`）。
2種のAIによるブラインド2次読合（49件）と`gs99`全員一致復元（31件）、読者報告の検証済み2件（[`errata.csv`](errata.csv)：`洪興乭`、`朴羲敬`）の計**82件**を反映し、読めていない名前は**148行 → 68行（0.20%）**になりました。図面の位置は数十mずれることがあります。朝鮮人・日本人（個人）の区分は、名前と住所からの推定です。日本語の訳文もAIによるもので、人による確認前です。

技術メモ：[DEVLOG_EN.md](docs/DEVLOG_EN.md) · [DEVLOG_JA.md](docs/DEVLOG_JA.md)

## 原典：国立国会図書館（NDL）デジタルコレクション

数値や解説には、書名・刊年・コマ番号を添えています。

- 青柳南冥 編『新撰京城案内』朝鮮研究会、1913年（[pid 950750](https://dl.ndl.go.jp/pid/950750)）：110の洞・町の坪当たり時価（表通り）
- 『京城府史』第1・2巻（pid 1921007・1921032）、『徳寿宮史』（pid 1905839）
- 『朝鮮土地調査事業報告書』（1918、pid 956987）・追録（pid 1878691）
- 『朝鮮ノ土地制度及地税制度調査報告書』（pid 1716601）、『京城仁川商工業調査』（pid 933862）
- 『京城都市計画資料調査書』（1927、pid 1454624）：1927年の官公署・施設一覧

いずれも保護期間満了の資料です。原本画像はこのリポジトリに含めていません。

## 見どころ

- [貞洞の一筆を四つの時期で見る](https://gyeongseong.seohosung.com/?lang=ja#dong=0014115846&lot=5&cmp=1)（帳簿の名義は李王職、20,282坪）
- [漢江通](https://gyeongseong.seohosung.com/?lang=ja#dong=0014115512)：国有地の面積の半分以上が、わずか16筆のこの町にあります
- [鍾路四丁目](https://gyeongseong.seohosung.com/?lang=ja#dong=0014115662)と[本町二丁目](https://gyeongseong.seohosung.com/?lang=ja#dong=0014116234)を見比べる
- [1913年の時価を3Dで](https://gyeongseong.seohosung.com/?lang=ja#page=3d&m=price&v=jongno)
- **ソウル133年土地年表（`v1.2.0`、遅延読込 46KB gzip）**：1896〜1983年の官報・法令172件と反映時差16件、1914〜1925年NDL地価・利回り（9標準地）および1923・1925年人口密度（197行）、各洞の「運命・人口」タブ（186洞 × V-World 114年異動）、**ストーリー5編・6大ランドマーク系譜（RELJIBN）**
- **テーマコース5選（25か所・2行解説）**：貞洞の外国公館、本町二丁目、光化門通 vs 昌徳宮・宗廟、東洋拓殖、1913年時価TOP 10
- **1927年施設データ強化**：93件中 **89件（51か所）** を1:1照合。二村洞（`pair302`）共有外周の重複面積も `uniqueDoubtArea` で1回集計に是正。
- [地図あてクイズ](https://gyeongseong.seohosung.com/?lang=ja#page=quiz)

## 公開API・リモートMCP

APIキー不要の読み取り専用エンドポイントです（CORS許可、全レスポンスに出典およびAI読取・人による確認前の注記を付与）。

```sh
# 座標検索（半径0〜500m、WGS84測地計算）
curl "https://gyeongseong.seohosung.com/api/lookup?lat=37.5796&lng=126.9849&radius=100"

# 洞・町／地番／所有者名の検索（limit 1〜50）
curl "https://gyeongseong.seohosung.com/api/search?q=%EB%8F%99%EC%96%91%EC%B2%99%EC%8B%9D&limit=20"

# 洞・町の要約・所有割合・1913年時価・1927年施設・訂正履歴
curl "https://gyeongseong.seohosung.com/api/dong?id=0014115998"
```

**リモートMCP（Streamable HTTP JSON-RPC 2.0）:** `https://gyeongseong.seohosung.com/api/mcp`
ツール：`lookup_by_latlng`、`search_lots`、`get_dong_summary`、`list_contributors`。

## 貢献者

原本画像を確認して訂正を報告してくださった皆さまに感謝いたします。1文字だけの小さな訂正でも、[`errata.csv`](errata.csv)に反映されると**公開サイトの該当する土地のカードと「貢献者・訂正履歴」の一覧に自動で掲載されます**（外部アバター画像を使わず通常のリンクで表示）。

- **[@Whitedove123](https://github.com/Whitedove123)** — 原本確認・報告 3件
  - [Issue #1](https://github.com/hosungseo/open-gyeongseong-map/issues/1): 蓬萊町四丁目 137（`読めず` → `洪興乭`）
  - [Issue #2](https://github.com/hosungseo/open-gyeongseong-map/issues/2): 錦町 154（`朴義読めず` → `朴羲敬`）
  - [Issue #3](https://github.com/hosungseo/open-gyeongseong-map/issues/3): 三坂通 365（`崔福読めず` → `崔福鉉`、原本確認）

## 出典・利用条件・誤りの報告

- 土地調査簿・地籍原図（1912）：韓国国家記録院所蔵、[公共ヌリ第1類型（出典表示）](https://www.archives.go.kr/next/neworgan/copyrightProtection.do)
- 1907年・1936年の地図：ソウル歴史博物館所蔵、公共ヌリ第1類型。現在の地図：© OpenStreetMap contributors（ODbL）
- コードは [MIT](LICENSE)、データとフォントは [DATA-LICENSE.md](DATA-LICENSE.md)、各レイヤーの座標系・出典・制約は [DATA-PROVENANCE.json](DATA-PROVENANCE.json)
- 誤りは、根拠を添えて [`errata.csv`](errata.csv) に1行追加し、Pull request を送ってください。[CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。
