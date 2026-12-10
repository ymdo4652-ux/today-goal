// 날짜 도우미: '오늘'은 항상 한국 시간(Asia/Seoul) 기준이다.
// Vercel 서버는 UTC로 돌아가므로 toISOString()을 쓰면 아침 9시 전에는 어제 날짜가 나온다.

const kstFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

/** 한국 시간 기준 오늘 날짜를 "YYYY-MM-DD" 형태로 돌려준다. */
export function getTodayKST(): string {
  return kstFormatter.format(new Date());
}

/** "YYYY-MM-DD" 형식이고 실제로 있는 날짜인지 확인한다. (예: 2026-02-30은 false) */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
