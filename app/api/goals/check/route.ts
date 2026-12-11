// PATCH /api/goals/check — 학생: 번호·PIN 확인 후 오늘 목표의 달성 여부 저장
import { getTodayKST } from "@/lib/date";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { verifyStudent } from "@/lib/server/student-auth";
import {
  MESSAGES,
  errorResponse,
  parseAchieved,
  parseNumber,
  parsePin,
  readJsonBody,
} from "@/lib/server/validate";

export async function PATCH(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return errorResponse(400, MESSAGES.badRequest);

  const number = parseNumber(body.number);
  if (number === null) return errorResponse(400, MESSAGES.badNumber);
  const pin = parsePin(body.pin);
  if (pin === null) return errorResponse(400, MESSAGES.badPin);
  const achieved = parseAchieved(body.achieved);
  if (achieved === null) return errorResponse(400, MESSAGES.badAchieved);

  try {
    const student = await verifyStudent(number, pin);
    if (!student) return errorResponse(401, MESSAGES.wrongLogin);

    const { data, error } = await getSupabaseAdmin()
      .from("goals")
      .update({ achieved, updated_at: new Date().toISOString() })
      .eq("student_id", student.id)
      .eq("goal_date", getTodayKST())
      .select("content, achieved, goal_date, teacher_comment")
      .maybeSingle();

    if (error) throw error;
    if (!data) return errorResponse(404, "오늘 목표를 먼저 써 주세요.");
    return Response.json({ goal: data });
  } catch (err) {
    console.error("[PATCH /api/goals/check]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}
