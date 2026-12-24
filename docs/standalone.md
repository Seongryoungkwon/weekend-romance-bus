# GitHub에서 직접 빌드하고 운영하기

기존 Lovable 게시 경로는 그대로 유지한다. 별도 서버에서 서비스하려면 이 저장소의 Node 빌드를 사용한다. 정적 파일만 올리면 관리자 인증, 결제 승인, 환불, 집계용 서버 함수가 동작하지 않는다.

| 목적 | 명령 | 결과 |
| --- | --- | --- |
| 코드 수정·개발 | `npm run dev` | 로컬 개발 서버 |
| 기존 Lovable 게시 | `npm run build` | 기존 Nitro 프리셋 유지 |
| 직접 배포 | `npm run build:node` | `.output`에 Node 서버와 브라우저 파일 생성 |
| 서버 실행 | `npm run start:node` | 빌드 설정과 서버 설정을 대조한 뒤 기동 |
| 배포 설정 검사 | `npm run test:node` | 키 구분, 주소와 프로젝트 일치 여부를 가상 설정으로 확인 |

직접 빌드와 Node 실행은 Lovable 편집 요청을 보내지 않는다. GitHub에 올린 코드는 연결된 프로젝트에도 동기화된다. 서버 비용, DB, 스토리지, 메일 발송, 결제 비용은 각 운영 환경에 따라 달라진다. 현재 공개 서비스와 운영 DB, DNS는 기존 환경을 유지한다.

## 1. 테스트 환경 분리

Node 24와 Bun 1.5.0으로 확인했다. 의존성은 기존 `bun.lock`을 사용한다. 운영 DB를 기본 개발 환경으로 쓰지 않는다. 로컬 개발 서버는 저장소의 기존 `.env`를 읽으므로 먼저 별도 테스트 프로젝트의 키로 `.env.development.local`을 준비한다.

```sh
bun install --frozen-lockfile
npm run test:node
node_modules/.bin/tsc --noEmit
node_modules/.bin/vitest run
```

연동 테스트 중에는 서버 키를 받아 쓰기 작업을 수행하는 항목이 있다. 위 검사는 운영 서버 환경변수를 주입하지 않은 별도 셸에서 실행한다.

## 2. 독립 서버 빌드

저장소 루트의 `.env.standalone.local`에는 아래 공개 설정만 넣는다. 꺾쇠 안은 실제 테스트 프로젝트 값으로 교체한다. 프로젝트 URL 끝에 슬래시를 붙이지 않는다. 기존 셸에 같은 이름의 변수가 있으면 그 값이 우선한다.

```dotenv
VITE_SUPABASE_URL=https://<프로젝트 주소>
VITE_SUPABASE_PUBLISHABLE_KEY=<공개 키 또는 기존 anon 키>
VITE_TOSS_CLIENT_KEY=<테스트용 결제 위젯 클라이언트 키>
```

```sh
npm run build:node
```

빌드가 성공하면 `.output` 전체를 하나의 배포 단위로 보관한다. 같은 폴더에서 기본 빌드를 다시 실행하면 결과가 덮어써진다. 독립 빌드는 Google 로그인에 Supabase를 직접 사용하며 기존 Lovable 빌드는 기존 인증 연결을 쓴다. 직접 운영할 Supabase에서 Google 제공자, 앱의 실제 HTTPS 원점과 허용 리디렉션 주소, 이메일 일회용 코드 템플릿, 발송 설정을 확인한다. 관리자 자동 인증을 켜지 않는다.

## 3. 실행 설정

서버의 비밀 저장소나 서버에서만 읽을 수 있는 `.env.runtime.local`에 설정한다. 모든 `*.local` 파일은 Git에서 제외된다. 공개 폴더, Docker 빌드 인자, `VITE_` 변수에는 서버 키를 넣지 않는다.

