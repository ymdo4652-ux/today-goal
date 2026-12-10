// PostToolUse 훅: Claude가 파일을 저장·수정할 때마다 자동 실행
// 1) 수정 기록을 .claude/logs/edit-log.md에 남긴다
// 2) 키·비밀번호로 보이는 문자열이나 서버 키를 클라이언트에서 쓰는 코드를 찾으면 Claude에게 알려 고치게 한다 (exit 2)
const fs = require("fs");
const path = require("path");

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input = {};
  try { input = JSON.parse(raw); } catch { process.exit(0); }

  const filePath = input.tool_input && input.tool_input.file_path;
  if (!filePath) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const rel = path.relative(projectDir, filePath).replace(/\\/g, "/");

  // 1) 수정 기록
  try {
    const logDir = path.join(projectDir, ".claude", "logs");
    fs.mkdirSync(logDir, { recursive: true });
    const now = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
    fs.appendFileSync(path.join(logDir, "edit-log.md"), `- ${now} | ${input.tool_name} | ${rel}\n`);
  } catch {}

  // .env 파일, 로그 파일, 훅 자신은 검사하지 않음
  const base = path.basename(filePath);
  if (base.startsWith(".env") || rel.startsWith(".claude/")) process.exit(0);

  let text = "";
  try { text = fs.readFileSync(filePath, "utf8"); } catch { process.exit(0); }

  const problems = [];
  const rules = [
    [/sb_secret_[A-Za-z0-9_-]{10,}/, "Supabase 비밀 키(sb_secret_...)가 코드에 직접 들어 있습니다"],
    [/sb_publishable_[A-Za-z0-9_-]{10,}/, "Supabase 공개 키가 코드에 직접 들어 있습니다 (process.env로 읽으세요)"],
    [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, "JWT 형태의 키가 코드에 직접 들어 있습니다"],
    // \b: 'badPin'처럼 다른 이름 속의 pin은 잡지 않음 / [^"'\s]{4,}: 띄어쓰기 없는 4자 이상 값만 (안내 문장은 통과)
    [/\b(password|passwd|pin)\s*[:=]\s*["'][^"'\s]{4,}["']/i, "비밀번호/PIN으로 보이는 값이 코드에 직접 들어 있습니다"],
  ];
  for (const [re, msg] of rules) if (re.test(text)) problems.push(msg);

  // 코드 규칙: .md 문서는 규칙을 '설명'하느라 두 글자가 함께 나오므로 이 검사만 건너뛴다.
  // (위의 키 모양 검사는 .md에도 그대로 적용 → README에 키를 붙여 넣는 실수를 막음)
  const isMarkdown = path.extname(filePath).toLowerCase() === ".md";
  if (!isMarkdown && /["']use client["']/.test(text) && /SUPABASE_SERVICE_ROLE_KEY/.test(text)) {
    problems.push("\"use client\" 파일에서 SUPABASE_SERVICE_ROLE_KEY를 쓰고 있습니다 (서버 파일로 옮기세요)");
  }
  if (/NEXT_PUBLIC_[A-Z_]*SERVICE_ROLE/.test(text)) {
    problems.push("service role 키를 NEXT_PUBLIC_ 변수로 만들면 브라우저에 노출됩니다");
  }

  if (problems.length) {
    console.error(`[보안 훅] ${rel}\n- ${problems.join("\n- ")}\nCLAUDE.md의 '보안·키' 규칙대로 고쳐 주세요.`);
    process.exit(2);
  }
  process.exit(0);
});
