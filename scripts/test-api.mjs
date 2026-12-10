// 학생 API 시험 스크립트 (선생님 컴퓨터에서 실행)
// 사용법: 개발 서버(npm run dev)를 켠 뒤, 다른 창에서
//   node scripts/test-api.mjs 번호 PIN
// 예) node scripts/test-api.mjs 24 1234
// - PIN은 이 창에만 입력되고 파일이나 Claude 화면에는 남지 않습니다.
// - 시험이 끝나면 그 학생의 오늘 목표가 1개 저장된 상태로 남습니다.

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";
const [, , numArg, pinArg] = process.argv;

if (!numArg || !/^\d{4}$/.test(pinArg ?? "")) {
  console.log("사용법: node scripts/test-api.mjs 번호 PIN   (예: node scripts/test-api.mjs 24 1234)");
  process.exit(1);
}
const number = Number(numArg);
const pin = pinArg;
const wrongPin = String((Number(pin) + 1) % 10000).padStart(4, "0");

async function call(method, path, body) {
  try {
    const res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let data = null;
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  } catch {
    console.log(`\n서버에 연결할 수 없어요. 다른 창에서 npm run dev가 켜져 있는지 확인하세요. (${BASE})`);
    process.exit(1);
  }
}

const results = [];
async function test(name, expected, method, path, body, extraCheck) {
  const { status, data } = await call(method, path, body);
  let ok = status === expected;
  let note = data?.error ?? (data?.goal ? `content="${data.goal.content}", achieved=${data.goal.achieved}` : "");
  if (ok && extraCheck) {
    const msg = extraCheck(data);
    if (msg) { ok = false; note = msg; }
  }
  results.push({ 시험: name, 기대: expected, 실제: status, 결과: ok ? "통과" : "실패", 내용: note });
  return data;
}

await test("1. 목표 저장", 200, "POST", "/api/goals", { number, pin, content: "책 30쪽 읽기" });
await test("2. 같은 날 목표 수정", 200, "POST", "/api/goals", { number, pin, content: "책 40쪽 읽기" },
  (d) => (d?.goal?.content === "책 40쪽 읽기" ? null : "수정된 내용이 돌아오지 않았어요"));
await test("3. 달성 체크", 200, "PATCH", "/api/goals/check", { number, pin, achieved: true },
  (d) => (d?.goal?.achieved === true ? null : "achieved가 true가 아니에요"));
await test("4. 내용 바꾸면 미확인으로", 200, "POST", "/api/goals", { number, pin, content: "책 50쪽 읽기" },
  (d) => (d?.goal?.achieved === null ? null : `achieved가 null이 아니에요 (${d?.goal?.achieved})`));
await test("5. 줄바꿈은 띄어쓰기로", 200, "POST", "/api/goals", { number, pin, content: "책 읽기\n30쪽" },
  (d) => (d?.goal?.content === "책 읽기 30쪽" ? null : `저장된 내용: "${d?.goal?.content}"`));
await test("6. 틀린 PIN", 401, "POST", "/api/goals", { number, pin: wrongPin, content: "시험" });
await test("7. 없는 번호(25)", 400, "POST", "/api/goals", { number: 25, pin, content: "시험" });
await test("8. 61자 목표", 400, "POST", "/api/goals", { number, pin, content: "가".repeat(61) });
await test("9. 공백만 있는 목표", 400, "POST", "/api/goals", { number, pin, content: "    " });
await test("10. PIN에 글자 섞임", 400, "POST", "/api/goals", { number, pin: "12a4", content: "시험" });
await test("11. 달성 값이 이상함", 400, "PATCH", "/api/goals/check", { number, pin, achieved: "yes" });

console.table(results);
const failed = results.filter((r) => r.결과 === "실패").length;
console.log(failed === 0 ? "\n모든 시험 통과!" : `\n실패 ${failed}개 — 위 표의 '내용' 칸을 확인하세요.`);
