const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 4173);
const SESSION_SECRET = process.env.SESSION_SECRET || "dev-projectforge-secret";
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DB_FILE = path.join(ROOT, "data", "db.json");
const sessions = new Map();

const initialProfile = {
  name: "Aria Chen",
  email: "aria@projectforge.local",
  avatar: "",
  studentId: "CS-89241",
  program: "Final Year B.S. in Computer Science & Data Systems",
  university: "Stanford / Tech University",
  graduation: "June 2025",
  capstoneTrack: "Autonomous Systems",
  deadline: "14 Weeks (Midterm review in 6 weeks)",
  teamSize: "solo",
  domains: ["Healthcare & Diagnostics", "Edge AI & IoT", "Privacy & Cryptography"],
  availableDomains: ["Fintech", "Web3 / Blockchain", "Game Engines", "Autonomous Robotics"],
  stackPreferences: ["Python 3.11+", "TypeScript / Node 20", "Supabase (PostgreSQL + pgvector)", "Vercel Edge", "HuggingFace Inference"],
  skills: [
    { name: "Python", level: "Advanced" },
    { name: "PyTorch", level: "Intermediate" },
    { name: "React", level: "Intermediate" },
    { name: "TypeScript", level: "Intermediate" },
    { name: "Docker", level: "Beginner" },
    { name: "SQL/PostgreSQL", level: "Intermediate" }
  ]
};

function readDb() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function id(prefix) {
  return `${prefix}_${crypto.randomBytes(7).toString("hex")}`;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt] = stored.split(":");
  return crypto.timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}

function sign(value) {
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("hex");
  return `${value}.${sig}`;
}

function unsign(value) {
  if (!value) return null;
  const [raw, sig] = value.split(".");
  if (!raw || !sig) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(raw).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) ? raw : null;
}

