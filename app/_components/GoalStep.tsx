"use client";
// ② 오늘의 목표 쓰기 + 하교 전 체크 + 다른 친구로 바꾸기
import { useCallback, useRef, useState } from "react";
import { patchJson, postJson } from "@/lib/client/api";
import { GOAL_MAX_LENGTH, countChars, cutToMax } from "@/lib/goal-length";
import { formatKoreanDate } from "@/lib/korean-date";
import { useIdleReset } from "./useIdleReset";
import IdleWarning from "./IdleWarning";
import type { Goal, StudentSession } from "./types";

type Props = {
  session: StudentSession;
  /** 처음 화면으로 돌아가기. auto=true면 시간이 지나 자동으로 돌아가는 것 */
  onLeave: (auto: boolean) => void;
};

type Message = { kind: "ok" | "error"; text: string } | null;
type Busy = "save" | "check" | null;

/** 서버와 똑같이: 줄바꿈은 띄어쓰기로, 앞뒤 공백 제거 */
function normalize(text: string): string {
  return text.replace(/[\r\n]+/g, " ").trim();
}

export default function GoalStep({ session, onLeave }: Props) {
  const { number, pin, nickname, today } = session;
  const [savedGoal, setSavedGoal] = useState<Goal | null>(session.goal);
  const [draft, setDraft] = useState(session.goal?.content ?? "");
  const [busy, setBusy] = useState<Busy>(null);
  const [saveMessage, setSaveMessage] = useState<Message>(null);
  const [checkMessage, setCheckMessage] = useState<Message>(null);
  const busyRef = useRef(false); // 아주 빠르게 두 번 눌러도 한 번만 보내기

  const onTimeout = useCallback(() => onLeave(true), [onLeave]);
  const secondsLeft = useIdleReset({ paused: busy !== null, onTimeout });

  const cleaned = normalize(draft);
  const remaining = GOAL_MAX_LENGTH - countChars(draft);
  const unchanged = savedGoal !== null && cleaned === savedGoal.content;
  const canSave = busy === null && cleaned.length > 0 && !unchanged;
  const canCheck = busy === null && savedGoal !== null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave || busyRef.current) return;
    busyRef.current = true;
    setBusy("save");
    setSaveMessage(null);
    setCheckMessage(null);

    const result = await postJson<{ goal: Goal }>("/api/goals", { number, pin, content: draft });

    busyRef.current = false;
    setBusy(null);
    if (!result.ok) {
      setSaveMessage({ kind: "error", text: result.error });
      return;
    }
    setSavedGoal(result.data.goal);
    setDraft(result.data.goal.content);
    setSaveMessage({ kind: "ok", text: "오늘의 목표가 저장됐어요!" });
  }

  async function check(achieved: boolean) {
    if (!canCheck || busyRef.current) return;
    busyRef.current = true;
    setBusy("check");
    setCheckMessage(null);

    const result = await patchJson<{ goal: Goal }>("/api/goals/check", { number, pin, achieved });

    busyRef.current = false;
    setBusy(null);
    if (!result.ok) {
      setCheckMessage({ kind: "error", text: result.error });
      return;
    }
    setSavedGoal(result.data.goal);
    setCheckMessage({
      kind: "ok",
      text: achieved ? "'달성했어요'로 체크했어요. 잘했어요!" : "'아직이에요'로 체크했어요. 내일도 힘내요!",
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <IdleWarning secondsLeft={secondsLeft} />

      <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <p className="text-xl font-bold text-sky-900">
          {number}번 {nickname}님, 안녕하세요!
        </p>
        <p className="mt-1 text-lg text-sky-700">{formatKoreanDate(today)}</p>
      </section>

      {savedGoal?.teacher_comment && (
        <section className="rounded-2xl border-2 border-sky-300 bg-sky-100 p-4 sm:p-6">
          <h2 className="text-lg font-bold text-sky-900">💬 선생님 한마디</h2>
          <p className="mt-2 text-lg break-words text-sky-950">{savedGoal.teacher_comment}</p>
        </section>
      )}

      <form onSubmit={save}className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <label htmlFor="goal" className="mb-3 block text-xl font-bold text-sky-900">
          오늘의 목표
        </label>
        <input
          id="goal"
          name="goal"
          type="text"
          autoComplete="off"
          value={draft}
          disabled={busy !== null}
          placeholder="예: 수학 익힘책 두 쪽 풀기"
          onChange={(e) => {
            setDraft(cutToMax(e.target.value));
            setSaveMessage(null);
          }}
          className="h-14 w-full rounded-xl border-2 border-sky-200 bg-white px-4 text-lg text-sky-950 outline-none placeholder:text-sky-300 focus:border-sky-500 disabled:opacity-60"
        />
        <p className={"mt-2 text-right text-base " + (remaining <= 10 ? "font-bold text-sky-700" : "text-sky-600")}>
          남은 글자: {remaining}자
        </p>

        {savedGoal !== null && !unchanged && cleaned.length > 0 && (
          <p className="mt-1 text-base text-sky-700">고친 내용은 &lsquo;고치기&rsquo;를 눌러야 저장돼요.</p>
        )}

        {saveMessage && (
          <p
            role={saveMessage.kind === "error" ? "alert" : "status"}
            className={
              "mt-3 rounded-xl px-4 py-3 text-base font-medium " +
              (saveMessage.kind === "ok" ? "bg-sky-100 text-sky-900" : "bg-red-50 text-red-600")
            }
          >
            {saveMessage.text}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSave}
          className="mt-4 h-14 w-full rounded-xl bg-sky-600 text-xl font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-sky-300"
        >
          {busy === "save" ? "저장하는 중…" : savedGoal ? "고치기" : "저장하기"}
        </button>
      </form>

      <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-sky-900">하교 전 체크</h2>
        <p className="mt-1 text-base text-sky-700">
          {savedGoal ? "오늘의 목표를 달성했나요?" : "목표를 먼저 저장해 주세요."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <CheckButton
            label="달성했어요"
            selected={savedGoal?.achieved === true}
            disabled={!canCheck}
            onClick={() => check(true)}
          />
          <CheckButton
            label="아직이에요"
            selected={savedGoal?.achieved === false}
            disabled={!canCheck}
            onClick={() => check(false)}
          />
        </div>
        {busy === "check" && <p className="mt-3 text-base text-sky-700">체크하는 중…</p>}
        {checkMessage && (
          <p
            role={checkMessage.kind === "error" ? "alert" : "status"}
            className={
              "mt-3 rounded-xl px-4 py-3 text-base font-medium " +
              (checkMessage.kind === "ok" ? "bg-sky-100 text-sky-900" : "bg-red-50 text-red-600")
            }
          >
            {checkMessage.text}
          </p>
        )}
      </section>

      <button
        type="button"
        onClick={() => onLeave(false)}
        disabled={busy !== null}
        className="h-14 w-full rounded-xl border-2 border-sky-600 bg-white text-xl font-bold text-sky-700 transition-colors hover:bg-sky-50 disabled:opacity-50"
      >
        다른 친구로 바꾸기
      </button>
    </div>
  );
}

function CheckButton({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={
        "h-14 rounded-xl text-lg font-bold transition-colors disabled:opacity-50 " +
        (selected
          ? "bg-sky-600 text-white"
          : "border-2 border-sky-200 bg-white text-sky-800 hover:bg-sky-50")
      }
    >
      {selected ? `✓ ${label}` : label}
    </button>
  );
}
