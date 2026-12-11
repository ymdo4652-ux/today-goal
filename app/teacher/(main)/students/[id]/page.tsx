// /teacher/students/[id] 학생 한 명의 기록 모아 보기 (서버 컴포넌트)
// [id]는 학생 번호(1~24)다. 로그인 확인은 <Suspense> 안에서 한다. (Cache Components 규칙)
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireTeacherPage } from "@/lib/server/teacher-auth";
import { parseNumber } from "@/lib/server/validate";
import StudentRecords from "../../../_components/StudentRecords";

export const metadata = { title: "학생 기록 · 오늘의 목표 한 줄" };

export default function StudentRecordsPage({ params }: PageProps<"/teacher/students/[id]">) {
  return (
    <Suspense fallback={<p className="text-base text-sky-700">불러오는 중…</p>}>
      <Records params={params} />
    </Suspense>
  );
}

async function Records({ params }: { params: PageProps<"/teacher/students/[id]">["params"] }) {
  await requireTeacherPage();
  const number = parseNumber((await params).id);
  if (number === null) notFound();
  return <StudentRecords number={number} />;
}