function cookie(req, name) {
  const raw = req.headers.cookie || "";
  return raw.split(";").map((x) => x.trim()).find((x) => x.startsWith(`${name}=`))?.split("=")[1];
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function send(res, status, payload, headers = {}) {
  const body = typeof payload === "string" || Buffer.isBuffer(payload) ? payload : JSON.stringify(payload);
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(body);
}

function currentUser(req, db) {
  const sid = unsign(decodeURIComponent(cookie(req, "pf_session") || ""));
  const session = sid && sessions.get(sid);
  return session ? db.users.find((user) => user.id === session.userId) : null;
}

function seedForUser(db, user) {
  if (db.profiles.some((profile) => profile.userId === user.id)) return;
  const profile = { id: id("profile"), userId: user.id, ...initialProfile, email: user.email, name: user.name };
  const project = {
    id: id("project"),
    userId: user.id,
    name: "MediScan AI",
    subtitle: "Edge-deployed Chest X-Ray Triage for Emergency Clinics",
    phase: "ML & Ingestion",
    progress: 45,
    auc: 0.912,
    active: true,
    updatedAt: new Date().toISOString()
  };
  const milestones = [
    ["Dataset & Schema", "completed"],
    ["Vision Transformer", "completed"],
    ["API & ONNX", "active"],
    ["Clinical UI", "planned"],
    ["Defense Spec", "planned"]
  ].map(([title, status], index) => ({ id: id("mile"), userId: user.id, projectId: project.id, title, status, order: index + 1 }));
  const ideas = [
    ["MediScan AI", "Offline Vision Transformers for rural triage", "active", 98],
    ["AuraSense", "Zero-video thermal/radar patient telemetry", "suggested", 94],
    ["BioSynth Log", "FDA compliance verification with vector citations", "saved", 89]
  ].map(([title, pitch, status, affinity]) => ({ id: id("idea"), userId: user.id, title, pitch, status, affinity, stack: ["Python", "FastAPI", "ONNX"], createdAt: new Date().toISOString() }));
  const chatMessages = [
    { id: id("msg"), userId: user.id, projectId: project.id, role: "mentor", text: "Your EfficientNet model reached 0.912 AUC, which comfortably exceeds the rubric threshold. What technical hurdle are you targeting next?", createdAt: new Date(Date.now() - 720000).toISOString() },
    { id: id("msg"), userId: user.id, projectId: project.id, role: "user", text: "I am hitting high latency when generating Grad-CAM heatmaps on CPU.", createdAt: new Date(Date.now() - 660000).toISOString() }
  ];
  db.profiles.push(profile);
  db.projects.push(project);
  db.milestones.push(...milestones);
  db.ideas.push(...ideas);
  db.chatMessages.push(...chatMessages);
  db.memory.push({ id: id("mem"), userId: user.id, tokenSavings: 64, summary: "Profile, active project, skill stack, selected domains, and two mentor exchanges summarized.", lastSync: new Date(Date.now() - 720000).toISOString() });
  db.activityLogs.push({ id: id("log"), userId: user.id, type: "milestone", text: "Generated HIPAA-compliant synthetic DICOM test fixture.", createdAt: new Date(Date.now() - 86400000).toISOString() });
}

function projectBundle(db, userId) {
  const profile = db.profiles.find((item) => item.userId === userId);
  const projects = db.projects.filter((item) => item.userId === userId);
  const activeProject = projects.find((item) => item.active) || projects[0];
  const milestones = activeProject ? db.milestones.filter((item) => item.projectId === activeProject.id).sort((a, b) => a.order - b.order) : [];
  const ideas = db.ideas.filter((item) => item.userId === userId);
  const chatMessages = db.chatMessages.filter((item) => item.userId === userId);
  const memory = db.memory.find((item) => item.userId === userId);
  const activityLogs = db.activityLogs.filter((item) => item.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { profile, projects, activeProject, milestones, ideas, chatMessages, memory, activityLogs };
}

function aiIdeas(profile) {
  const domain = profile.domains[0] || "Applied AI";
  return [
    { title: "MediScan AI", pitch: "Real-time inference tool for low-bandwidth clinics, prioritizing urgent scans with explainable triage overlays.", status: "suggested", affinity: 98, stack: ["React", "FastAPI", "PyTorch Mobile", "ONNX"] },
    { title: "AuraSense", pitch: "Non-camera thermal and RF monitoring pipeline for privacy-preserving patient safety analytics.", status: "suggested", affinity: 94, stack: ["Python", "Edge TPU", "WebSockets"] },
    { title: "BioSynth Log", pitch: "LLM-powered compliance checker mapping clinical notes against guidelines with grounded citations.", status: "suggested", affinity: 89, stack: ["Next.js", "PostgreSQL", "pgvector"] },
    { title: `${domain} Defense Copilot`, pitch: "A rubric-aware project mentor that converts milestone evidence into a defensible capstone narrative.", status: "suggested", affinity: 86, stack: ["TypeScript", "RAG", "Supabase"] }
  ];
}

function pdfBytes(text) {
  const lines = text.replace(/[()\\]/g, "").split("\n").slice(0, 40);
  const stream = `BT /F1 14 Tf 50 760 Td (${lines.join(") Tj T* (")}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${Buffer.byteLength(stream)} >> stream\n${stream}\nendstream endobj`
  ];
  let offset = "%PDF-1.4\n".length;
  const xref = [0];
  const body = objects.map((obj) => {
    xref.push(offset);
    const out = `${obj}\n`;
    offset += Buffer.byteLength(out);
    return out;
  }).join("");
  const table = `xref\n0 ${xref.length}\n0000000000 65535 f \n${xref.slice(1).map((n) => String(n).padStart(10, "0") + " 00000 n ").join("\n")}\ntrailer << /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`;
  return Buffer.from("%PDF-1.4\n" + body + table);
}

async function api(req, res) {
  const db = readDb();
  const user = currentUser(req, db);
  const url = new URL(req.url, `http://${req.headers.host}`);
  const method = req.method;

  if (url.pathname === "/api/register" && method === "POST") {
    const body = await parseBody(req);
    const email = String(body.email || "").toLowerCase();
    if (!email || !body.password) return send(res, 400, { error: "Email and password are required." });
    if (db.users.some((u) => u.email === email)) return send(res, 409, { error: "Account already exists." });
    const newUser = { id: id("user"), name: body.name || "Aria Chen", email, passwordHash: hashPassword(body.password), createdAt: new Date().toISOString() };
    db.users.push(newUser);
    seedForUser(db, newUser);
    writeDb(db);
    const sid = id("sess");
    sessions.set(sid, { userId: newUser.id });
    return send(res, 200, { ok: true }, { "Set-Cookie": `pf_session=${encodeURIComponent(sign(sid))}; HttpOnly; SameSite=Lax; Path=/` });
  }

  if (url.pathname === "/api/demo" && method === "POST") {
    let demoUser = db.users.find((u) => u.email === "aria@projectforge.local");
    if (!demoUser) {
      demoUser = {
        id: id("user"),
        name: "Aria Chen",
        email: "aria@projectforge.local",
        passwordHash: hashPassword("projectforge"),
        createdAt: new Date().toISOString()
      };
      db.users.push(demoUser);
    }
    seedForUser(db, demoUser);
    writeDb(db);
    const sid = id("sess");
    sessions.set(sid, { userId: demoUser.id });
    return send(res, 200, { ok: true }, { "Set-Cookie": `pf_session=${encodeURIComponent(sign(sid))}; HttpOnly; SameSite=Lax; Path=/` });
  }

  if (url.pathname === "/api/login" && method === "POST") {
    const body = await parseBody(req);
    const found = db.users.find((u) => u.email === String(body.email || "").toLowerCase());
    if (!found || !verifyPassword(String(body.password || ""), found.passwordHash)) return send(res, 401, { error: "Invalid credentials." });
    seedForUser(db, found);
    writeDb(db);
    const sid = id("sess");
    sessions.set(sid, { userId: found.id });
    return send(res, 200, { ok: true }, { "Set-Cookie": `pf_session=${encodeURIComponent(sign(sid))}; HttpOnly; SameSite=Lax; Path=/` });
  }

  if (url.pathname === "/api/logout") {
    const sid = unsign(decodeURIComponent(cookie(req, "pf_session") || ""));
    if (sid) sessions.delete(sid);
    return send(res, 200, { ok: true }, { "Set-Cookie": "pf_session=; Max-Age=0; Path=/" });
  }

  if (!user) return send(res, 401, { error: "Not authenticated." });
  const bundle = projectBundle(db, user.id);

  if (url.pathname === "/api/me" && method === "GET") return send(res, 200, bundle);

  if (url.pathname === "/api/profile" && method === "PATCH") {
    Object.assign(bundle.profile, await parseBody(req), { updatedAt: new Date().toISOString() });
    db.activityLogs.push({ id: id("log"), userId: user.id, type: "profile", text: "Profile constraints updated.", createdAt: new Date().toISOString() });
    writeDb(db);
    return send(res, 200, projectBundle(db, user.id));
  }

  if (url.pathname === "/api/ideas/generate" && method === "POST") {
    const generated = aiIdeas(bundle.profile).map((idea) => ({ ...idea, id: id("idea"), userId: user.id, createdAt: new Date().toISOString() }));
    db.ideas.push(...generated);
    db.activityLogs.push({ id: id("log"), userId: user.id, type: "idea", text: `Generated ${generated.length} personalized ideas.`, createdAt: new Date().toISOString() });
    writeDb(db);
    return send(res, 200, { ideas: generated, ...projectBundle(db, user.id) });
  }

  if (url.pathname.startsWith("/api/ideas/") && method === "PATCH") {
    const idea = db.ideas.find((item) => item.id === url.pathname.split("/").pop() && item.userId === user.id);
    if (!idea) return send(res, 404, { error: "Idea not found." });
    Object.assign(idea, await parseBody(req));
    if (idea.status === "active") db.ideas.filter((i) => i.userId === user.id && i.id !== idea.id).forEach((i) => { if (i.status === "active") i.status = "saved"; });
    writeDb(db);
    return send(res, 200, projectBundle(db, user.id));
  }

  if (url.pathname === "/api/chat" && method === "POST") {
    const body = await parseBody(req);
    const projectId = bundle.activeProject?.id;
    db.chatMessages.push({ id: id("msg"), userId: user.id, projectId, role: "user", text: body.text, createdAt: new Date().toISOString() });
    const reply = `Given your ${bundle.profile.capstoneTrack} track and ${bundle.profile.deadline}, keep the model capacity stable and profile the bottleneck first. For ${bundle.activeProject?.name}, convert one latency concern into a measurable milestone with an evaluator-ready artifact.`;
    db.chatMessages.push({ id: id("msg"), userId: user.id, projectId, role: "mentor", text: reply, createdAt: new Date().toISOString() });
    writeDb(db);
    return send(res, 200, projectBundle(db, user.id));
  }

  if (url.pathname === "/api/memory/sync" && method === "POST") {
    bundle.memory.summary = bundle.chatMessages.slice(-8).map((m) => `${m.role}: ${m.text}`).join(" ");
    bundle.memory.tokenSavings = Math.min(82, 48 + Math.floor(bundle.chatMessages.length * 4));
    bundle.memory.lastSync = new Date().toISOString();
    writeDb(db);
    return send(res, 200, projectBundle(db, user.id));
  }

  if (url.pathname === "/api/memory/reset" && method === "POST") {
    bundle.memory.summary = "Memory cache cleared. New context will rebuild from current profile and future sessions.";
    bundle.memory.tokenSavings = 0;
    bundle.memory.lastSync = new Date().toISOString();
    writeDb(db);
    return send(res, 200, projectBundle(db, user.id));
  }

  if (url.pathname === "/api/export/profile.pdf") {
    const text = `ProjectForge AI Profile Summary\n\nStudent: ${bundle.profile.name}\nProgram: ${bundle.profile.program}\nActive Project: ${bundle.activeProject?.name}\nDomains: ${bundle.profile.domains.join(", ")}\nSkills: ${bundle.profile.skills.map((s) => `${s.name} ${s.level}`).join(", ")}\nMemory Token Savings: ${bundle.memory.tokenSavings}%`;
    const bytes = pdfBytes(text);
    res.writeHead(200, { "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=projectforge-profile.pdf", "Content-Length": bytes.length });
    return res.end(bytes);
  }

  send(res, 404, { error: "Not found." });
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  if (!path.extname(file) && !file.startsWith("api/")) file = "index.html";
  const resolved = path.resolve(PUBLIC, file);
  if (!resolved.startsWith(PUBLIC)) return send(res, 403, "Forbidden", { "Content-Type": "text/plain" });
  fs.readFile(resolved, (err, data) => {
    if (err) return send(res, 404, "Not found", { "Content-Type": "text/plain" });
    const types = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".svg": "image/svg+xml" };
    const ext = path.extname(resolved);
    const cacheable = [".css", ".js", ".svg"].includes(ext);
    res.writeHead(200, {
      "Content-Type": types[ext] || "application/octet-stream",
      "Cache-Control": cacheable ? "public, max-age=3600" : "no-cache"
    });
    res.end(data);
  });
}

http.createServer((req, res) => {
  if (req.url.startsWith("/api/")) api(req, res).catch((error) => send(res, 500, { error: error.message }));
  else serveStatic(req, res);
}).listen(PORT, () => {
  console.log(`ProjectForge AI running at http://localhost:${PORT}`);
});
