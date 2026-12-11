// 교사 화면 공통 틀 (위쪽 제목 + 로그아웃 버튼)
// ※ 로그인 검사는 여기서 하지 않는다. layout은 페이지를 옮겨 다닐 때 다시 실행되지 않기 때문에
//    각 페이지(requireTeacherPage)와 각 API(requireTeacherApi)에서 따로 확인한다.
import Link from "next/link";
import LogoutButton from "../_components/LogoutButton";

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return (
    <div className="flex flex-1 flex-col bg-sky-50">
      <header className="border-b border-sky-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/teacher" className="text-lg font-extrabold text-sky-800 sm:text-xl">
            오늘의 목표 · 선생님
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
