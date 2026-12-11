"use client";
// 교사 API가 401(로그인 필요)·403(교사 아님)을 돌려주면 로그인 화면으로 보낸다.
// (로그인한 지 오래되어 로그인 정보가 끝난 경우 등)
import { useCallback } from "react";
import { useRouter } from "next/navigation";

export function useAuthRedirect() {
  const router = useRouter();
  /** 로그인 화면으로 보냈으면 true */
  return useCallback(
    (result: { ok: boolean; status?: number }) => {
      if (!result.ok && (result.status === 401 || result.status === 403)) {
        router.replace("/teacher/login");
        return true;
      }
      return false;
    },
    [router],
  );
}
