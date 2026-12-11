# 오늘의 목표 한 줄

초등학교 6학년 학생 24명이 아침 활동 시간에 '오늘의 목표'를 한 줄 쓰고, 담임교사가 모아 보며 칭찬 코멘트를 남기는 웹앱입니다.

- 배포 주소: https://today-goal-rho.vercel.app
- 사용 기술: Next.js 16(App Router), TypeScript, Tailwind CSS, Next.js API Routes, Supabase(Postgres·Auth), Vercel

## 해결하려는 문제
- 종이 목표 카드는 쉽게 잃어버리고, 한 학생이 그동안 쓴 목표를 모아 보기 어렵습니다.
- 누가 아직 안 썼는지, 목표를 달성했는지 담임교사가 한눈에 확인하기 어렵습니다.
- 칭찬 한마디를 남기려 해도 24명 카드를 일일이 찾아 써야 합니다.

## 주요 기능
1. 학생: 번호와 PIN으로 확인한 뒤 오늘의 목표 작성·수정(하루 1개, 60자 이내), 하교 전 달성 체크(달성 / 아직)
2. 학생: 선생님이 남긴 코멘트를 오늘 목표 화면에서 확인
3. 교사: 오늘 현황판(24칸, 미제출·제출·달성·아직을 색과 글자로 구분), 날짜 바꿔 보기, 학생별 기록과 달성률
4. 교사: 칭찬 코멘트(100자 이내) 달기, 부적절한 글 삭제(삭제 전 확인 창)

## 화면 / API / DB

### 화면
| 주소 | 누가 | 하는 일 |
|---|---|---|
| `/` | 학생 | 번호 선택 + PIN 확인 → 오늘의 목표 쓰기·고치기, 하교 전 체크, 선생님 코멘트 보기. 2분 동안 입력이 없으면 처음 화면으로 돌아감 |
| `/teacher/login` | 교사 | 이메일·비밀번호 로그인 |
| `/teacher` | 교사 | 오늘 현황판. 날짜 바꾸기, 칸을 누르면 목표 내용·코멘트 저장·삭제 |
| `/teacher/students/[번호]` | 교사 | 학생 한 명의 기록(최근 순)과 달성률 |

`/teacher` 아래 화면은 로그인한 교사(`TEACHER_EMAIL`과 같은 이메일)만 볼 수 있고, 아니면 로그인 화면으로 이동합니다.

### API
| 경로 | 메서드 | 누가 | 하는 일 |
|---|---|---|---|
| `/api/goals` | POST | 학생 | 번호·PIN 확인 후 오늘 목표 저장(있으면 수정) |
| `/api/goals/today` | POST | 학생 | 번호·PIN 확인 후 오늘 날짜(한국 시간)와 오늘 쓴 목표(없으면 null) 돌려주기 |
| `/api/goals/check` | PATCH | 학생 | 번호·PIN 확인 후 오늘 목표 달성 여부 저장 |
| `/api/goals?date=YYYY-MM-DD` | GET | 교사 | 그 날짜 학생 전체 현황 |
| `/api/goals/[id]` | PATCH | 교사 | 코멘트 저장(빈 값이면 코멘트 지우기) |
| `/api/goals/[id]` | DELETE | 교사 | 목표 삭제 |
| `/api/students/[번호]/goals` | GET | 교사 | 학생 한 명의 기록 목록과 달성률 |

- 학생 API는 PIN이 주소에 남지 않도록 모두 요청 본문(body)으로 받습니다.
- 교사 API는 로그인하지 않으면 401, 교사 이메일이 아니면 403을 돌려줍니다.
- 오류는 항상 `{ "error": "한국어 문장" }` 모양으로 돌려줍니다.

### DB (`supabase/schema.sql` 기준)
| 표 | 칸 | 설명 |
|---|---|---|
| `students` | `id`, `number`(1~24, 겹치지 않음), `nickname`(별명), `pin_hash`, `created_at` | 실명 대신 번호와 별명만 저장. PIN은 해시값만 저장 |
| `goals` | `id`, `student_id`(학생 연결), `goal_date`, `content`(1~60자), `achieved`(null=체크 안 함), `teacher_comment`(100자 이내), `created_at`, `updated_at` | 학생 1명당 하루 1개(`student_id`+`goal_date`가 겹치지 않음) |

