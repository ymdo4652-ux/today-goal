// 교사 화면에서 같이 쓰는 자료 모양 (교사 API 응답과 같은 모양)

export type TeacherGoal = {
  id: number;
  content: string;
  achieved: boolean | null; // true=달성, false=아직, null=체크 안 함
  teacher_comment: string | null;
  updated_at: string;
};

/** GET /api/goals?date= 응답 */
export type BoardResponse = {
  date: string;
  students: { number: number; nickname: string; goal: TeacherGoal | null }[];
};

export type BoardStudent = BoardResponse["students"][number];

/** GET /api/students/[id]/goals 응답 */
export type StudentRecordsResponse = {
  student: { number: number; nickname: string };
  goals: {
    id: number;
    goal_date: string;
    content: string;
    achieved: boolean | null;
    teacher_comment: string | null;
  }[];
  stats: { total: number; achieved: number; notYet: number; unchecked: number; rate: number };
};

export type GoalState = "none" | "submitted" | "achieved" | "notYet";

export function goalState(goal: { achieved: boolean | null } | null): GoalState {
  if (!goal) return "none";
  if (goal.achieved === true) return "achieved";
  if (goal.achieved === false) return "notYet";
  return "submitted";
}

/** 상태별 글자와 색 (색만으로 구분하지 않도록 글자도 함께 보여 준다) */
export const STATE_STYLE: Record<GoalState, { label: string; cell: string; badge: string }> = {
  none: {
    label: "미제출",
    cell: "border-2 border-dashed border-sky-200 bg-white text-sky-400",
    badge: "border border-dashed border-sky-300 bg-white text-sky-500",
  },
  submitted: {
    label: "제출",
    cell: "border-2 border-sky-200 bg-sky-100 text-sky-900",
    badge: "bg-sky-100 text-sky-800",
  },
  achieved: {
    label: "✓ 달성",
    cell: "border-2 border-sky-600 bg-sky-600 text-white",
    badge: "bg-sky-600 text-white",
  },
  notYet: {
    label: "아직",
    cell: "border-4 border-sky-400 bg-sky-200 text-sky-950",
    badge: "border-2 border-sky-400 bg-sky-200 text-sky-950",
  },
};
