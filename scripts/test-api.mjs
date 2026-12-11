// 학생 API 시험 스크립트 (선생님 컴퓨터에서 선생님이 직접 실행. Claude에게 맡기지 않기)
// 사용법: 개발 서버(npm run dev)를 켠 뒤, 다른 PowerShell 창에서
//   node scripts/test-api.mjs 번호
// 예) node scripts/test-api.mjs 24
//
// - PIN은 명령어에 쓰지 않고, 실행한 뒤 화면에서 입력합니다. 입력한 글자는 화면에 보이지 않습니다.
//   그래서 PIN이 PowerShell 입력 기록(ConsoleHost_history.txt)에 남지 않습니다.
//   (명령어 `node scripts/test-api.mjs 24`와 학생 번호는 기록에 남습니다)
// - 개발 서버도 .env.local의 실제 DB를 씁니다. 시험하면 그 학생의 오늘 목표가 바뀌고,
//   달성 체크가 '미확인'으로 돌아갑니다. 학생들이 쓰기 전(수업 전)에만 시험하세요.
// - 실수로 배포된 사이트에 시험하지 않도록 localhost 주소에서만 실행됩니다.

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";
const USAGE = "사용법: node scripts/test-api.mjs 번호   (번호는 1~24, 예: node scripts/test-api.mjs 24)";
const BAD_PIN_FORMAT = "12a4"; // '숫자 4자리가 아닌 PIN' 시험용 값 (실제 PIN 아님)

// 1) 번호 검사: 1~24 숫자가 아니면 사용법을 보여 주고 멈춤
const numArg = process.argv[2] ?? "";
const number = /^\d{1,2}$/.test(numArg) ? Number(numArg) : NaN;
if (!(number >= 1 && number <= 24)) {
  console.log(USAGE);
  process.exit(1);
}
if (process.argv.length > 3) {
  console.log("PIN은 명령어 뒤에 쓰지 마세요. 실행하면 화면에서 따로 물어봅니다.");
  console.log(USAGE);
  process.exit(1);
}

// 2) 주소 검사: localhost가 아니면 멈춤
let hostname = "";
try {
  hostname = new URL(BASE).hostname;
} catch {
  // 주소 형식이 틀리면 아래에서 멈춤
}
if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
  console.log(`시험을 멈췄어요. 이 스크립트는 내 컴퓨터(localhost)의 개발 서버에서만 실행돼요. (지금 주소: ${BASE})`);
  process.exit(1);
}

console.log("──────────────────────────────────────────────");
console.log(`안내: 실제 DB의 ${number}번 학생 오늘 목표가 바뀝니다.`);
console.log("      달성 체크도 '미확인'으로 돌아갑니다. 수업 전에만 시험하세요.");
console.log("      그만두려면 지금 Ctrl + C 를 누르세요.");
console.log("──────────────────────────────────────────────");

/** 화면에 글자를 보여 주지 않고 한 줄을 입력받는다. */
function readHidden(prompt) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      console.log("PowerShell 창에서 직접 실행해 주세요. (입력을 숨길 수 없는 환경이에요)");
      process.exit(1);
    }
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\u0003") {
          // Ctrl + C
          stdin.setRawMode(false);
          stdout.write("\n취소했어요.\n");
          process.exit(1);
        } else if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          resolve(value);
          return;
        } else if (ch === "\u007f" || ch === "\b") {
          value = value.slice(0, -1); // 지우기(Backspace)
        } else {
          value += ch;
        }
      }
    };
    stdin.on("data", onData);
  });
}

const pin = await readHidden(`${number}번 학생의 PIN 4자리를 입력하고 Enter (글자는 보이지 않아요): `);
if (!/^\d{4}$/.test(pin)) {
  console.log("PIN은 숫자 4자리여야 해요. 다시 실행해 주세요.");
  process.exit(1);
}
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
await test("10. PIN에 글자 섞임", 400, "POST", "/api/goals", { number, pin: BAD_PIN_FORMAT, content: "시험" });
await test("11. 달성 값이 이상함", 400, "PATCH", "/api/goals/check", { number, pin, achieved: "yes" });
await test("12. 오늘 목표 불러오기", 200, "POST", "/api/goals/today", { number, pin },
  (d) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d?.today ?? "")) return `today가 날짜 형식이 아니에요 (${d?.today})`;
    if (d?.student?.number !== number) return "학생 번호가 다르게 왔어요";
    if (d?.goal?.content !== "책 읽기 30쪽") return `불러온 목표가 달라요 ("${d?.goal?.content}")`;
    if ("pin_hash" in (d?.student ?? {})) return "pin_hash가 응답에 들어 있어요!";
    return null;
  });
await test("13. 불러오기 틀린 PIN", 401, "POST", "/api/goals/today", { number, pin: wrongPin });
await test("14. 불러오기 PIN 없음", 400, "POST", "/api/goals/today", { number });

// 교사 API: 로그인하지 않은 상태(쿠키 없음)로 부르면 모두 401이어야 한다. (DB는 바뀌지 않음)
await test("15. 교사 현황 (로그인 없음)", 401, "GET", "/api/goals?date=2026-01-01");
await test("16. 교사 코멘트 (로그인 없음)", 401, "PATCH", "/api/goals/1", { comment: "시험" });
await test("17. 교사 삭제 (로그인 없음)", 401, "DELETE", "/api/goals/1");
await test("18. 학생 기록 (로그인 없음)", 401, "GET", `/api/students/${number}/goals`);

console.table(results);
const failed = results.filter((r) => r.결과 === "실패").length;
console.log(failed === 0 ? "\n모든 시험 통과!" : `\n실패 ${failed}개 — 위 표의 '내용' 칸을 확인하세요.`);
