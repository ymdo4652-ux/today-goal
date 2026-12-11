// 로그인한 이메일이 담임교사 이메일(TEACHER_EMAIL)인지 비교한다.
// proxy.ts, 로그인 처리, 교사 API가 모두 이 함수 하나를 같이 쓴다.
// 'server-only': 브라우저용 파일에서 실수로 불러오면 빌드가 멈춘다.
import "server-only";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** TEACHER_EMAIL이 비어 있으면 아무도 통과시키지 않는다. */
export function isTeacherEmail(email: string | null | undefined): boolean {
  const teacherEmail = process.env.TEACHER_EMAIL;
  if (!teacherEmail || !email) return false;
  return normalizeEmail(email) === normalizeEmail(teacherEmail);
}
