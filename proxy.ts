// proxy.ts — /teacher 아래 페이지를 열기 전에 먼저 실행되는 1차 검사 (Next.js 16에서 middleware의 새 이름)
// 1) 로그인 정보(쿠키)가 곧 끝나면 새로 고쳐 둔다.
// 2) 로그인 안 했거나 교사 이메일이 아니면 로그인 화면으로 보낸다.
// ※ 여기는 '빠른 1차 검사'일 뿐이다. 각 교사 페이지와 교사 API가 서버에서 한 번 더 확인한다.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isTeacherEmail } from "@/lib/server/teacher-email";

const LOGIN_PATH = "/teacher/login";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === LOGIN_PATH) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return redirectToLogin(request);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // 새로 고친 로그인 쿠키를 이번 요청과 응답 양쪽에 넣는다.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims(): 쿠키 속 로그인 정보의 서명을 확인하고, 필요하면 새로 고친다.
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;

  if (!data?.claims) return redirectToLogin(request, undefined, response);
  if (!isTeacherEmail(email)) return redirectToLogin(request, "not-teacher", response);

  return response;
}

/** 로그인 화면으로 보낸다. 위에서 고친 로그인 쿠키(있으면)도 같이 옮겨 담는다. */
function redirectToLogin(request: NextRequest, reason?: string, from?: NextResponse) {
  const target = new URL(LOGIN_PATH, request.url);
  if (reason) target.searchParams.set("reason", reason);
  const redirect = NextResponse.redirect(target);
  from?.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/teacher/:path*"],
};
