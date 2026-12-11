// POST /api/goals/today — 학생: 번호·PIN 확인 후 오늘 날짜와 오늘 쓴 목표(없으면 null)를 돌려준다.
// PIN이 주소(URL)에 남지 않도록 GET이 아니라 POST 본문으로 받는다.
import { getTodayKST } from "@/lib/date";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { verifyStudent } from "@/lib/server/student-auth";
import {
  MESSAGES,
  errorResponse,
  parseNumber,
  parsePin,
  readJsonBody,
} from "@/lib/server/validate";

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return errorResponse(400, MESSAGES.badRequest);

  const number = parseNumber(body.number);
  if (number === null) return errorResponse(400, MESSAGES.badNumber);
  const pin = parsePin(body.pin);
  if (pin === null) return errorResponse(400, MESSAGES.badPin);

  try {
    const student = await verifyStudent(number, pin);
    if (!student) return errorResponse(401, MESSAGES.wrongLogin);

    const today = getTodayKST();
    const { data: goal, error } = await getSupabaseAdmin()
      .from("goals")
      .select("content, achieved, goal_date, teacher_comment")
      .eq("student_id", student.id)
      .eq("goal_date", today)
      .maybeSingle();
    if (error) throw error;

    return Response.json({
      student: { number: student.number, nickname: student.nickname },
      today,
      goal, // 오늘 쓴 목표가 없으면 null
    });
  } catch (err) {
    console.error("[POST /api/goals/today]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}
