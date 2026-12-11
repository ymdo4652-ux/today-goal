// PATCH  /api/goals/[id] — 교사: 목표에 코멘트 저장 (빈 코멘트면 지우기)
// DELETE /api/goals/[id] — 교사: 부적절한 목표 삭제
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { requireTeacherApi } from "@/lib/server/teacher-auth";
import { MESSAGES, errorResponse, parseComment, parseGoalId, readJsonBody } from "@/lib/server/validate";

export async function PATCH(request: Request, ctx: RouteContext<"/api/goals/[id]">) {
  const denied = await requireTeacherApi();
  if (denied) return denied;

  const id = parseGoalId((await ctx.params).id);
  if (id === null) return errorResponse(400, MESSAGES.badGoalId);

  const body = await readJsonBody(request);
  if (!body) return errorResponse(400, MESSAGES.badRequest);
  const comment = parseComment(body.comment);
  if (comment === undefined) return errorResponse(400, MESSAGES.badComment);

  try {
    // updated_at은 학생이 글을 고친 시각이므로 코멘트 저장 때는 바꾸지 않는다.
    const { data, error } = await getSupabaseAdmin()
      .from("goals")
      .update({ teacher_comment: comment })
      .eq("id", id)
      .select("id, content, achieved, teacher_comment, updated_at")
      .maybeSingle();
    if (error) throw error;
    if (!data) return errorResponse(404, MESSAGES.goalNotFound);
    return Response.json({ goal: data });
  } catch (err) {
    console.error("[PATCH /api/goals/[id]]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/goals/[id]">) {
  const denied = await requireTeacherApi();
  if (denied) return denied;

  const id = parseGoalId((await ctx.params).id);
  if (id === null) return errorResponse(400, MESSAGES.badGoalId);

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("goals")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return errorResponse(404, MESSAGES.goalNotFound);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/goals/[id]]", err);
    return errorResponse(500, MESSAGES.serverError);
  }
}
