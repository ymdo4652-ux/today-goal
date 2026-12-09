# 오늘의 목표 한 줄

초등학교 6학년 학생 24명이 아침 활동 시간에 '오늘의 목표'를 한 줄 쓰고, 담임교사가 모아 보며 칭찬 코멘트를 남기는 웹앱입니다.

- 배포 주소: https://
- 사용 기술: Next.js, TypeScript, Tailwind CSS, Next.js API Routes, Supabase(Postgres·Auth), Vercel

## 해결하려는 문제
(종이 목표 카드는 모아 보기와 누적 확인이 어렵다 등 2~3줄)

## 주요 기능
1. 학생: 번호와 PIN으로 오늘의 목표 작성·수정, 하교 전 달성 체크
2. 교사: 오늘 현황판(24명 제출 여부), 날짜별·학생별 기록 모아 보기
3. 교사: 칭찬 코멘트, 부적절한 글 삭제

## 화면 / API / DB
(CLAUDE.md 표 요약)

## 보안
- 브라우저는 DB에 직접 접근하지 않고, 서버 API만 service role 키로 접근
- RLS 활성화(정책 없음), 교사 API는 로그인 + 교사 이메일 확인
- PIN은 해시로 저장, 키는 .env.local / Vercel 환경변수로 관리
- 학생 실명 대신 번호·별명만 사용

## 실행 방법
1. `npm install`
2. `.env.example`을 `.env.local`로 복사해 값 입력
3. Supabase SQL Editor에서 `supabase/schema.sql` 실행
4. `node scripts/seed-students.mjs` (학생 24명과 PIN 배부표 생성)
5. `npm run dev` → http://localhost:3000

## AI 활용 기록
[docs/AI활용기록.md](docs/AI활용기록.md)
