// PIN 해시 만들기·비교하기 (Node 내장 crypto.scrypt 사용)
// 저장 형식: "scrypt$<salt 16진수>$<해시 16진수>"
// 이 파일은 키를 쓰지 않으므로 scripts/seed-students.mjs에서도 그대로 불러 쓴다.
// (그래서 'server-only'를 넣지 않고, 상대 경로 import도 쓰지 않는다)
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

function scryptAsync(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, KEY_LENGTH, (err, derivedKey) => (err ? reject(err) : resolve(derivedKey)));
  });
}

/** PIN을 해시 문자열로 바꾼다. 같은 PIN도 매번 다른 결과가 나온다(무작위 salt). */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await scryptAsync(pin, salt);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

/** 입력한 PIN이 저장된 해시와 맞는지 확인한다. 형식이 이상하면 false. */
export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  if (salt.length !== SALT_BYTES || expected.length !== KEY_LENGTH) return false;

  const actual = await scryptAsync(pin, salt);
  // 걸린 시간으로 힌트가 새지 않도록 항상 끝까지 비교하는 함수 사용
  return timingSafeEqual(actual, expected);
}
