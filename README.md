# 재미로여행

주말 당일버스투어 예약 서비스 '재미로여행'를 만들어줘.

서비스 개요: 관광버스를 이용해 주말에 떠나는 당일치기 테마투어(근교나들이, 사진스팟, 미식투어 등)를 예약하고 결제하는 여행 커머스 웹앱이야. 타깃은 자차 없이 단체로 편하게 근교 나들이하고 싶은 20~50대(가족, 친구모임, 사진동호회, 시니어 등).

핵심 사용자 흐름은 하나로: 홈 → 투어 목록 → 투어 상세 → 인원선택/예약 → 예약완료 → 마이페이지. 이 흐름에 필요한 화면만 우선 만들어줘.

화면별 기능:
1. 홈 — 이번 주말 출발 투어 하이라이트 3~4개, 테마 배너, 지역·날짜 검색바
2. 투어 목록 — 카드형 리스트(대표사진, 제목, 날짜, 가격, 잔여좌석), 날짜/테마/가격대 필터, 잔여좌석 5석 이하면 "마감임박" 표시
3. 투어 상세 — 코스·시간표(집합~해산), 포함/불포함 사항, 사진 갤러리, 인원 선택(실시간 잔여좌석 반영)
4. 예약완료 화면 — 예약번호, 투어 정보 요약

데이터 모델(Supabase 사용):
- Tour: 제목, 테마, 출발일, 집합장소, 코스설명, 가격, 총좌석, 잔여좌석, 상태(모집중/마감/종료)
- Reservation: tour_id, 예약자명, 연락처, 인원수, 결제상태, 예약번호, 생성일 (비회원 예약 허용 — 회원가입 기능은 아직 넣지 마)

디자인 톤: 주말 나들이 느낌으로 캐주얼하고 밝게, 사진 중심의 카드 레이아웃. 서비스명 '재미로여행'에 어울리는 따뜻하고 여유로운 감성으로.

결제 연동은 이번 단계에서는 넣지 말고, 예약 접수까지만 동작하게 해줘. 초기 테스트용으로 투어 상품 3~4개는 예시 데이터로 미리 채워줘 (근교 나들이 테마로, 서울/경기 근교 지역 기준).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://weekend-romance-bus.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d1be0e48-fa63-41c5-a4d9-06f57b47dfa2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
