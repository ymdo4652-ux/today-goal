"use client";
// 로그아웃 버튼. 누르면 서버의 logout 함수가 로그인 쿠키를 지우고 로그인 화면으로 보낸다.
import { useFormStatus } from "react-dom";
import { logout } from "../actions";

export default function LogoutButton() {
  return (
    <form action={logout}>
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 rounded-xl border-2 border-sky-600 bg-white px-4 text-base font-bold text-sky-700 transition-colors hover:bg-sky-50 disabled:opacity-50"
    >
      {pending ? "로그아웃 중…" : "로그아웃"}
    </button>
  );
}
