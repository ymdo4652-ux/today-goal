// 학생 화면에서 같이 쓰는 자료 모양

/** 서버가 돌려주는 오늘 목표 (achieved: true=달성, false=아직, null=아직 체크 안 함) */
export type Goal = {
  content: string;
  achieved: boolean | null;
  goal_date: string;
  teacher_comment: string | null; // 선생님 코멘트 (없으면 null)
};

/** POST /api/goals/today 응답 */
export type TodayResponse = {
  student: { number: number; nickname: string };
  today: string; // "YYYY-MM-DD" (한국 시간 기준, 서버가 계산)
  goal: Goal | null;
};

/** 번호·PIN 확인이 끝난 학생 정보. 화면 메모리에만 있고 '다른 친구로 바꾸기'에서 지운다. */
export type StudentSession = {
  number: number;
  pin: string;
  nickname: string;
  today: string;
  goal: Goal | null;
};
