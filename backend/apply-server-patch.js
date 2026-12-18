/**
 * Run from the folder that contains server.js:
 *     node apply-server-patch.js
 * Adds MRP (strike-out price) support to subscription plans.
 * Makes a backup first (server.js.bak) and is safe to run twice.
 */
const fs = require("fs");
const path = require("path");

const file = path.join(process.cwd(), process.argv[2] || "server.js");
if (!fs.existsSync(file)) {
  console.error("server.js not found in " + process.cwd());
  process.exit(1);
}
let src = fs.readFileSync(file, "utf8");

if (src.includes("function planPayload(")) {
  console.log("Already patched - nothing to do.");
  process.exit(0);
}

// 1) schema: add mrp after price (inside subscriptionPlanSchema)
const schemaRe =
  /(durationInDays:\s*\{\s*type:\s*Number,\s*required:\s*true\s*\},\s*price:\s*\{\s*type:\s*Number,\s*required:\s*true\s*\},)/;
if (!schemaRe.test(src)) {
  console.error("Could not find subscriptionPlanSchema price field. No changes made.");
  process.exit(1);
}
src = src.replace(
  schemaRe,
  "$1\n    mrp: { type: Number, default: 0, min: 0 }, // MRP shown struck-out. 0 = no strike-out",
);

// 2) replace admin create + update plan routes
const routesRe =
  /app\.post\(\s*["']\/api\/admin\/subscription-plans["'][\s\S]*?(?=app\.delete\(\s*["']\/api\/admin\/subscription-plans\/:id["'])/;
if (!routesRe.test(src)) {
  console.error("Could not find the admin subscription-plans routes. No changes made.");
  process.exit(1);
}
const newRoutes = `// Validates MRP vs offer price and keeps only the fields we allow.
function planPayload(body) {
  const price = Number(body.price);
  const mrp = body.mrp === "" || body.mrp == null ? 0 : Number(body.mrp);
  if (!Number.isFinite(price) || price < 1)
    return { error: "Offer price must be at least Rs 1" };
  if (!Number.isFinite(mrp) || mrp < 0)
    return { error: "MRP must be a valid amount" };
  if (mrp > 0 && mrp < price)
    return { error: "MRP cannot be lower than the offer price" };
  const data = {
    name: body.name,
    durationInDays: Number(body.durationInDays),
    price,
    mrp,
    features: Array.isArray(body.features) ? body.features : [],
  };
  if (body.isActive !== undefined) data.isActive = body.isActive !== false;
  return { data };
}

app.post("/api/admin/subscription-plans", adminOnly, async (req, res) => {
  try {
    const { data, error } = planPayload(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const plan = await SubscriptionPlan.create(data);
    cacheInvalidate("subscription-plans");
    res.status(201).json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});
app.put("/api/admin/subscription-plans/:id", adminOnly, async (req, res) => {
  try {
    const { data, error } = planPayload(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const plan = await SubscriptionPlan.findByIdAndUpdate(req.params.id, data, {
      new: true,
    });
    cacheInvalidate("subscription-plans");
    res.json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});
`;
src = src.replace(routesRe, () => newRoutes);

fs.copyFileSync(file, file + ".bak");
fs.writeFileSync(file, src);
console.log("Patched OK. Backup saved as " + path.basename(file) + ".bak. Restart your server now.");