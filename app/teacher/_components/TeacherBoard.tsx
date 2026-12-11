"use client";
// 현황판: 날짜 고르기 + 요약 + 학생 24칸. 칸을 누르면 목표 창(GoalDialog)이 열린다.
// 데이터는 모두 /api/goals?date= 로 받는다. (Supabase를 직접 부르지 않음)
import { useEffect, useState } from "react";
import { getJson } from "@/lib/client/api";
import { addDays, formatKoreanDate } from "@/lib/korean-date";
import GoalDialog from "./GoalDialog";
import { STATE_STYLE, goalState, type BoardResponse, type TeacherGoal } from "./types";
import { useAuthRedirect } from "./useAuthRedirect";

type Loaded = { key: string; data: BoardResponse | null; error: string | null };

export default function TeacherBoard({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const [reloadCount, setReloadCount] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [selected, setSelected] = useState<number | null>(null); // 고른 학생 번호
  const redirectIfLoggedOut = useAuthRedirect();

  const requestKey = `${date}#${reloadCount}`;
  const loading = loaded?.key !== requestKey;

  useEffect(() => {
    let cancelled = false;
    getJson<BoardResponse>(`/api/goals?date=${date}`).then((result) => {
      if (cancelled || redirectIfLoggedOut(result)) return;
      setLoaded(
        result.ok
          ? { key: requestKey, data: result.data, error: null }
          : { key: requestKey, data: null, error: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [date, requestKey, redirectIfLoggedOut]);

  // 새 날짜를 불러오는 동안에도 이전 화면을 흐리게 남겨 두어 화면이 덜 깜빡이게 한다.
  const data = loaded?.data ?? null;
  const students = data?.students ?? [];
  const submitted = students.filter((s) => s.goal).length;
  const achieved = students.filter((s) => s.goal?.achieved === true).length;
  const selectedStudent = students.find((s) => s.number === selected) ?? null;

  /** 창에서 코멘트 저장·삭제를 하면 현황판 칸도 바로 바꾼다. */
  function updateGoal(number: number, goal: TeacherGoal | null) {
    setLoaded((prev) =>
      prev?.data
        ? {
            ...prev,
            data: {
              ...prev.data,
              students: prev.data.students.map((s) => (s.number === number ? { ...s, goal } : s)),
            },
          }
        : prev,
    );
  }

  function changeDate(next: string) {
    if (!next || next > today) return; // 앞으로 올 날짜는 고르지 않는다.
    setSelected(null);
    setDate(next);
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-sky-900 sm:text-2xl">{formatKoreanDate(date)}</h1>
          {date === today && <p className="text-sm font-medium text-sky-600">오늘</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => changeDate(addDays(date, -1))} className={navButton}>
            ◀ 이전
          </button>
          <label className="sr-only" htmlFor="board-date">
            날짜 고르기
          </label>
          <input
            id="board-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => changeDate(e.target.value)}
            className="h-11 rounded-xl border-2 border-sky-200 px-3 text-base text-sky-950 outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={() => changeDate(addDays(date, 1))}
            disabled={date >= today}
            className={navButton}
          >
            다음 ▶
          </button>
          <button type="button" onClick={() => changeDate(today)} disabled={date === today} className={navButton}>
            오늘
          </button>
          <button type="button" onClick={() => setReloadCount((n) => n + 1)} disabled={loading} className={navButton}>
            새로 고침
          </button>
        </div>
      </section>

      {data && (
        <section className="grid grid-cols-3 gap-3 text-center">
          <Summary label="제출" value={`${submitted}명`} />
          <Summary label="미제출" value={`${students.length - submitted}명`} />
          <Summary label="달성" value={`${achieved}명`} />
        </section>
      )}

      <Legend />

      {loading && <p className="text-base text-sky-700">불러오는 중…</p>}
      {!loading && loaded?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-medium text-red-600">
          {loaded.error}
        </p>
      )}
      {!loading && data && students.length === 0 && (
        <p className="text-base text-sky-700">등록된 학생이 없어요. 학생 등록 스크립트를 먼저 실행해 주세요.</p>
      )}

      {data && (
        <ul
          className={
            "grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6 " + (loading ? "opacity-50" : "")
          }
        >
          {students.map((s) => {
            const style = STATE_STYLE[goalState(s.goal)];
            return (
              <li key={s.number}>
                <button
                  type="button"
                  onClick={() => setSelected(s.number)}
                  disabled={loading}
                  className={
                    "flex h-full min-h-28 w-full flex-col items-start gap-1 rounded-xl p-3 text-left transition-transform hover:scale-[1.02] " +
                    style.cell
                  }
                >
                  <span className="text-lg font-extrabold">{s.number}번</span>
                  <span className="w-full truncate text-sm">{s.nickname}</span>
                  <span className="mt-auto text-sm font-bold">{style.label}</span>
                  {s.goal?.teacher_comment && <span className="text-xs">💬 코멘트</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selectedStudent && (
        <GoalDialog
          key={`${date}-${selectedStudent.number}`}
          date={date}
          student={selectedStudent}
          onChange={(goal) => updateGoal(selectedStudent.number, goal)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

const navButton =
  "h-11 rounded-xl border-2 border-sky-200 bg-white px-3 text-base font-bold text-sky-800 transition-colors hover:bg-sky-50 disabled:opacity-40";

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <p className="text-sm text-sky-600">{label}</p>
      <p className="text-2xl font-extrabold text-sky-900">{value}</p>
    </div>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-2 text-sm" aria-label="칸 색 안내">
      {(["none", "submitted", "achieved", "notYet"] as const).map((state) => (
        <li key={state} className={"rounded-lg px-2 py-1 font-bold " + STATE_STYLE[state].badge}>
          {STATE_STYLE[state].label}
        </li>
      ))}
    </ul>
  );
}
