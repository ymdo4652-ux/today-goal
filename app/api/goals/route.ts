// POST /api/goals — 학생: 번호·PIN 확인 후 오늘 목표 저장(이미 있으면 수정)
// GET  /api/goals?date=YYYY-MM-DD — 교사: 그 날짜 학생 전체 현황
import { getTodayKST, isValidDateString } from "@/lib/date";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { verifyStudent } from "@/lib/server/student-auth";
import { requireTeacherApi } from "@/lib/server/teacher-auth";
import {
  MESSAGES,
  errorResponse,
  parseContent,
  parseNumber,
  parsePin,
  readJsonBody,
} from "@/lib/server/validate";

export async function GET(request: Request) {
  const denied = await requireTeacherApi();
  if (denied) return denied;

  const date = new URL(request.url).searchParams.get("date");
  if (!isValidDateString(date)) return errorResponse(400, MESSAGES.badDate);

  try {
    const supabase = getSupabaseAdmin();
    const [studentsResult, goalsResult] = await Promise.all([
      // pin_hash는 절대 꺼내지 않는다.
      supabase.from("students").select("id, number, nickname").order("number"),
      supabase
        .from("goals")
        .select("id, student_id, content, achieved, teacher_comment, updated_at")
        .eq("goal_date", date),
    ]);
    if (studentsResult.error) throw studentsResult.error;
    if (goalsResult.error) throw goalsResult.error;

    const goalByStudent = new Map(goalsResult.data.map((g) => [g.student_id, g]));
    const students = studentsResult.data.map((s) => {
      const g = goalByStudent.get(s.id);
      return {
        number: s.number,
        nickname: s.nickname,
        goal: g
          ? {
              id: g.id,
              content: g.content,
              achieved: g.achieved,
              teacher_comment: g.teacher_comment,
              updated_at: g.updated_at,
            }
          : null,
      };
    });

    return Response.json({ date, students });
  } catch (err) {
    console.error("[GET /api/goals]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) return errorResponse(400, MESSAGES.badRequest);

  const number = parseNumber(body.number);
  if (number === null) return errorResponse(400, MESSAGES.badNumber);
  const pin = parsePin(body.pin);
  if (pin === null) return errorResponse(400, MESSAGES.badPin);
  const content = parseContent(body.content);
  if (content === null) return errorResponse(400, MESSAGES.badContent);

  try {
    const student = await verifyStudent(number, pin);
    if (!student) return errorResponse(401, MESSAGES.wrongLogin);

    let goal = await saveTodayGoal(student.id, content);
    // 같은 학생이 거의 동시에 두 번 눌러 '새로 넣기'가 겹치면(중복 오류) 한 번만 다시 시도한다.
    if (goal === "duplicate") goal = await saveTodayGoal(student.id, content);
    if (goal === "duplicate") throw new Error("오늘 목표 저장 중 중복이 반복됨");

    return Response.json({ goal });
  } catch (err) {
    console.error("[POST /api/goals]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}

const GOAL_COLUMNS = "content, achieved, goal_date, teacher_comment";

/**
 * 오늘 목표를 저장한다.
 * - 오늘 목표가 없으면 새로 넣는다.
 * - 있으면 내용을 고친다. 내용이 바뀌었으면 달성 체크(achieved)를 '미확인(null)'으로 되돌린다.
 * - 선생님 코멘트(teacher_comment)는 건드리지 않는다.
 * 새로 넣다가 다른 요청과 겹치면 "duplicate"를 돌려준다.
 */
async function saveTodayGoal(studentId: number, content: string) {
  const supabase = getSupabaseAdmin();
  const goalDate = getTodayKST();
  const now = new Date().toISOString();

  const { data: existing, error: findError } = await supabase
    .from("goals")
    .select("id, content")
    .eq("student_id", studentId)
    .eq("goal_date", goalDate)
    .maybeSingle();
  if (findError) throw findError;

  if (existing) {
    const changes =
      existing.content === content
        ? { updated_at: now }
        : { content, achieved: null, updated_at: now };
    const { data, error } = await supabase
      .from("goals")
      .update(changes)
      .eq("id", existing.id)
      .select(GOAL_COLUMNS)
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from("goals")
    .insert({ student_id: studentId, goal_date: goalDate, content })
    .select(GOAL_COLUMNS)
    .single();
  if (error?.code === "23505") return "duplicate" as const; // 23505: 같은 학생·날짜가 이미 있음
  if (error) throw error;
  return data;
}
