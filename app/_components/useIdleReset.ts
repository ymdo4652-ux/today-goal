"use client";
// 아무 입력이 없으면 처음 화면으로 돌아가게 하는 타이머.
// 교실 태블릿을 여러 학생이 돌려 쓰므로, 앞 학생이 그냥 자리를 떠나도
// 다음 학생이 앞 학생의 목표를 고칠 수 없게 한다.
import { useEffect, useRef, useState } from "react";

/** 이만큼 아무 입력이 없으면 처음 화면으로 돌아간다. (시험할 때만 잠깐 줄여 보세요) */
export const IDLE_LIMIT_MS = 2 * 60 * 1000; // 2분
/** 돌아가기 이만큼 전부터 "곧 처음 화면으로 돌아가요" 안내를 보여 준다. */
export const IDLE_WARNING_MS = 20 * 1000; // 20초

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "input"] as const;

type Options = {
  /** false면 시간을 세지 않는다. (예: 첫 화면에서 아직 아무것도 안 넣었을 때) 기본값 true */
  enabled?: boolean;
  /** true인 동안(저장·체크 요청 중)은 시간을 세지 않는다. 끝나면 처음부터 다시 센다. */
  paused: boolean;
  /** 시간이 다 되면 부르는 함수 */
  onTimeout: () => void;
};

/**
 * 남은 초를 돌려준다. 안내를 보여 줄 때(마지막 20초)만 숫자이고, 그 전에는 null.
 * 화면을 누르거나 글을 입력하면 처음부터 다시 센다.
 */
export function useIdleReset({ enabled = true, paused, onTimeout }: Options): number | null {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastActivityRef = useRef(0);
  const pausedRef = useRef(paused);
  const onTimeoutRef = useRef(onTimeout);
  const firedRef = useRef(false);

  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  // 요청이 시작되거나 끝날 때마다 '마지막 입력 시각'을 지금으로 바꾼다.
  // → 요청 중에는 멈추고, 응답이 오면 거기서부터 다시 2분.
  useEffect(() => {
    pausedRef.current = paused;
    lastActivityRef.current = Date.now();
  }, [paused]);

  // 켜지는 순간부터 2분을 센다. 꺼지면 타이머와 입력 감지를 모두 정리한다.
  useEffect(() => {
    if (!enabled) return;
    lastActivityRef.current = Date.now();
    firedRef.current = false;

    const onActivity = () => {
      lastActivityRef.current = Date.now();
      setSecondsLeft(null);
    };

    // '지금 − 마지막 입력'으로 계산한다. 태블릿 화면이 꺼졌다 켜져서 타이머가 늦게 돌아도
    // 다시 확인하는 순간 2분이 넘었으면 바로 처음 화면으로 간다.
    const check = () => {
      if (firedRef.current) return;
      if (pausedRef.current) {
        lastActivityRef.current = Date.now();
        setSecondsLeft(null);
        return;
      }
      const left = IDLE_LIMIT_MS - (Date.now() - lastActivityRef.current);
      if (left <= 0) {
        firedRef.current = true;
        setSecondsLeft(null);
        onTimeoutRef.current();
      } else if (left <= IDLE_WARNING_MS) {
        setSecondsLeft(Math.ceil(left / 1000));
      } else {
        setSecondsLeft(null);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") check();
    };

    for (const name of ACTIVITY_EVENTS) document.addEventListener(name, onActivity, true);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(check, 1000);

    return () => {
      for (const name of ACTIVITY_EVENTS) document.removeEventListener(name, onActivity, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
      setSecondsLeft(null); // 다시 켜질 때 지난 남은 초가 잠깐 보이지 않게
    };
  }, [enabled]);

  return enabled ? secondsLeft : null;
}