## 보안
- 브라우저는 DB에 직접 접근하지 않고, 서버 API만 service role 키로 접근합니다.
- 두 표 모두 RLS(행 단위 접근 제한)를 켜고 정책은 만들지 않았습니다. 그래서 브라우저용 공개 키로는 아무것도 읽을 수 없습니다.
- 교사 확인은 여러 곳에서 합니다: `proxy.ts`(페이지 열기 전 1차 검사), 각 교사 페이지, 각 교사 API에서 로그인과 교사 이메일을 다시 확인합니다.
- PIN은 해시(`crypto.scrypt`)로만 저장합니다. PIN이나 교사 비밀번호가 틀리면 어느 쪽이 틀렸는지 알려 주지 않습니다.
- 키는 `.env.local`(GitHub에 올리지 않음)과 Vercel 환경변수로만 관리합니다.
- '오늘'은 항상 한국 시간(Asia/Seoul) 기준으로 서버가 계산합니다.
- 학생 실명 대신 번호·별명만 사용합니다.

## 실행 방법
명령어는 Windows PowerShell 기준입니다. Node.js는 22.18 이상이 필요합니다. (학생 등록 스크립트가 `.ts` 파일을 바로 불러오기 때문)

1. 패키지 설치
   ```powershell
   npm install
   ```
2. 환경변수 파일 만들기: `.env.example`을 복사해 `.env.local`로 이름을 바꾸고, 실제 값을 넣습니다.
   ```powershell
   Copy-Item .env.example .env.local
   ```
   | 변수 | 어디서 찾나 |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase 대시보드 → Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 같은 곳의 publishable(anon) 키 |
   | `SUPABASE_SERVICE_ROLE_KEY` | 같은 곳의 secret(service_role) 키. 서버 전용, 절대 공개 금지 |
   | `TEACHER_EMAIL` | 교사 로그인에 쓸 이메일 |
3. DB 만들기: Supabase 대시보드 → SQL Editor에 `supabase/schema.sql` 내용을 붙여 넣고 Run을 누릅니다.
4. 교사 계정 만들기: Supabase 대시보드 → Authentication → Users → Add user에서 `TEACHER_EMAIL`과 같은 이메일로 만들고 "Auto Confirm User"를 체크합니다. 아무나 가입하지 못하게 Authentication → Sign In / Providers에서 "Allow new users to sign up"을 끕니다.
5. 학생 24명 등록
   ```powershell
   npm run seed
   ```
   - 번호 1~24, 별명 `학생01`~`학생24`로 등록하고 PIN을 무작위로 만듭니다.
   - 학생에게 나눠 줄 PIN 배부표는 프로젝트 폴더의 `pin-list.csv`로 저장됩니다. (GitHub에 올라가지 않음. 나눠 준 뒤 지우세요)
   - 이미 학생이 있으면 멈춥니다. 모든 PIN을 새로 만들려면 `npm run seed -- --reset`
6. 개발 서버 실행
   ```powershell
   npm run dev
   ```
   학생 화면은 http://localhost:3000, 교사 화면은 http://localhost:3000/teacher/login 입니다.
7. API 시험 스크립트 (선택): 개발 서버를 켠 채로 **다른 PowerShell 창**에서 실행합니다.
   ```powershell
   node scripts/test-api.mjs 번호
   ```
   - `번호` 자리에 시험할 학생 번호(1~24)를 넣습니다.
   - 실행하면 그 학생의 PIN을 화면에서 물어봅니다. 입력한 글자는 화면에 보이지 않고, PIN은 명령어에 쓰지 않습니다.
   - 학생 API 시험 14개와, 로그인 없이 교사 API를 부르면 401이 나오는지 확인하는 시험 4개를 합니다.
   - 실제 DB를 쓰므로 그 학생의 오늘 목표가 바뀝니다. 학생들이 쓰기 전(수업 전)에만 실행하세요.
   - 실수로 배포된 사이트에 시험하지 않도록 내 컴퓨터(localhost) 주소에서만 실행됩니다.

## AI 활용 기록
[docs/AI활용기록.md](docs/AI활용기록.md)
