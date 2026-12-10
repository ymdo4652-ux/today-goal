// pin-list.csv의 PIN과 DB에 저장된 해시가 맞는지 점검 (PIN은 화면에 출력하지 않음)
// 실행: node --env-file=.env.local scripts/check-pins.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { verifyPin } from "../lib/server/pin.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("환경변수를 찾지 못했어요. node --env-file=.env.local scripts/check-pins.mjs 로 실행해 주세요.");
  process.exit(1);
}

let csv;
try {
  csv = readFileSync(join(root, "pin-list.csv"), "utf8").replace(/^﻿/, "");
} catch {
  console.error("pin-list.csv를 찾지 못했어요.");
  process.exit(1);
}
const pins = new Map();
for (const line of csv.split(/\r?\n/).slice(1)) {
  const [num, , pin] = line.split(",");
  if (num && pin) pins.set(Number(num), pin.trim());
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase.from("students").select("number, pin_hash").order("number");
if (error) {
  console.error("DB를 읽지 못했어요:", error.message);
  process.exit(1);
}

let ok = 0;
const bad = [];
for (const s of data) {
  const pin = pins.get(s.number);
  if (pin && (await verifyPin(pin, s.pin_hash))) ok++;
  else bad.push(s.number);
}
console.log(`DB 학생 ${data.length}명, 배부표 ${pins.size}줄`);
console.log(`PIN이 맞는 학생: ${ok}명`);
if (bad.length) console.log(`맞지 않는 번호: ${bad.join(", ")}`);
console.log(bad.length === 0 ? "→ 배부표와 DB가 일치해요. 시험할 때 PIN을 잘못 입력했을 가능성이 커요." : "→ 배부표와 DB가 달라요.");
