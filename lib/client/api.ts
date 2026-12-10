// 브라우저에서 우리 서버의 /api/...만 부르는 도우미.
// Supabase를 직접 부르지 않는다. 서버가 보낸 { error } 문장은 그대로 화면에 보여 준다.

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

const NETWORK_ERROR = "인터넷 연결을 확인하고 다시 시도해 주세요.";
const REQUEST_TIMEOUT_MS = 15 * 1000;
const UNKNOWN_ERROR = "잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.";

async function send<T>(method: "POST" | "PATCH", path: `/api/${string}`, body: unknown): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      // 응답이 15초 넘게 안 오면 실패로 처리한다. (끝없이 기다리면 버튼 잠금과 자동 초기화도 멈추기 때문)
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // 응답이 JSON이 아니면 아래에서 일반 문장으로 바꾼다.
  }

  if (res.ok && data && typeof data === "object") return { ok: true, data: data as T };

  const message =
    data && typeof data === "object" && typeof (data as { error?: unknown }).error === "string"
      ? (data as { error: string }).error
      : UNKNOWN_ERROR;
  return { ok: false, error: message };
}

export function postJson<T>(path: `/api/${string}`, body: unknown) {
  return send<T>("POST", path, body);
}

export function patchJson<T>(path: `/api/${string}`, body: unknown) {
  return send<T>("PATCH", path, body);
}
