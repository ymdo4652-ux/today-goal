// 학생 확인: 번호 + PIN이 맞는지 서버에서 검사한다.
import "server-only";
import { getSupabaseAdmin } from "./supabase";
import { hashPin, verifyPin } from "./pin";

export type VerifiedStudent = { id: number; number: number; nickname: string };

// 없는 번호일 때도 해시 비교를 한 번 해서, 응답 시간으로 "번호가 틀렸는지" 알 수 없게 한다.
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  if (!dummyHash) dummyHash = hashPin(String(Math.random()));
  return dummyHash;
}

/**
 * 번호와 PIN이 맞으면 학생 정보를, 틀리면 null을 돌려준다.
 * DB 오류가 나면 예외를 던진다(API에서 500으로 처리).
 */
export async function verifyStudent(number: number, pin: string): Promise<VerifiedStudent | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("students")
    .select("id, number, nickname, pin_hash")
    .eq("number", number)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    await verifyPin(pin, await getDummyHash());
    return null;
  }

  const ok = await verifyPin(pin, data.pin_hash);
  return ok ? { id: data.id, number: data.number, nickname: data.nickname } : null;
}
