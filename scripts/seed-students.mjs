// 학생 24명 등록 스크립트 (선생님 컴퓨터에서 한 번만 실행)
// 실행:        npm run seed
// PIN 새로 만들기: npm run seed -- --reset
//
// - 번호 1~24, 별명 "학생01"~"학생24"
// - PIN 4자리를 무작위로 정해 해시만 DB에 저장
// - 학생에게 나눠 줄 배부표는 pin-list.csv로 저장 (.gitignore에 있어 GitHub에 올라가지 않음)
// - 터미널에는 PIN을 출력하지 않는다
import { randomInt } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { hashPin } from "../lib/server/pin.ts"; // API와 똑같은 해시 방식을 쓰기 위해 같은 파일을 불러온다

const STUDENT_COUNT = 24;
const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = join(projectRoot, "pin-list.csv");
const reset = process.argv.includes("--reset");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("환경변수를 찾지 못했어요. .env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY가 있는지 확인해 주세요.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** 1111, 1234, 4321, 1212처럼 쉽게 맞힐 수 있는 PIN인지 확인 */
function isEasyPin(pin) {
  const d = [...pin].map(Number);
  const allSame = d.every((x) => x === d[0]);
  const ascending = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  const descending = d.every((x, i) => i === 0 || x === d[i - 1] - 1);
  const repeatedPair = pin.slice(0, 2) === pin.slice(2);
  return allSame || ascending || descending || repeatedPair;
}

/** 1000~9999 중 쉬운 PIN과 이미 쓴 PIN을 빼고 무작위로 하나 고른다. (0으로 시작하면 엑셀에서 0이 사라지므로 제외) */
function makePin(used) {
  for (;;) {
    const pin = String(randomInt(1000, 10000));
    if (!isEasyPin(pin) && !used.has(pin)) {
      used.add(pin);
      return pin;
    }
  }
}

async function main() {
  // 1) 이미 등록된 학생이 있으면 실수로 PIN이 바뀌지 않도록 멈춘다
  const { count, error: countError } = await supabase
    .from("students")
    .select("id", { count: "exact", head: true });
  if (countError) throw countError;

  if (count && count > 0 && !reset) {
    console.log(`이미 학생 ${count}명이 등록되어 있어서 멈췄어요.`);
    console.log("모든 학생의 PIN을 새로 만들려면: npm run seed -- --reset");
    return;
  }

  // 2) 학생 정보와 PIN 만들기
  const used = new Set();
  const rows = [];
  const csvLines = ["번호,별명,PIN"];
  for (let number = 1; number <= STUDENT_COUNT; number++) {
    const nickname = `학생${String(number).padStart(2, "0")}`;
    const pin = makePin(used);
    rows.push({ number, nickname, pin_hash: await hashPin(pin) });
    csvLines.push(`${number},${nickname},${pin}`);
  }

  // 3) DB 저장 (같은 번호가 있으면 별명·PIN 해시를 새 값으로 바꿈)
  const { error: upsertError } = await supabase.from("students").upsert(rows, { onConflict: "number" });
  if (upsertError) throw upsertError;

  // 4) 배부표 저장 (﻿: 엑셀에서 한글이 깨지지 않게 하는 표시)
  writeFileSync(csvPath, "﻿" + csvLines.join("\r\n") + "\r\n", "utf8");

  console.log(`학생 ${STUDENT_COUNT}명 등록을 마쳤어요.${reset ? " (PIN을 모두 새로 만들었어요)" : ""}`);
  console.log(`PIN 배부표: ${csvPath}`);
  console.log("이 파일은 학생 PIN이 들어 있으니 출력해서 나눠 준 뒤 지워 주세요.");
}

main().catch((err) => {
  console.error("학생 등록 중 오류가 났어요:", err.message ?? err);
  process.exit(1);
});
