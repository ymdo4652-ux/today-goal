// /teacher 오늘 현황판 (서버 컴포넌트)
// 이 프로젝트는 Cache Components가 켜져 있어서, 쿠키(로그인 정보)를 읽는 부분은 <Suspense> 안에 둬야 한다.
import { Suspense } from "react";
import { getTodayKST } from "@/lib/date";
import { requireTeacherPage } from "@/lib/server/teacher-auth";
import TeacherBoard from "../_components/TeacherBoard";

export const metadata = { title: "현황판 · 오늘의 목표 한 줄" };

export default function TeacherPage() {
  return (
    <Suspense fallback={<p className="text-base text-sky-700">불러오는 중…</p>}>
      <Board />
    </Suspense>
  );
}

async function Board() {
  await requireTeacherPage();
  // '오늘'은 서버에서 한국 시간으로 구해 넘긴다.
  return <TeacherBoard today={getTodayKST()} />;
}