| 서버 변수 | 용도 |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | 필수. 빌드와 동일한 프로젝트에서 발급한 서버 전용 키 |
| `TOSS_SECRET_KEY` | 결제 승인·취소. 실결제 모드는 없으면 기동 중단. 테스트 모드에서도 결제 연동에는 필요 |
| `KAKAO_REST_API_KEY` | 관리자 경로 원가 조회를 사용하는 경우 |
| `LOVABLE_CRON_SECRET` | 일일 종료·혜택 작업에 사용하는 서버용 인증값 |
| `HOST`, `PORT` | 로컬 점검은 127.0.0.1과 3000 사용 |

브라우저용 Supabase 주소와 공개 키는 빌드에 기록한 값을 서버에서도 재사용한다. 환경변수로 따로 지정하면 같은지 검사한다. 키의 실제 유효성이나 운영 권한까지 보증하지는 않는다.

```sh
HOST=127.0.0.1 PORT=3000 npm run start:node
```

별도 Linux 서버에는 `.output`만 복사하고 해당 폴더에서 다음처럼 실행할 수 있다. 정적 파일 경로에는 `public`만 노출하고 그 외 요청은 Node 서버로 전달한다.

```sh
node --env-file=/etc/jaemiro/runtime.env start.mjs
```

컨테이너를 사용한다면 저장소 루트에서 빌드한다. 마지막 인자는 반드시 Node 빌드의 `.output` 폴더다. 실행용 환경 파일에는 호스트의 127.0.0.1 바인딩 설정을 넣지 않는다.

```sh
docker build -f deploy/Dockerfile -t jaemiro:$(git rev-parse --short HEAD) .output
docker run -d --name jaemiro --restart unless-stopped \\
  --env-file /etc/jaemiro/runtime.env -p 127.0.0.1:3000:3000 \\
  jaemiro:$(git rev-parse --short HEAD)
```

## 4. 공개 전 확인과 복구

- 실제 전환 전에는 운영과 분리한 Supabase 호환 환경에서 Auth와 Storage, `tour-images` 버킷, 관리자 허용 목록, Drizzle 이력과 함수 권한을 검증한다. 서버만 복사해도 기존 DB와 인증 사용자, 사진이 이전되지는 않는다.
- 직접 관리하는 테스트 DB에만 `LOVABLE_DB_MIGRATION_URL`을 별도로 주입하고 `node_modules/.bin/drizzle-kit migrate`로 이력에 없는 변경만 검토·적용한다. 기존 운영 프로젝트에는 이미 0036까지 적용돼 있다. 서버 기동 시 마이그레이션은 실행하지 않는다.
- HTTPS와 리버스 프록시를 준비하고 로그인 복귀, 공개 설문, 날짜 투표, 관리자 권한, 테스트 결제와 취소, 현장 링크를 확인한다. 사이트맵과 공유용 주소는 `src/lib/sitemap.ts`의 `PUBLIC_SITE_ORIGIN`을 사용한다. 현재 대표 도메인은 jaemiro.kr이다.
- 운영 주체를 옮길 때는 한국시간 00시 05분에 `POST /api/public/jobs/finish-past-tours`를 한 곳에서만 호출한다. 인증은 `Authorization: Bearer <LOVABLE_CRON_SECRET>`을 쓴다. 이 작업은 혜택 발급까지 처리하므로 단순 상태 확인에 사용하지 않는다.
- 서버 전환 전 이전 이미지와 DB 백업을 보관한다. 새 서버에서 확인 후 트래픽을 바꾸고 문제가 있으면 이전 버전으로 돌린다. 모임 보류석을 인식하지 못하는 구버전으로 복귀할 때는 먼저 보류석과 미완료 환불을 대조한다. 테이블이나 이력을 삭제해 복구하지 않는다.

[Lovable의 자체 호스팅 안내](https://docs.lovable.dev/tips-tricks/deployment-hosting-ownership) · [모임 데이투어 운영 안내](./group-daytour.md)
