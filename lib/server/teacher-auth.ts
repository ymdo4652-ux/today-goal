// 교사 로그인 확인 도우미 (서버 전용)
// - 로그인 정보는 Supabase Auth가 쿠키에 담아 둔다. (@supabase/ssr)
// - 여기서 쓰는 Supabase 연결은 "로그인 확인"에만 쓴다. 테이블 읽기·쓰기는 getSupabaseAdmin()으로만 한다.
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { MESSAGES, errorResponse } from "@/lib/server/validate";
import { isTeacherEmail } from "@/lib/server/teacher-email";

export const TEACHER_MESSAGES = {
  needLogin: "선생님 로그인이 필요해요. 다시 로그인해 주세요.",
  notTeacher: "선생님 계정으로만 볼 수 있어요.",
} as const;

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/** 요청마다 새로 만드는 로그인 확인용 Supabase 연결 (anon 키 + 쿠키) */
export async function createSupabaseAuthClient(store?: CookieStore) {
  const cookieStore = store ?? (await cookies());
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)가 없습니다.");
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // 페이지를 그리는 중(Server Component)에는 쿠키를 쓸 수 없다.
          // 로그인 정보 새로 고침은 proxy.ts가 맡으므로 여기서는 무시해도 된다.
        }
      },
    },
  });
}

/** error: Supabase에 연결이 안 되는 등 확인 자체를 못 한 경우 (로그아웃과 구분) */
export type TeacherStatus = "ok" | "no-login" | "not-teacher" | "error";

/** 지금 요청한 사람이 교사인지 Supabase Auth 서버에 직접 물어서 확인한다. */
export async function getTeacherStatus(): Promise<TeacherStatus> {
  // cookies()는 try 밖에서 읽는다. (Next.js가 보내는 '요청 시점에 다시 그려라' 신호를 catch가 삼키지 않도록)
  const cookieStore = await cookies();
  try {
    const supabase = await createSupabaseAuthClient(cookieStore);
    // getUser(): 쿠키만 믿지 않고 Supabase에 "이 로그인 정보가 진짜인가?"를 확인한다.
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      // 연결 문제(잠깐 실패)는 로그아웃이 아니라 오류로 처리한다.
      if (isAuthRetryableFetchError(error)) {
        console.error("[teacher-auth]", error);
        return "error";
      }
      return "no-login";
    }
    if (!data.user) return "no-login";
    return isTeacherEmail(data.user.email) ? "ok" : "not-teacher";
  } catch (err) {
    console.error("[teacher-auth]", err);
    return "error";
  }
}

/** 교사 페이지 맨 위에서 부른다. 교사가 아니면 로그인 화면으로 보낸다. */
export async function requireTeacherPage(): Promise<void> {
  const status = await getTeacherStatus();
  if (status === "no-login") redirect("/teacher/login");
  if (status === "not-teacher") redirect("/teacher/login?reason=not-teacher");
  if (status === "error") throw new Error("교사 로그인 확인 실패 (Supabase 연결 문제)");
}

/** 교사 API 맨 위에서 부른다. 교사면 null, 아니면 401/403/500 응답을 돌려준다. */
export async function requireTeacherApi(): Promise<Response | null> {
  const status = await getTeacherStatus();
  if (status === "no-login") return errorResponse(401, TEACHER_MESSAGES.needLogin);
  if (status === "not-teacher") return errorResponse(403, TEACHER_MESSAGES.notTeacher);
  if (status === "error") return errorResponse(500, MESSAGES.serverError);
  return null;
}
