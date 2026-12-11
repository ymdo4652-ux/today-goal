"use server";
// 교사 로그인·로그아웃 (Server Action: 버튼을 누르면 서버에서 실행되는 함수)
// 브라우저는 Supabase를 직접 부르지 않고, 이 함수들이 서버에서 대신 로그인 처리를 한다.
import { redirect } from "next/navigation";
import { createSupabaseAuthClient } from "@/lib/server/teacher-auth";
import { isTeacherEmail } from "@/lib/server/teacher-email";

export type LoginState = { error: string } | null;

const LOGIN_MESSAGES = {
  empty: "이메일과 비밀번호를 모두 입력해 주세요.",
  wrong: "이메일 또는 비밀번호가 맞지 않아요.",
  server: "잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.",
} as const;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return { error: LOGIN_MESSAGES.empty };
  }
  if (email.length > 200 || password.length > 200) return { error: LOGIN_MESSAGES.wrong };

  try {
    const supabase = await createSupabaseAuthClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) return { error: LOGIN_MESSAGES.wrong };

    // 로그인은 됐지만 담임교사 이메일이 아니면 바로 로그아웃시킨다.
    // 비밀번호가 틀렸을 때와 같은 문장을 보여 줘서, 어느 쪽이 틀렸는지 알 수 없게 한다.
    if (!isTeacherEmail(data.user.email)) {
      await supabase.auth.signOut();
      return { error: LOGIN_MESSAGES.wrong };
    }
  } catch (err) {
    console.error("[teacher login]", err);
    return { error: LOGIN_MESSAGES.server };
  }

  // redirect는 try 밖에서 불러야 한다. (안에서 부르면 catch가 가로챔)
  redirect("/teacher");
}

export async function logout(): Promise<void> {
  try {
    const supabase = await createSupabaseAuthClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("[teacher logout]", err);
  }
  redirect("/teacher/login");
}
