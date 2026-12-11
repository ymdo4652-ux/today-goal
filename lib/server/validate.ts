// API 입력 검사와 오류 응답 도우미
// 오류 응답은 항상 { error: "학생이 이해할 수 있는 한국어 문장" } 형식으로 보낸다.
import { COMMENT_MAX_LENGTH, GOAL_MAX_LENGTH, countChars } from "@/lib/goal-length";

export const MESSAGES = {
  badRequest: "보낸 내용을 읽을 수 없어요. 다시 시도해 주세요.",
  badNumber: "번호는 1부터 24까지 골라 주세요.",
  badPin: "PIN은 숫자 4자리로 입력해 주세요.",
  badContent: "목표는 1자 이상 60자 이하로 써 주세요.",
  badAchieved: "'달성' 또는 '아직' 중에서 골라 주세요.",
  wrongLogin: "번호 또는 PIN이 맞지 않아요.",
  serverError: "잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.",
  // 교사용
  badDate: "날짜는 YYYY-MM-DD 형식으로 골라 주세요.",
  badComment: "코멘트는 100자 이하로 써 주세요.",
  badGoalId: "목표 번호가 올바르지 않아요.",
  goalNotFound: "목표를 찾을 수 없어요. 이미 지워졌을 수 있어요.",
  studentNotFound: "그 번호의 학생이 없어요.",
} as const;

export function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

/** 요청 본문을 JSON 객체로 읽는다. 실패하면 null. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/** 번호: 1~24 정수. 숫자나 숫자 문자열("7") 모두 받는다. */
export function parseNumber(value: unknown): number | null {
  const n = typeof value === "string" && /^\d{1,2}$/.test(value) ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 24 ? n : null;
}

/** PIN: 숫자 4자리 문자열. */
export function parsePin(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}$/.test(value) ? value : null;
}

/** 목표: 줄바꿈은 띄어쓰기로 바꾸고, 앞뒤 공백을 지운 뒤 1~60자. (한글·이모지도 한 글자로 센다) */
export function parseContent(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/[\r\n]+/g, " ").trim();
  const length = countChars(trimmed);
  return length >= 1 && length <= GOAL_MAX_LENGTH ? trimmed : null;
}

/**
 * 코멘트: 앞뒤 공백을 지운 뒤 0~100자. 빈 코멘트는 null(코멘트 지우기)로 저장한다.
 * 형식이 틀리면 undefined.
 */
export function parseComment(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (countChars(trimmed) > COMMENT_MAX_LENGTH) return undefined;
  return trimmed.length === 0 ? null : trimmed;
}

/** 목표 id: 주소에 들어온 양의 정수 (예: "15") */
export function parseGoalId(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d{0,15}$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

/** 달성 여부: true(달성) 또는 false(아직)만. */
export function parseAchieved(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}
