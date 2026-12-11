// /teacher/login 교사 로그인 화면 (서버 컴포넌트)
// 로그인 정보(쿠키)와 주소 값(searchParams)을 읽는 부분은 <Suspense> 안에 둔다. (Cache Components 규칙)
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTeacherStatus } from "@/lib/server/teacher-auth";
import LoginForm from "./LoginForm";

export const metadata = { title: "선생님 로그인 · 오늘의 목표 한 줄" };

export default function TeacherLoginPage({ searchParams }: PageProps<"/teacher/login">) {
  return (
    <main className="flex-1 bg-sky-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <h1 className="mb-6 text-center text-2xl font-extrabold text-sky-800 sm:text-3xl">선생님 로그인</h1>
        <Suspense fallback={<p className="text-center text-base text-sky-700">불러오는 중…</p>}>
          <LoginArea searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginArea({ searchParams }: { searchParams: PageProps<"/teacher/login">["searchParams"] }) {
  // 이미 교사로 로그인해 있으면 현황판으로 바로 보낸다.
  if ((await getTeacherStatus()) === "ok") redirect("/teacher");

  const { reason } = await searchParams;
  const notice = reason === "not-teacher" ? "선생님 계정으로만 들어올 수 있어요. 다시 로그인해 주세요." : null;
  return <LoginForm notice={notice} />;
}
