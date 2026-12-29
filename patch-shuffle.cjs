// Usage: node patch-shuffle.cjs <project folder>
// Backend only. The original is saved as server.js.shuffle.bak
const fs = require("fs");
const path = require("path");
const root = path.resolve(process.argv[2] || ".");

function find(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", "build", ".git"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) find(p, out);
    else if (e.name === "server.js") out.push(p);
  }
  return out;
}
const stop = (msg) => { console.error("Nothing was changed: " + msg); process.exit(1); };

const found = find(root);
if (found.length !== 1) stop("expected 1 server.js, found " + found.length);
const file = found[0];
const raw = fs.readFileSync(file, "utf8");
if (raw.includes("function pickQuestions")) { console.log("already patched"); process.exit(0); }
let text = raw.replace(/\r\n/g, "\n");

const picker = `const QUESTIONS_PER_SECTION = 5;

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Random questions, unseen ones first. If none are left, the oldest seen come back first.
async function pickQuestions(studentId) {
  const [all, attempts] = await Promise.all([
    AssessmentQuestion.find({ isActive: true }).lean(),
    AssessmentResult.find({ student: studentId }).select("answers createdAt").sort({ createdAt: 1 }).lean(),
  ]);
  const lastSeen = new Map();
  attempts.forEach((r, n) =>
    (r.answers || []).forEach((a) => lastSeen.set(String(a.questionId), n + 1)));
  const rank = (q) => lastSeen.get(String(q._id)) || 0;

  return ["interest", "aptitude", "personality", "adaptive"].flatMap((cat) =>
    shuffled(all.filter((q) => q.category === cat))
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, QUESTIONS_PER_SECTION));
}

`;

const edits = [
  ["the questions route", /app\.get\("\/api\/assessment\/questions"/, (m) => picker + m],
  ["the question query", /const docs = await AssessmentQuestion\.find\(\{ isActive: true \}\)\.lean\(\);/,
    () => "const docs = await pickQuestions(req.user.id);"],
  ["careerValues in the result save", /careerValues: careerValues \|\| \[\],/,
    (m) => m + "\n      answers: (answers || []).filter((a) => mongoose.isValidObjectId(a.questionId)),"],
];
for (const [label, re, make] of edits) {
  if (!re.test(text)) stop("could not find " + label);
  text = text.replace(re, make);
}
fs.copyFileSync(file, file + ".shuffle.bak");
fs.writeFileSync(file, raw.includes("\r\n") ? text.replace(/\n/g, "\r\n") : text);
console.log("Done. Restart the backend.");