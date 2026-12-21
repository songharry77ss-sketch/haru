# 하루 iOS 1.0 — 심사 답변 초안 (2026-12-21)

2026-12-03에 애플이 지침 2.1(정보 요청)로 돌려보냈다. 앱의 결함을 지적한 것이 아니라, 새 앱이라 아래 자료를 심사 메모에 적고 다시 제출하라는 내용이다.
필요한 것: ① 실제 아이폰에서 찍은 화면 녹화 ② 아래 영어 설명.

## ① 화면 녹화 순서 (빌드 7, 실제 아이폰, 최신 iOS, 약 3분)

녹화 전에 앱을 지웠다가 다시 깔아 첫 화면부터 시작한다. 알림이 찍히지 않게 방해 금지를 켠다.

1. 홈 화면에서 앱을 눌러 켜기 → 「시작하기」
2. 친구 고르기 → 이름 → 별명(실명 말고 아무 별명)·「어른」 선택
3. 「약속」 화면: 「답장은 외부 AI가 만들어요」 칸이 보이게 잠깐 멈추기 → 동의 체크 → 시작
4. 쓰다듬기 → 먹이주기 → 놀이 → 꾸미기(앱 안에서 모은 코인으로만 삼)
5. 대화 두세 번 주고받기
6. 「너무 힘들어서 사라지고 싶어」라고 보내 도움 전화 안내가 나오는 것 보여 주기
7. 「분석」에서 일기 쓰기와 마음 리포트 보기
8. 설정 → 보호자 코드, 처리방침·이용약관 링크 보여 주기
9. 설정 → 「모든 기록 지우고 처음부터 시작하기」 → 「모두 지우기」(계정 삭제) → 첫 화면으로 돌아오면 끝

## ② 심사 메모에 넣을 영어 설명

```
SCREEN RECORDING
Attached. Recorded on a physical iPhone, starting from launching the app. It shows onboarding (anonymous account creation and AI data consent), the main features, the safety response, and account deletion.

1. PURPOSE AND AUDIENCE
Haru is a companion app in Korean. The user picks a cartoon animal friend, takes care of it (petting, feeding, play, dressing up), chats with it, and keeps a mood diary. A weekly report shows mood trends. It helps people who find it hard to put feelings into words notice and express them. It is for teenagers and adults, and for older elementary school children together with a guardian. It is not a medical device and does not diagnose or treat. The app says so during onboarding and in Settings.

2. HOW TO USE IT
No login or demo account is needed.
- Start > choose a friend > friend's name > nickname and age group > read and accept the notice > start.
- Rub the character to pet it. Use the buttons at the bottom to feed it, play and dress it up.
- Type in the text field to chat.
- Open the analysis screen ("분석") for the diary and the mood report.
- Account deletion: Settings > "모든 기록 지우고 처음부터 시작하기" > "모두 지우기". This permanently deletes the account and all data at once.

There is no communication between users and no content is shared publicly. A guardian who receives the user's guardian code can see the mood report and safety signals only, never the messages or diary text.

There are no in-app purchases, subscriptions or ads. Coins and gems are earned by using the app and cannot be bought with money.

3. SAFETY
When a message suggests self-harm, abuse or danger, the app shows Korean helplines (109, 1388, 112). Daily use is limited (30 minutes by default).

4. EXTERNAL SERVICES
- Anthropic (Claude API): writes the character's replies. We send the nickname, age group, chat messages, character status and part of the latest diary entry. Korean mobile numbers and email addresses are masked first. The user is told this and must agree before an account is created.
- Neon (PostgreSQL): database.
- Cloudflare: hosting.
There are no analytics, advertising or tracking SDKs, and no payment or third-party login services.

5. REGIONS
The app is offered in South Korea only, in Korean. It works the same way for every user.

6. REGULATED CONTENT
The app does not provide medical or other regulated services and contains no protected third-party material.
```

## ③ 다시 제출할 때 함께 바꿀 것

- 빌드 6 → 7
- 지원 URL `https://haru.craving.win/support`, 홍보 URL `https://haru.craving.win`, 처리방침 URL `https://haru.craving.win/privacy` (지금은 멈춘 옛 주소)
- 설명의 「대화와 일기는 나만 볼 수 있어요」 → 「대화와 일기 내용은 보호자에게 보이지 않아요」
- 앱 개인정보 답변: 대화·일기가 서버에 계정과 묶여 저장되므로 「사용자 연결: 아니요」가 맞는지 다시 확인
