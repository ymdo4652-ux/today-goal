"use client";
// 교사 로그인 폼. 실제 로그인은 서버의 login 함수(Server Action)가 한다.
import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export default function LoginForm({ notice }: { notice: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  const message = state?.error ?? notice;

  return (
    <form action={action} className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <label htmlFor="email" className="mb-2 block text-lg font-bold text-sky-900">
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={pending}
          className="h-12 w-full rounded-xl border-2 border-sky-200 px-4 text-lg text-sky-950 outline-none focus:border-sky-500 disabled:opacity-60"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-lg font-bold text-sky-900">
          비밀번호
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={pending}
          className="h-12 w-full rounded-xl border-2 border-sky-200 px-4 text-lg text-sky-950 outline-none focus:border-sky-500 disabled:opacity-60"
        />
      </div>

      {message && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-medium text-red-600">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-xl bg-sky-600 text-xl font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-sky-300"
      >
        {pending ? "로그인하는 중…" : "로그인"}
      </button>
    </form>
  );
}
