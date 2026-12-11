"use client";
// 학생 한 명의 기록(최근 순)과 달성률. 데이터는 /api/students/[번호]/goals 로 받는다.
import { useEffect, useState } from "react";
import Link from "next/link";
import { getJson } from "@/lib/client/api";
import { formatKoreanDate } from "@/lib/korean-date";
import { STATE_STYLE, goalState, type StudentRecordsResponse } from "./types";
import { useAuthRedirect } from "./useAuthRedirect";

type Loaded = { data: StudentRecordsResponse | null; error: string | null };

export default function StudentRecords({ number }: { number: number }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const redirectIfLoggedOut = useAuthRedirect();

  useEffect(() => {
    let cancelled = false;
    getJson<StudentRecordsResponse>(`/api/students/${number}/goals`).then((result) => {
      if (cancelled || redirectIfLoggedOut(result)) return;
      setLoaded(result.ok ? { data: result.data, error: null } : { data: null, error: result.error });
    });
    return () => {
      cancelled = true;
    };
  }, [number, redirectIfLoggedOut]);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/teacher" className="text-base font-bold text-sky-700 underline-offset-4 hover:underline">
        ← 현황판으로
      </Link>

      {!loaded && <p className="text-base text-sky-700">불러오는 중…</p>}
      {loaded?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-medium text-red-600">
          {loaded.error}
        </p>
      )}
      {loaded?.data && <Records data={loaded.data} />}
    </div>
  );
}

function Records({ data }: { data: StudentRecordsResponse }) {
  const { student, goals, stats } = data;
  return (
    <>
      <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        <h1 className="text-2xl font-extrabold text-sky-900">
          {student.number}번 {student.nickname}
        </h1>
        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <p className="text-base font-bold text-sky-800">달성률</p>
            <p className="text-3xl font-extrabold text-sky-700">{stats.rate}%</p>
          </div>
          <div
            className="mt-2 h-4 w-full overflow-hidden rounded-full bg-sky-100"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stats.rate}
            aria-label="달성률"
          >
            <div className="h-full rounded-full bg-sky-600" style={{ width: `${stats.rate}%` }} />
          </div>
          <p className="mt-2 text-sm text-sky-700">
            쓴 목표 {stats.total}개 중 달성 {stats.achieved} · 아직 {stats.notYet} · 체크 안 함 {stats.unchecked}
          </p>
        </div>
      </section>

      {goals.length === 0 ? (
        <p className="text-base text-sky-700">아직 쓴 목표가 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {goals.map((g) => {
            const style = STATE_STYLE[goalState(g)];
            return (
              <li key={g.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-sky-600">{formatKoreanDate(g.goal_date)}</p>
                  <span className={"shrink-0 rounded-lg px-2 py-1 text-sm font-bold " + style.badge}>
                    {style.label}
                  </span>
                </div>
                <p className="mt-2 text-lg break-words text-sky-950">{g.content}</p>
                {g.teacher_comment && (
                  <p className="mt-2 rounded-xl bg-sky-50 px-3 py-2 text-base break-words text-sky-800">
                    💬 {g.teacher_comment}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
