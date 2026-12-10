// 서버 전용 Supabase 연결 (service role 키 사용)
// 'server-only': 브라우저용 코드에서 이 파일을 불러오면 빌드가 멈춰서 키가 새는 것을 막는다.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** API Route에서만 쓰는 DB 클라이언트. RLS를 건너뛰므로 절대 브라우저로 보내지 않는다. */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    // 서버 로그에만 남는 오류. 화면에는 API가 일반 문장으로 바꿔서 보여 준다.
    throw new Error("Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)가 없습니다.");
  }

  client = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
