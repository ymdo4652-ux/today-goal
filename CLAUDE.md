# 오늘의 목표 한 줄 — 프로젝트 규칙

## 프로젝트 개요
- 초등학교 6학년 1개 학급(학생 24명)이 아침 활동 시간에 '오늘의 목표'를 한 줄 쓰고, 담임교사가 모아 보는 웹앱.
- 사용자: 학생(태블릿·크롬북으로 접속, 6학년 수준), 교사 1명.
- 작업하는 사람은 코딩 초보인 초등 교사다. 설명은 쉬운 한국어로, 전문 용어는 한 줄 풀이를 붙인다.

## 기술 스택 (바꾸지 말 것)
- Next.js는 16 버전이다. 코드를 쓰기 전에 @AGENTS.md 의 안내대로 `node_modules/next/dist/docs/`의 해당 문서를 먼저 확인한다.
- Next.js (App Router) + TypeScript + Tailwind CSS
- 백엔드: Next.js API Routes (`app/api/**/route.ts`)
- DB·인증: Supabase (Postgres + Auth), 패키지 `@supabase/supabase-js`, `@supabase/ssr`
- 배포: Vercel / 저장소: GitHub
- 새 라이브러리는 꼭 필요할 때만, 추가하기 전에 이유를 먼저 말하고 허락을 받는다.

## 핵심 기능
1. 학생: 번호(1~24) + PIN 4자리로 확인 → 오늘의 목표 한 줄 작성·수정 (하루 1개, 60자 이내)
2. 학생: 하교 전 "목표 달성했나요?" 자기 체크 (달성 / 아직)
3. 교사: 로그인 → 오늘 현황판(24칸, 제출·미제출 한눈에) / 날짜별 조회 / 학생별 기록 모아 보기
4. 교사: 목표에 짧은 칭찬 코멘트 달기, 부적절한 글 삭제

## 화면 (app/)
- `/` 학생 작성 화면 (번호 선택 + PIN + 목표 입력)
- `/teacher/login` 교사 로그인
- `/teacher` 오늘 현황판 (날짜 바꾸기 가능)
- `/teacher/students/[id]` 학생 한 명의 기록 모아 보기

## API (app/api/)
| 경로 | 메서드 | 누가 | 하는 일 |
|---|---|---|---|
| /api/goals | POST | 학생 | 번호·PIN 확인 후 오늘 목표 저장(있으면 수정) |
| /api/goals/today | POST | 학생 | 번호·PIN 확인 후 오늘 날짜(한국 시간)와 오늘 쓴 목표(없으면 null) 돌려주기 |
| /api/goals/check | PATCH | 학생 | 번호·PIN 확인 후 오늘 목표 달성 여부 저장 |
| /api/goals?date=YYYY-MM-DD | GET | 교사 | 그 날짜 24명 현황 |
| /api/goals/[id] | PATCH | 교사 | 코멘트 저장 |
| /api/goals/[id] | DELETE | 교사 | 목표 삭제 |
| /api/students/[id]/goals | GET | 교사 | 학생 한 명의 기록 목록 |

## DB (supabase/schema.sql이 기준)
- `students`: id, number(1~24, unique), nickname(별명), pin_hash, created_at
- `goals`: id, student_id(FK), goal_date, content(1~60자), achieved(null=미확인), teacher_comment, created_at, updated_at, unique(student_id, goal_date)
- 테이블 구조를 바꾸면 schema.sql도 같이 고친다.

## 반드시 지킬 규칙
### 보안·키
- 브라우저는 DB에 직접 접근하지 않는다. 모든 DB 읽기·쓰기는 API Route에서 서버용 클라이언트(service role key)로 한다.
- `SUPABASE_SERVICE_ROLE_KEY`는 서버 파일(`app/api/**`, `lib/server/**`)과 선생님 컴퓨터에서만 실행하는 스크립트(`scripts/**`)에서만 쓴다. `"use client"` 파일이나 `NEXT_PUBLIC_` 변수에 절대 넣지 않는다.
- 키·비밀번호를 코드에 직접 쓰지 않는다. 항상 `process.env`로 읽는다. `.env.local`은 커밋하지 않는다.
- 두 테이블 모두 RLS를 켜 두고 정책은 만들지 않는다 (= anon 키로는 아무것도 못 읽음).
- 교사 API는 Supabase Auth 세션을 서버에서 확인하고, 로그인 이메일이 `TEACHER_EMAIL`과 같을 때만 허용한다. 아니면 401/403.

### 입력 검증 (API에서 반드시)
- 번호: 1~24 정수. PIN: 숫자 4자리. 목표: 앞뒤 공백 제거 후 1~60자. 코멘트: 0~100자. 날짜: YYYY-MM-DD.
- PIN은 해시(Node `crypto.scrypt`)로만 저장·비교한다. 평문 저장 금지.
- PIN이 틀리면 "번호 또는 PIN이 맞지 않아요"처럼 어느 쪽이 틀렸는지 알려 주지 않는다.
- 오류 응답 형식은 `{ error: "학생이 이해할 수 있는 한국어 문장" }`으로 통일한다. 서버 내부 오류 내용을 화면에 그대로 보여 주지 않는다.

### 날짜·시간대
- '오늘'은 항상 한국 시간(Asia/Seoul) 기준이다. Vercel 서버는 UTC로 돌아가므로 `new Date().toISOString().slice(0,10)`을 쓰면 안 된다.
- 오늘 날짜는 `lib/date.ts`의 함수 하나로만 구한다: `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())`

### 개인정보
- 학생 실명·전화번호를 저장하거나 테스트 데이터로 쓰지 않는다. 화면에는 번호와 별명만 보인다.

### 화면·사용성
- 6학년이 읽기 쉬운 말투(존댓말, 짧은 문장). 버튼은 크게(태블릿 터치), 모바일 화면에서도 깨지지 않게.
- 저장 성공·실패를 화면에 꼭 알려 준다. 로딩 중에는 버튼을 막아 두 번 저장되지 않게 한다.
- 색과 글꼴은 하나의 톤으로 통일한다 (Tailwind 기본 팔레트 중 한 가지 주색).

## 작업 방식
- 큰 작업은 먼저 계획을 보여 주고 확인을 받은 뒤 진행한다.
- 기능 하나를 끝내면 `reviewer` 서브에이전트로 점검한 뒤 커밋을 제안한다.
- 커밋 메시지는 한국어로 무엇을 했는지 적는다. 예: `feat: 학생 목표 작성 API와 입력 검증 추가`. "update"만 쓰지 않는다.
- 내가 직접 해야 하는 일(Supabase 대시보드 설정, Vercel 환경변수 입력 등)은 단계별로 클릭 순서를 알려 준다.
- 명령어는 Windows(PowerShell) 기준으로 안내한다.
