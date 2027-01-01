# 하루 (haru)

아이·청소년이 반려 캐릭터를 돌보는 행동(쓰다듬기, 밥 주기, 놀이, 대화)으로 마음을 살피는 앱.
웹앱 + API 서버 + Capacitor 네이티브 앱(iOS/Android)이 한 저장소에 있다.

**지금 할 일은 출시다. 남은 단계와 현재 상태는 `docs/LAUNCH.md`에 있다. 먼저 읽을 것.**

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm install` | 의존성 설치 (Node 22.13 이상) |
| `npm run dev` | API(:8787) + 웹(:5173). DB는 SQLite 파일(`server/data/haru.db`)로 생김 |
| `npm test` | 서버 단위·통합 테스트 (메모리 SQLite로 실제 API 전체 흐름). `TEST_API_URL`을 주면 켜져 있는 서버로 같은 시험을 한다 |
| `npm run deploy:cf` | 운영 배포(Cloudflare) |
| `npm run db:migrate` | `server/migrations`의 새 파일을 운영 DB(D1)에 적용. 배포보다 먼저 한다 |
| `npm run native:sync` | 네이티브용 웹 빌드 후 `web/android`, `web/ios`에 반영 |

## 구조

- `server/src/api.ts` 라우트, `analysis.ts` 행동 기반 정서 분석, `llm.ts` Claude 대화(+내장 답변), `safety.ts` 위험 감지,
  `db.ts` DB 접속(운영: Cloudflare D1 `d1.ts`, 개발·테스트: Node 내장 SQLite `sqlite.ts`), 표는 `server/migrations/*.sql`
- `web/src` React + Vite. `screens/` 화면, `components/Character.tsx` 캐릭터 동작
- 캐릭터: 고를 수 있는 친구는 넷(토끼 `bunny`, 수달 `otter`, 강아지 `puppy`, 분홍토끼 `pinkbunny`). 캐릭터별 그림 파일, 얼굴 위치, 꾸미기 아이템 위치는
  `lib/characters.ts`에 모여 있고, id는 서버 `catalog.ts`의 `CHARACTERS`와 맞춘다. 가입 때 고르고 설정에서 바꿀 수 있다(`PATCH /settings`의 `character`).
- 표정: 얼굴을 지운 바탕 그림(`bunny_stand_base.webp`, `bunny_hug_base.webp`, `<id>_stand_base.webp`) 위에 `components/Face.tsx`가 눈·눈썹·입·효과를 그린다.
  표정 목록과 상황별 선택은 `lib/expressions.ts`(`LOOKS`, `IDLE`, `MOMENTS`). 개발 서버에서 `/?faces`(토끼) 또는 `/?faces=otter`처럼 열면
  그 캐릭터의 전체 표정과 아이템 착용 모습을 한 화면에서 볼 수 있다. 대화 답변의 표정 이름은 서버 `llm.ts`의 `EXPRESSIONS`와 맞춘다(앱이 모르는 이름은 무시된다).
- 포즈: 전신 포즈 그림은 토끼가 `web/public/img/pose/*.webp`, 나머지는 `pose/<id>/*.webp`(495×780, 투명 배경, 캐릭터마다 같은 이름 79개 + `stand`, `hug`).
  목록과 상황별 선택은 `lib/poses.ts`. 포즈가 나오는 동안에는 꾸미기 아이템을 그리지 않는다.
- `web/android`, `web/ios` Capacitor 프로젝트. 앱 ID `kr.haru.companion`. 앱이 접속할 서버 주소는 `web/.env.native`
- 운영 서버는 Cloudflare Worker `haru`(https://haru.craving.win), 운영 DB는 Cloudflare D1 `haru`(아시아·태평양). 입구 `server/src/worker.ts`, 설정 `wrangler.jsonc`.
  2026-12-21 Vercel, 2027-01-01 Neon(Postgres)에서 옮겼다
- `vercel.json`은 옛 주소(haru-companion-kr.vercel.app)로 온 요청을 새 주소로 넘기기만 한다. 옛 주소를 쓰는 앱이 사라지면 지운다
- `store/` 스토어 스크린샷과 등록 문구(`STORE.md`). 화면이 바뀌면 개발 서버를 켠 채 `node scripts/store-shots.mjs`로 홈·먹이·대화·꾸미기 장면을 다시 찍는다

## 지켜야 할 것

- 사용자는 아동·청소년이다. 위험 표현(자해·학대)은 모델에 맡기지 않고 `safety.ts`의 고정 안내(1388·109·112)로 답한다. 이 경로를 약화시키지 말 것.
- 보호자 화면에는 대화·일기 **내용**을 절대 내보내지 않는다(신호와 통계만). `api.test.ts`가 이를 검사한다.
- SQL은 SQLite 방언, 자리표시자는 `?`. 여러 단계 쓰기는 `batch()`로 묶어 반쯤 적용되는 일이 없게 한다(앞 문장이 바꾼 줄 수는 `changes()`).
- 이미 적용된 `server/migrations` 파일은 고치지 않고 번호를 올려 새 파일을 만든다.
- 비밀값(API 키, 서명 키, `.env`)은 커밋하지 않는다. Android 업로드 키(`*.jks`)는 저장소에 없고 소유자가 보관한다.
- 스토어의 "심사 제출" 같은 되돌리기 어려운 버튼은 소유자 확인 후 누른다.
