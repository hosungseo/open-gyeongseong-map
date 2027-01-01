# 오픈경성맵 오류·사료 제보 원칙 / 報告の原則 / Contributing

## 근거 없이는 고치지 않습니다

값을 바꾸는 제보에는 **사람이 직접 확인할 수 있는 원문 근거**가 있어야 합니다. 아래 가운데 하나 이상을 적어 주십시오.

1. 토지조사부: 국가기록원 관리번호, 쪽, 오른쪽·왼쪽 면, 몇 번째 줄. 가능하면 그 줄을 자른 그림.
2. 지적원도: 도엽 번호(예: `BJCA000309`)와 도면 위 자리. 가능하면 잘라 낸 그림.
3. 그 밖의 사료: 제목, 만든 사람·기관, 연도, 쪽, 소장처, 누구나 열어 볼 수 있는 주소와 이용 조건.

「어디서 본 것 같다」, 「AI가 그렇게 답했다」, 출처 없는 블로그·위키 글은 근거가 아닙니다.

## AI가 지어낸 제보를 걸러내는 기준

AI의 도움을 받아도 됩니다. 다만 **보내는 사람이 원문을 직접 열어 보고** 적어야 합니다. 다음 가운데 하나라도 해당하면 닫습니다.

- 적힌 관리번호·쪽·도엽 번호가 실제로 없거나, 그 자리에 적혀 있다는 내용이 없음
- 원문 인용이라면서 원문에 없는 한자·문장이 있음
- 링크가 열리지 않거나, 열려도 제보 내용과 관계가 없음
- 그림이 원문이 아니라 다시 그리거나 만들어 낸 것
- 「~로 알려져 있다」, 「~일 가능성이 높다」처럼 확인할 수 없는 설명만 있음
- 같은 문장을 여러 필지에 복사해 붙인 대량 제보

원문과 우리 값이 둘 다 흐려서 판단할 수 없으면, 값을 바꾸지 않고 「불확실」로 남깁니다.

## 받지 않는 것

- 지금의 소유자·후손·등기·시세 같은 정보, 살아 있는 사람의 개인정보
- 이름만 보고 어떤 사람이라고 판단하거나 사람을 평가·분류하는 내용. 같은 이름이 같은 사람이라는 뜻은 아닙니다
- 이용 조건을 알 수 없는 사료 파일 첨부(링크와 소장처만 적어 주십시오)

## 정오표 `errata.csv`로 제안하기 (Pull request)

지도의 데이터는 원자료에서 다시 만들어지므로 `web-dong/public/data/`를 직접 고치지 말고, 저장소 맨 위의 `errata.csv`에 **한 칸에 한 줄씩** 덧붙여 Pull request를 보내 주십시오. 확인한 줄만 원자료에 반영하며, 반영 전에는 지도가 바뀌지 않습니다.

| 열 | 적는 것 |
|---|---|
| `record_id` | 화면의 「오류 제보」에 나오는 기록 번호. 없는 땅은 비워 둡니다 |
| `dong`, `jibun` | 1912년 동 이름(한자 또는 한글)과 지번 |
| `field` | `owner`, `jibun`, `category`, `area`, `boundary`, `other` 중 하나 |
| `current_value`, `proposed_value` | 지금 값과 원문에 적힌 값 |
| `evidence_source` | 토지조사부 관리번호, 도엽 번호, 또는 사료 제목·연도 (**필수**) |
| `evidence_location` | 쪽·면·줄, 또는 도면 위 자리 (**필수**) |
| `evidence_url` | 누구나 열 수 있는 주소 (있을 때) |
| `reporter` | GitHub 아이디나 적고 싶은 이름 (비워도 됩니다) |
| `status` | 새 제안은 `new`. 이후 `accepted`, `rejected`, `unclear`는 관리자가 적습니다 |

쉼표나 줄바꿈이 든 값은 큰따옴표로 감쌉니다. 파일은 UTF-8입니다.

*English:* propose a correction by adding one line per value to `errata.csv` in a pull request; `evidence_source` and `evidence_location` are required and `status` starts as `new`. *日本語:* 訂正は `errata.csv` に1項目1行で追加して Pull request を送ってください。`evidence_source` と `evidence_location` は必須、`status` は `new` です。

## 코드 기여

화면 글은 `web-dong/src/lib/words.ts`에 한국어·일본어·영어를 함께 넣습니다. `pnpm typecheck`가 통과해야 합니다. 무거운 프레임워크나 빌드 단계를 새로 들이지 않습니다.

## 日本語（要約）

値を直す報告には、人が確認できる**原本の根拠**（帳簿の管理番号・頁・行、図葉番号、または公開されている史料の書誌と利用条件）が必要です。AIを使っても構いませんが、送る人が原本を開いて確認してください。存在しない頁や引用、開けないリンク、根拠のない推測は受け付けません。現在の所有者・子孫・個人情報は扱いません。

## English (summary)

Contributing to Open Gyeongseong Map (オープン京城マップ). A change needs evidence a person can check: ledger management number, page and line; cadastral sheet number; or a citable public source with its licence. AI help is fine only if you opened the original yourself. Non-existent pages or quotations, dead links and unsupported guesses are closed. No present owners, descendants or personal data.
