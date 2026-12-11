"use client";
// 현황판에서 학생 칸을 누르면 뜨는 창: 목표 보기, 코멘트 저장, 목표 삭제
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { deleteJson, patchJson } from "@/lib/client/api";
import { COMMENT_MAX_LENGTH, countChars, cutToMax } from "@/lib/goal-length";
import { formatKoreanDate } from "@/lib/korean-date";
import { STATE_STYLE, goalState, type BoardStudent, type TeacherGoal } from "./types";
import { useAuthRedirect } from "./useAuthRedirect";

type Props = {
  date: string;
  student: BoardStudent;
  /** 코멘트 저장(바뀐 목표) 또는 삭제(null) 뒤에 현황판을 고치도록 알려 준다. */
  onChange: (goal: TeacherGoal | null) => void;
  onClose: () => void;
};

type Message = { kind: "ok" | "error"; text: string } | null;

export default function GoalDialog({ date, student, onChange, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busyRef = useRef(false); // 아주 빠르게 두 번 눌러도 한 번만 보내기
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const goal = student.goal;
  const [draft, setDraft] = useState(goal?.teacher_comment ?? "");
  const redirectIfLoggedOut = useAuthRedirect();

  // 창을 열면 화면 가운데에 띄운다. (<dialog>는 Esc 키로도 닫힌다)
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const remaining = COMMENT_MAX_LENGTH - countChars(draft);
  const unchanged = draft.trim() === (goal?.teacher_comment ?? "");

  async function saveComment(e: React.FormEvent) {
    e.preventDefault();
    if (!goal || unchanged || busyRef.current) return;
    busyRef.current = true;
    setBusy("save");
    setMessage(null);

    const result = await patchJson<{ goal: TeacherGoal }>(`/api/goals/${goal.id}`, { comment: draft });

    busyRef.current = false;
    setBusy(null);
    if (redirectIfLoggedOut(result)) return;
    if (!result.ok) {
      setMessage({ kind: "error", text: result.error });
      return;
    }
    onChange(result.data.goal);
    setDraft(result.data.goal.teacher_comment ?? "");
    setMessage({
      kind: "ok",
      text: result.data.goal.teacher_comment ? "코멘트를 저장했어요." : "코멘트를 지웠어요.",
    });
  }

  async function deleteGoal() {
    if (!goal || busyRef.current) return;
    const ok = window.confirm(
      `${student.number}번 ${student.nickname}의 ${formatKoreanDate(date)} 목표를 삭제할까요?\n삭제하면 되돌릴 수 없어요.`,
    );
    if (!ok) return;
    busyRef.current = true;
    setBusy("delete");
    setMessage(null);

    const result = await deleteJson<{ ok: true }>(`/api/goals/${goal.id}`);

    busyRef.current = false;
    setBusy(null);
    if (redirectIfLoggedOut(result)) return;
    if (!result.ok) {
      setMessage({ kind: "error", text: result.error });
      return;
    }
    onChange(null);
    setDraft("");
    setMessage({ kind: "ok", text: "목표를 삭제했어요." });
  }

  const style = STATE_STYLE[goalState(goal)];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="goal-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white p-0 shadow-xl backdrop:bg-sky-950/40"
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="goal-dialog-title" className="text-xl font-extrabold text-sky-900">
              {student.number}번 {student.nickname}
            </h2>
            <p className="text-sm text-sky-600">{formatKoreanDate(date)}</p>
          </div>
          <span className={"shrink-0 rounded-lg px-2 py-1 text-sm font-bold " + style.badge}>{style.label}</span>
        </div>

        {goal ? (
          <p className="rounded-xl bg-sky-50 px-4 py-3 text-lg break-words text-sky-950">{goal.content}</p>
        ) : (
          <p className="rounded-xl bg-sky-50 px-4 py-3 text-base text-sky-700">이 날은 목표를 쓰지 않았어요.</p>
        )}

        {goal && (
          <form onSubmit={saveComment} className="flex flex-col gap-2">
            <label htmlFor="comment" className="text-base font-bold text-sky-900">
              칭찬 코멘트
            </label>
            <textarea
              id="comment"
              rows={3}
              value={draft}
              disabled={busy !== null}
              placeholder="예: 끝까지 해낸 모습이 멋져요!"
              onChange={(e) => {
                setDraft(cutToMax(e.target.value, COMMENT_MAX_LENGTH));
                setMessage(null);
              }}
              className="w-full resize-none rounded-xl border-2 border-sky-200 px-3 py-2 text-base text-sky-950 outline-none placeholder:text-sky-300 focus:border-sky-500 disabled:opacity-60"
            />
            <p className="text-right text-sm text-sky-600">남은 글자: {remaining}자</p>
            <button
              type="submit"
              disabled={busy !== null || unchanged}
              className="h-12 rounded-xl bg-sky-600 text-lg font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-sky-300"
            >
              {busy === "save" ? "저장하는 중…" : draft.trim() === "" ? "코멘트 지우기" : "코멘트 저장"}
            </button>
          </form>
        )}

        {message && (
          <p
            role={message.kind === "error" ? "alert" : "status"}
            className={
              "rounded-xl px-4 py-3 text-base font-medium " +
              (message.kind === "ok" ? "bg-sky-100 text-sky-900" : "bg-red-50 text-red-600")
            }
          >
            {message.text}
          </p>
        )}

        <div className="flex flex-col gap-2 border-t border-sky-100 pt-4 sm:flex-row-reverse sm:justify-between">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={busy !== null}
            className="h-12 rounded-xl border-2 border-sky-600 bg-white px-5 text-base font-bold text-sky-700 hover:bg-sky-50 disabled:opacity-50"
          >
            닫기
          </button>
          <Link
            href={`/teacher/students/${student.number}`}
            className="flex h-12 items-center justify-center rounded-xl px-3 text-base font-bold text-sky-700 underline-offset-4 hover:underline"
          >
            이 학생 기록 보기 →
          </Link>
          {goal && (
            <button
              type="button"
              onClick={deleteGoal}
              disabled={busy !== null}
              className="h-12 rounded-xl border-2 border-red-300 bg-white px-4 text-base font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {busy === "delete" ? "삭제하는 중…" : "목표 삭제"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
