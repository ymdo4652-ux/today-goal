// GET /api/students/[id]/goals — 교사: 학생 한 명의 기록(최근 날짜 순)과 달성률
// [id]는 학생 번호(1~24)다. 예: /api/students/7/goals
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { requireTeacherApi } from "@/lib/server/teacher-auth";
import { MESSAGES, errorResponse, parseNumber } from "@/lib/server/validate";

const MAX_RECORDS = 365;

export async function GET(_request: Request, ctx: RouteContext<"/api/students/[id]/goals">) {
  const denied = await requireTeacherApi();
  if (denied) return denied;

  const number = parseNumber((await ctx.params).id);
  if (number === null) return errorResponse(400, MESSAGES.badNumber);

  try {
    const supabase = getSupabaseAdmin();
    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, number, nickname") // pin_hash는 꺼내지 않는다.
      .eq("number", number)
      .maybeSingle();
    if (studentError) throw studentError;
    if (!student) return errorResponse(404, MESSAGES.studentNotFound);

    const { data: goals, error } = await supabase
      .from("goals")
      .select("id, goal_date, content, achieved, teacher_comment")
      .eq("student_id", student.id)
      .order("goal_date", { ascending: false })
      .limit(MAX_RECORDS);
    if (error) throw error;

    const total = goals.length;
    const achieved = goals.filter((g) => g.achieved === true).length;
    const notYet = goals.filter((g) => g.achieved === false).length;
    const stats = {
      total,
      achieved,
      notYet,
      unchecked: total - achieved - notYet,
      // 달성률(%) = 달성 ÷ 쓴 목표 수. 체크 안 한 날도 포함한다.
      rate: total === 0 ? 0 : Math.round((achieved / total) * 100),
    };

    return Response.json({ student: { number: student.number, nickname: student.nickname }, goals, stats });
  } catch (err) {
    console.error("[GET /api/students/[id]/goals]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}
