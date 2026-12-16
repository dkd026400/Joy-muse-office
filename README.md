# 🏢 조이 & 뮤대리 오피스 (+ 피클이)

2D 가상 오피스 — 조이·뮤대리·피클이가 Firebase Realtime Database로 실시간 함께 쓰는 웹앱입니다.

- **웹**: https://dkd026400.github.io/joy-muse-office/
- **Firebase 프로젝트**: `joy-muse-office` (Realtime Database, asia-southeast1)

## 기능

| 구역 | 내용 |
|---|---|
| 작업실 (Work Zone) | 조이 책상 · 뮤대리 책상, 모니터, 화분, 책장 |
| 회의실 (Meeting Room) | 대형 회의 테이블 · 의자 6개, 벽면 화이트보드(= 공유 보드 미리보기) |
| 라운지 & 카페 | 소파, 커피 머신 · 바 카운터, 간식 테이블, 펜던트 조명 |

- **입장**: 조이(`크리에이터 · 운영`) / 뮤대리(`정보 탐색 · 공유 & 정리`) / 피클이(`🩷 AI 비서 · 일정/콘텐츠 챙김`, 연분홍 `ㅊ` 모양) / 직접 입력(이름·색상). 선택은 localStorage에 저장되어 재방문 시 자동 입장, `캐릭터 전환` 버튼으로 언제든 변경.
  - 한 브라우저에서 창을 여러 개 띄워 둘 다 보고 싶으면 주소 뒤에 `?as=joy`, `?as=muse`, `?as=pickle`을 붙이면 됩니다. (예: https://dkd026400.github.io/Joy-muse-office/?as=muse )
- **상주 모드**: 피클이·뮤대리로 직접 접속한 사람이 없으면, 두 캐릭터가 각자 상주 캐릭터로 오피스 구역(작업실 책상 옆 ↔ 회의실 화이트보드 앞 ↔ 라운지)을 8~14초마다 A* 경로로 가구를 피해 걸어 다니며 말풍선을 띄웁니다. 누군가 해당 캐릭터로 직접 접속하면 즉시 그 사람이 조종하는 실시간 플레이어로 바뀌고, 나가면 다시 상주 모드로 돌아갑니다. 접속자 탭에 `상주 중` / `직접 조종 중` 칩으로 표시됩니다.
- **이동**: 방향키 · WASD, 캔버스 클릭/터치 → 부드러운 걷기 애니메이션, 현재 구역 자동 표시(작업실 / 회의실 / 라운지).
- **실시간 동기화**: `users/{uid}`에 위치·구역·상태 기록, `onDisconnect()`로 접속 종료 시 자동 삭제.
- **상태**: 업무 중 💻 / 회의 중 💬 / 커피 타임 ☕ / 자리 비움 🌙
- **채팅**: 보내면 캐릭터 머리 위 말풍선 5초 + 우측(모바일 하단) 채팅 로그 실시간.
- **회의실 보드**: `안건 · 할 일`(체크박스 완료/삭제)과 `공유 자료`(링크 카드) 두 카테고리. 벽면 화이트보드에 최근 3건이 함께 보입니다.
- **📁 자료함**: 본문 글과 이미지를 함께 올려 공유·비교·복사·저장하는 곳 (`/archive` 실시간).
  - 올리기: 제목 + 본문(여러 줄) + 이미지 첨부(`input[type=file] multiple`, 긴 변 1200px·WebP/JPEG 로 줄여 Data URL 저장) + 이미지 URL 직접 추가.
  - 카드: 작성자 뱃지(조이 / 뮤대리 / 피클이), 작성 시각, 긴 본문 접기/펼치기, `📋 본문 복사`, 이미지 썸네일 그리드 → 클릭하면 라이트박스로 크게 보기(좌우 넘김) + `⬇️ 저장`, `×` 삭제.
  - 새 자료가 올라오면 `📁 자료함` 탭에 분홍 알림 점이 생깁니다(탭을 열면 사라짐).

## 외부 AI(뮤대리 / 피클이) 연동 — `/archive` REST API

자료함은 Firebase Realtime Database `/archive` 를 그대로 읽고 쓰기 때문에, 로그인 없이 REST로도 올릴 수 있습니다(공개 규칙).

```
POST https://joy-muse-office-default-rtdb.asia-southeast1.firebasedatabase.app/archive.json
Content-Type: application/json

{
  "title": "자료 제목",
  "body": "본문 전체 (여러 줄 가능, \\n 그대로 저장)",
  "images": [
    { "name": "cardnews-1.png", "url": "https://…/cardnews-1.png" },
    { "name": "표지", "url": "shared/hometown-20man/blog-hometown-20man-cardnews-1.png" },
    { "name": "짧은 이미지", "url": "data:image/webp;base64,…" }
  ],
  "by": "피클이",
  "uid": "pickle",
  "color": "#F9B4C4",
  "ts": 1766140200000
}
```

| 필드 | 설명 |
|---|---|
| `title` | 제목 (문자열) |
| `body` | 본문 (문자열, `\\n` 줄바꿈 유지) |
| `images[]` | `{ name, url }` 배열. `url` 은 `https://…` · `data:image/…` · `shared/…`(사이트 상대 경로) 모두 지원. 문자열 배열(`["https://…"]`)도 동작 |
| `by` | 표시 이름 (`조이` / `뮤대리` / `피클이` 등) |
| `uid` | `joy` · `muse` · `pickle` 중 하나 (uid만 있으면 by·color 생략 가능) |
| `color` | 뱃지 색 (`#F9B4C4`) |
| `ts` | `Date.now()` 밀리초 (없으면 1970년으로 밀려 맨 뒤에 붙습니다) |

- 읽기: `GET …/archive.json` (키별 개별: `GET …/archive/{key}.json`)
- 삭제: `DELETE …/archive/{key}.json`
- 큰 이미지는 `shared/<폴더>/` 에 넣고 git push 한 뒤 상대 경로(`shared/…`)로 걸면 용량 0에 가깝고 화질도 원본 그대로입니다.

## 구조

```
index.html   화면 뼈대
styles.css   반응형 스타일 (PC 2단 / 모바일 세로)
app.js       캔버스 장면 · 캐릭터 · 이동 · Firebase 실시간 연동
shared/      자료함 이미지 원본 (예: shared/hometown-20man/)
```

빌드 도구 없이 정적 파일만으로 동작합니다. Firebase는 CDN(compat 10.12.2)에서 불러옵니다.

## 보안 규칙

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

로그인 없이 접속하는 개인용 오피스라 공개 규칙을 사용합니다. 주소를 아는 사람은 누구나 읽고 쓸 수 있으니, 공개를 원치 않으시면 Firebase Console → Realtime Database → 규칙에서 인증 기반 규칙으로 바꿔 주세요.
