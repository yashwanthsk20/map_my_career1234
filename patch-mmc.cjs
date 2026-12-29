// Usage: node patch-degree-results.cjs <project folder>
// Backend only. Run after patch-mmc.cjs. The original is saved as server.js.results.bak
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
if (found.length !== 1) stop("expected 1 server.js, found " + found.length + " " + found.join(", "));
const file = found[0];
const raw = fs.readFileSync(file, "utf8");
if (raw.includes("const DEGREE_ADVICE")) { console.log("already patched"); process.exit(0); }
let text = raw.replace(/\r\n/g, "\n");

const need = (re, label) => { if (!re.test(text)) stop("could not find " + label + " (was patch-mmc.cjs run?)"); };
need(/[ \t]*other: \[COM_F, ART_F, DES_F\],\n/, "the stream list");
need(/const NO_MATHS = \[[^\]]*\];/, "NO_MATHS");
need(/function buildNextStep\(/, "buildNextStep");
need(/[ \t]*const created = await AssessmentResult\.create\(/, "the result save");

if (!text.includes('"deg-engineering"')) {
  text = text.replace(/[ \t]*other: \[COM_F, ART_F, DES_F\],\n/, (m) => m + `  "deg-engineering": [ENG_F, SCI_F, DES_F, COM_F],
  "deg-computer": [ENG_F, SCI_F, DES_F, COM_F],
  "deg-science": [SCI_F, COM_F, ART_F, DES_F],
  "deg-medical": [MED_F, SCI_F, COM_F],
  "deg-commerce": [COM_F, ART_F, DES_F],
  "deg-arts": [ART_F, DES_F, COM_F],
  "deg-law": [ART_F, COM_F],
  "deg-design": [DES_F, ART_F, COM_F],
  "deg-other": [COM_F, ART_F, DES_F],
`);
  text = text.replace(/const NO_MATHS = \[([^\]]*)\];/, (m, list) =>
    `const NO_MATHS = [${list}, "deg-medical", "deg-commerce", "deg-arts", "deg-law", "deg-other"];`);
}

const advice = String.raw`// Next steps for degree students: [title, detail, related interest field]
const MBA = ["MBA via CAT / KMAT / PGCET", "Move into management, subject to each institute's eligibility rules.", COM_F];
const DEGREE_ADVICE = {
  "deg-engineering": { field: ENG_F, name: "Engineering",
    paths: [
      ["M.Tech / M.E. via GATE or PGCET", "Specialise in your engineering branch.", ENG_F],
      ["Campus placement / engineering job", "Build projects, internships and branch-specific skills.", ENG_F],
      MBA,
      ["MS abroad or research", "For advanced study and research careers.", SCI_F],
    ],
    careers: ["Design / Development Engineer", "Project Engineer", "Data or Software Engineer", "Technical Product Manager"] },
  "deg-computer": { field: ENG_F, name: "Computer Applications",
    paths: [
      ["MCA via PGCET / NIMCET", "Deepen software and computing skills.", ENG_F],
      ["Software job with a strong portfolio", "Build projects in development, cloud, data or testing.", ENG_F],
      ["M.Sc. Computer Science / Data Science", "For analytics and research-oriented roles.", SCI_F],
      MBA,
    ],
    careers: ["Software Developer", "Web / App Developer", "Data Analyst", "Cloud Support Engineer"] },
  "deg-science": { field: SCI_F, name: "Science",
    paths: [
      ["M.Sc. via CUET-PG / IIT JAM", "Specialise in your subject.", SCI_F],
      ["Lab, industry or analyst job", "Add practical and data skills through internships.", SCI_F],
      ["B.Ed. and teaching", "A route into school teaching.", ART_F],
      MBA,
    ],
    careers: ["Research Assistant", "Lab Analyst", "Science Teacher", "Data Analyst"] },
  "deg-medical": { field: MED_F, name: "Medical & Health",
    paths: [
      ["Postgraduate study in your discipline", "For example MD/MS after MBBS, MDS after BDS, M.Sc. Nursing, M.Pharm or MPT.", MED_F],
      ["Registered practice or hospital job", "Complete internship and registration where required.", MED_F],
      ["MPH / Hospital Administration", "Public health and healthcare management.", COM_F],
    ],
    careers: ["Healthcare Professional", "Clinical Specialist", "Public Health Officer", "Hospital Administrator"] },
  "deg-commerce": { field: COM_F, name: "Commerce & Management",
    paths: [
      MBA,
      ["CA / CMA / CS / CFA", "Professional finance and compliance qualifications.", COM_F],
      ["M.Com", "Higher study, teaching and research.", ART_F],
      ["Banking and government exams", "Prepare for bank, SSC or KPSC recruitment.", ART_F],
    ],
    careers: ["Accountant / Auditor", "Financial Analyst", "Marketing or HR Executive", "Banking Officer"] },
  "deg-arts": { field: ART_F, name: "Arts & Humanities",
    paths: [
      ["MA / MSW in your subject", "Specialise for research, social or policy work.", ART_F],
      ["UPSC / KPSC civil services", "Public service through competitive exams.", ART_F],
      ["B.Ed. and teaching", "A route into school teaching.", ART_F],
      MBA,
    ],
    careers: ["Civil Services Officer", "Teacher", "Content / Media Professional", "HR or Social Sector Executive"] },
  "deg-law": { field: ART_F, name: "Law",
    paths: [
      ["Bar enrolment and legal practice", "Enrol with the Bar Council and clear AIBE.", ART_F],
      ["LLM via CLAT-PG or university entrance", "Specialise in a field of law.", ART_F],
      ["Judicial services or legal officer exams", "Check the current practice experience requirement.", ART_F],
      ["Corporate law and compliance", "Work with companies on contracts and compliance.", COM_F],
    ],
    careers: ["Advocate", "Corporate Legal Associate", "Compliance Officer", "Legal Advisor"] },
  "deg-design": { field: DES_F, name: "Design & Architecture",
    paths: [
      ["M.Des via CEED / M.Arch via GATE", "Specialise, based on your bachelor's degree.", DES_F],
      ["Portfolio-led studio or company job", "Build strong case studies and intern.", DES_F],
      MBA,
    ],
    careers: ["Designer", "Architect (B.Arch holders)", "UX Designer", "Creative Lead"] },
  "deg-other": { field: COM_F, name: "your degree",
    paths: [
      ["Postgraduate study in your subject", "Check eligibility for your degree.", ART_F],
      ["Skill course and first job", "Add practical skills and internships.", COM_F],
      ["Government and banking exams", "Many are open to graduates of any subject.", ART_F],
      MBA,
    ],
    careers: ["Executive / Associate", "Operations Coordinator", "Government Officer", "Entrepreneur"] },
};

function applyDegreeAdvice(result, stream) {
  const a = DEGREE_ADVICE[stream];
  const interest = result.topField;
  // options that match the student's assessment interests come first
  const paths = [...a.paths]
    .sort((x, y) => Number(y[2] === interest) - Number(x[2] === interest))
    .map(([title, detail]) => ({ title, detail }));
  const careers = a.careers.map((name) => ({ name, blurb: "A common route after " + a.name + " studies." }));

  if (interest !== a.field) result.secondField = interest;
  result.topField = a.field;
  result.archetype = archetypeFor(result.topField, result.secondField);
  result.stream = a.name;
  result.top10Careers = careers;
  result.top3Careers = careers.slice(0, 3);
  result.courses = paths.map((p) => p.title);
  result.roadmap = [
    { stage: "Final year", detail: "Complete an internship or project in your area." },
    { stage: "Choose your route", detail: paths[0].title },
    { stage: "Prepare", detail: "Check eligibility, exam dates and required skills." },
    { stage: "First role", detail: "Apply for jobs or admission and keep building experience." },
  ];
  result.workStyle = "";
  result.growth = "";
  result.nextStep = {
    ...result.nextStep,
    topField: a.field,
    headline: 'For ' + a.name + ' students, "' + paths[0].title + '" is a strong next step.',
    bestPath: paths[0],
    otherOptions: paths.slice(1),
    alternateField: "",
    alternateOptions: [],
    futureCareers: careers,
    growth: "",
    workStyle: "",
  };
}

`;

text = text.replace(/function buildNextStep\(/, (m) => advice + m);
text = text.replace(/[ \t]*const created = await AssessmentResult\.create\(/, (m) =>
  '    if (levelDoc.key === "degree" && DEGREE_ADVICE[stream]) applyDegreeAdvice(result, stream);\n\n' + m);

fs.copyFileSync(file, file + ".results.bak");
fs.writeFileSync(file, raw.includes("\r\n") ? text.replace(/\n/g, "\r\n") : text);
console.log("Done. Restart the backend.");