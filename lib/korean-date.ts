// 화면에 날짜를 보여 주는 도우미 (학생·교사 화면 공통)
// "YYYY-MM-DD" 글자만 다루고 시간대 계산은 하지 않는다. ('오늘'은 서버의 lib/date.ts가 정한다)

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-12-10" → "2026년 12월 10일 (목)" */
export function formatKoreanDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}년 ${m}월 ${d}일 (${weekday})`;
}

/** "2026-12-10"에 n일을 더한 날짜 (n이 음수면 이전 날짜) */
export function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  // UTC 기준으로 계산했으니 UTC 값으로 바로 글자를 만든다. ('오늘'을 구하는 용도가 아님)
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${mm}-${dd}`;
}
