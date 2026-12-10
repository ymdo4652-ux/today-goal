"use client";
// ① 번호 고르기 + PIN 4자리 입력 → 확인
import { useRef, useState } from "react";
import { postJson } from "@/lib/client/api";
import type { StudentSession, TodayResponse } from "./types";
import { useIdleReset } from "./useIdleReset";
import IdleWarning from "./IdleWarning";

const NUMBERS = Array.from({ length: 24 }, (_, i) => i + 1);

type Props = {
  /** 자동으로 처음 화면에 돌아왔을 때 보여 줄 안내 */
  notice: string | null;
  onSuccess: (session: StudentSession) => void;
  /** 번호·PIN을 넣은 채 2분 동안 아무 입력이 없을 때 부른다 (처음 상태로 지우기) */
  onIdleTimeout: () => void;
};

export default function LoginStep({ notice, onSuccess, onIdleTimeout }: Props) {
  const [number, setNumber] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false); // 아주 빠르게 두 번 눌러도 한 번만 보내기
  const pinInputRef = useRef<HTMLInputElement>(null);

  const canSubmit = number !== null && /^\d{4}$/.test(pin) && !busy;

  // 번호나 PIN을 넣은 채 자리를 뜨면, 다음 학생이 '확인'만 눌러 앞 학생으로 들어갈 수 있다.
  // 그래서 무언가 넣어 둔 상태에서만 2분을 세고, 다 되면 처음 상태로 지운다.
  const secondsLeft = useIdleReset({
    enabled: number !== null || pin !== "",
    paused: busy,
    onTimeout: onIdleTimeout,
  });

  function chooseNumber(n: number) {
    setNumber(n);
    setError(null);
    // 번호를 고르면 바로 PIN 칸으로
    requestAnimationFrame(() => pinInputRef.current?.focus());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || busyRef.current || number === null) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);

    const result = await postJson<TodayResponse>("/api/goals/today", { number, pin });

    busyRef.current = false;
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      setPin("");
      // 칸 잠금이 풀린 다음에 커서를 옮겨야 해서 한 박자 늦춘다.
      requestAnimationFrame(() => pinInputRef.current?.focus());
      return;
    }
    const { student, today, goal } = result.data;
    onSuccess({ number: student.number, pin, nickname: student.nickname, today, goal });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <IdleWarning secondsLeft={secondsLeft} />
      {notice && (
        <p role="status" className="rounded-xl bg-sky-100 px-4 py-3 text-base text-sky-900">
          {notice}
        </p>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-xl font-bold text-sky-900">내 번호를 눌러 주세요</h2>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
          {NUMBERS.map((n) => {
            const selected = n === number;
            return (
              <button
                key={n}
                type="button"
                onClick={() => chooseNumber(n)}
                disabled={busy}
                aria-pressed={selected}
                className={
                  "h-14 rounded-xl text-xl font-bold transition-colors disabled:opacity-60 " +
                  (selected
                    ? "bg-sky-600 text-white"
                    : "border-2 border-sky-200 bg-white text-sky-800 hover:bg-sky-50 active:bg-sky-100")
                }
              >
                {n}
              </button>
            );
          })}
        </div>
      </section>

      {number !== null && (
        <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
          <label htmlFor="pin" className="mb-3 block text-xl font-bold text-sky-900">
            {number}번, PIN 4자리를 입력해 주세요
          </label>
          <input
            ref={pinInputRef}
            id="pin"
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={4}
            value={pin}
            disabled={busy}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
              setError(null);
            }}
            className="h-16 w-full rounded-xl border-2 border-sky-200 bg-white px-4 text-center text-3xl tracking-[0.5em] text-sky-900 outline-none focus:border-sky-500 disabled:opacity-60"
          />

          {error && (
            <p role="alert" className="mt-3 text-base font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="mt-4 h-14 w-full rounded-xl bg-sky-600 text-xl font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-sky-300"
          >
            {busy ? "확인하는 중…" : "확인"}
          </button>
        </section>
      )}
    </form>
  );
}
