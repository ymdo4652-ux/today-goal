"use client";
// 학생 화면 전체: ① 번호·PIN 확인 → ② 오늘의 목표 쓰기
// 번호·PIN·글은 이 화면의 메모리(state)에만 두고, 주소(URL)나 브라우저 저장소에는 남기지 않는다.
import { useCallback, useState } from "react";
import LoginStep from "./LoginStep";
import GoalStep from "./GoalStep";
import type { StudentSession } from "./types";

export default function StudentApp() {
  const [session, setSession] = useState<StudentSession | null>(null);
  // 숫자가 바뀌면 단계 화면을 새로 만들어서, 안에 있던 입력값까지 모두 지운다.
  const [resetKey, setResetKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const leave = useCallback((auto: boolean) => {
    setSession(null);
    setResetKey((k) => k + 1);
    setNotice(auto ? "한동안 입력이 없어서 처음 화면으로 돌아왔어요." : null);
  }, []);

  if (!session) {
    return (
      <LoginStep
        key={resetKey}
        notice={notice}
        onIdleTimeout={() => leave(true)}
        onSuccess={(s) => {
          setNotice(null);
          setSession(s);
        }}
      />
    );
  }

  return <GoalStep key={resetKey} session={session} onLeave={leave} />;
}
