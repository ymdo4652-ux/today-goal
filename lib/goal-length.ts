// 목표 글자 수 규칙 (서버 API와 학생 화면이 같이 쓴다)
// 한글·이모지도 한 글자로 센다. 그래서 text.length 대신 [...text].length를 쓴다.

export const GOAL_MAX_LENGTH = 60;
export const COMMENT_MAX_LENGTH = 100; // 선생님 코멘트

/** 글자 수를 센다. (이모지 😀도 1글자) */
export function countChars(text: string): number {
  return [...text].length;
}

/** 최대 글자 수를 넘으면 뒤를 잘라 낸다. */
export function cutToMax(text: string, max = GOAL_MAX_LENGTH): string {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max).join("") : text;
}
