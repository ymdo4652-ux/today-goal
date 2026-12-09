-- 오늘의 목표 한 줄 — DB 설계
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 Run

-- 학생: 실명 대신 번호와 별명만 저장
create table if not exists students (
  id          bigint generated always as identity primary key,
  number      smallint not null unique check (number between 1 and 24),
  nickname    text not null check (char_length(nickname) between 1 and 10),
  pin_hash    text not null,                      -- PIN 4자리를 해시한 값 (평문 저장 금지)
  created_at  timestamptz not null default now()
);

-- 목표: 학생 1명당 하루 1개
create table if not exists goals (
  id               bigint generated always as identity primary key,
  student_id       bigint not null references students(id) on delete cascade,
  goal_date        date not null,                 -- 한국 시간 기준 날짜
  content          text not null check (char_length(content) between 1 and 60),
  achieved         boolean,                       -- null: 아직 체크 안 함, true: 달성, false: 아직
  teacher_comment  text check (char_length(teacher_comment) <= 100),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (student_id, goal_date)
);

create index if not exists goals_goal_date_idx on goals (goal_date);

-- 접근 제한: RLS를 켜고 정책은 만들지 않는다
-- → 브라우저의 anon 키로는 읽기·쓰기 모두 불가
-- → 서버(API Route)의 service role 키로만 접근
alter table students enable row level security;
alter table goals    enable row level security;

-- 권한: 서버(service_role)만 두 테이블을 쓰고, 브라우저용 역할(anon, authenticated)은 막는다
-- (Supabase 새 프로젝트는 테이블을 자동으로 공개하지 않을 수 있으므로 명시적으로 허용)
grant select, insert, update, delete on students, goals to service_role;
revoke all on students, goals from anon, authenticated;
