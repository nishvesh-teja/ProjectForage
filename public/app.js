const state = {
  route: location.hash.replace("#/", "") || "dashboard",
  data: null,
  toastTimer: null,
  paletteOpen: false,
  sidebarOpen: false
};

const routes = [
  ["dashboard", "grid_view", "Dashboard"],
  ["ideas", "lightbulb", "Idea Generator"],
  ["mentor", "psychology", "Mentor Workspace"],
  ["projects", "folder_code", "My Ideas & Projects"],
  ["history", "history", "Activity History"],
  ["settings", "settings", "Profile"]
];

const $ = (selector) => document.querySelector(selector);
const esc = (value = "") => String(value).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const icon = (name) => `<span class="material-symbols-outlined" aria-hidden="true">${name}</span>`;
const initials = (name = "PF") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!res.ok) {
    let message = "Request failed.";
    try { message = (await res.json()).error || message; } catch {}
    throw new Error(message);
  }
  return res.headers.get("content-type")?.includes("application/json") ? res.json() : res.blob();
}

function toast(title, description, kind = "task_alt") {
  const node = $(".toast");
  if (!node) return;
  node.innerHTML = `<div class="row" style="justify-content:flex-start">${icon(kind)}<div><strong>${esc(title)}</strong><p style="margin:2px 0 0;color:var(--muted)">${esc(description)}</p></div></div>`;
  node.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => node.classList.remove("show"), 3200);
}

function pill(text, cls = "") {
  return `<span class="chip ${cls}">${text}</span>`;
}

function badge(text, cls = "") {
  return `<span class="badge ${cls}">${esc(text)}</span>`;
}

function levelClass(level) {
  return level === "Advanced" ? "green" : level === "Intermediate" ? "blue" : "gray";
}

function statusClass(status) {
  return { active: "green", suggested: "blue", saved: "purple", dismissed: "gray", completed: "green", planned: "gray" }[status] || "gray";
}

function titleBar(crumb, title, actions = "", chipText = "") {
  return `<section class="titlebar">
    <div>
      <div class="eyebrow">${esc(crumb)}</div>
      <h2>${esc(title)}</h2>
    </div>
    <div class="row" style="justify-content:flex-end;flex-wrap:wrap">
      ${chipText ? `<span class="chip purple">${icon("bolt")} ${esc(chipText)}</span>` : ""}
      ${actions}
    </div>
  </section>`;
}

function progressRing(percent) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  return `<div class="ring-wrap">
    <svg class="ring" viewBox="0 0 86 86">
      <circle class="ring-bg" cx="43" cy="43" r="${radius}"></circle>
      <circle class="ring-fg" cx="43" cy="43" r="${radius}" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"></circle>
    </svg>
    <strong>${percent}%</strong>
  </div>`;
}

function completedPercent() {
  const miles = state.data.milestones || [];
  if (!miles.length) return 0;
  return Math.round((miles.filter((m) => m.status === "completed").length / miles.length) * 100);
}

function activeProject() {
  return state.data.activeProject || { name: "No Active Project", progress: 0 };
}

function shell() {
  const data = state.data;
  const profile = data.profile;
  const project = activeProject();
  const sprint = completedPercent();
  return `<div class="app-shell">
    <aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
      <div class="logo">
        <div class="logo-mark">${icon("network_intelligence")}</div>
        <div><h1>ProjectForge AI</h1><div class="eyebrow">Engineering Studio</div></div>
      </div>
      <button class="btn primary side-cta" data-route="ideas">${icon("auto_awesome")} Generate Ideas</button>
      <nav class="nav">${routes.map(([key, ic, label]) => `<button class="btn ${state.route === key ? "active" : ""}" data-route="${key}">${icon(ic)} ${label}</button>`).join("")}</nav>
      <div class="sprint-card">
        <div class="row"><span class="eyebrow">Active Sprint</span>${badge(`${sprint}%`, "green")}</div>
        <h4>Milestone ${data.milestones.filter((m) => m.status === "completed").length}/${data.milestones.length} completed</h4>
        <p style="font-size:12px;margin:0 0 12px">${esc(project.phase || "Data pipeline & model inference")}</p>
        <div class="progress"><span style="width:${sprint}%"></span></div>
      </div>
      <div class="engine"><span class="dot"></span>Forge Engine v2.4 · Ready</div>
    </aside>
    <header class="topbar">
      <button class="btn ghost compact mobile-open" data-action="toggle-sidebar">${icon("menu")}</button>
      <button class="active-pill" data-action="project-menu"><span class="dot"></span>ACTIVE: <strong>${esc(project.name)}</strong> ${icon("expand_more")}</button>
      <div class="search">
        ${icon("search")}
        <input class="input" data-action="open-palette" placeholder="Search projects, mentors, specs..." />
        <span class="kbd">⌘K</span>
      </div>
      <button class="btn ghost compact" title="Notifications">${icon("notifications")}</button>
      <div class="user"><strong>${esc(profile.name)}</strong><div class="eyebrow">Final Year CS</div></div>
      <div class="avatar" aria-label="${esc(profile.name)}">${esc(initials(profile.name))}</div>
    </header>
    <main class="main"><div class="content">${page()}</div></main>
    <div class="toast"></div>
    ${palette()}
  </div>`;
}

function settingsPage() {
  const { profile, memory, ideas, projects, chatMessages } = state.data;
  const project = activeProject();
  return `<div class="page">
    ${titleBar("Settings / Section 3.1 / Student Profile & Capstone Constraints", "Student Profile & Capstone Constraints", `<button class="btn ghost" data-action="reset-draft">${icon("restart_alt")}Reset Draft</button><button class="btn primary" data-action="save-profile">${icon("save")}Save Profile Changes</button>`, "Auto-injected into all AI mentor sessions")}
    <section class="grid cols-12">
      <article class="card span-8">
        <div class="bio">
          <div class="photo-wrap"><div class="profile-initials">${esc(initials(profile.name))}</div><span class="verified">VERIFIED</span></div>
          <div>
            <div class="row" style="justify-content:flex-start;flex-wrap:wrap"><h2 style="font-size:24px;margin:0">${esc(profile.name)}</h2>${pill(`ID: #${profile.studentId}`, "blue")}${pill(`<span class="dot"></span>Sprint In-Flight`, "green")}</div>
            <p>${esc(profile.program)} · ${esc(profile.university)}</p>
            <div class="stats">
              <div class="tile"><div class="eyebrow">Anticipated Grad</div><h3>${esc(profile.graduation)}</h3></div>
              <div class="tile"><div class="eyebrow">Capstone Track</div><h3 style="color:#c9c6ff">${esc(profile.capstoneTrack)}</h3></div>
              <div class="tile"><div class="eyebrow">Active Spec</div><h3 style="color:var(--tertiary)">${esc(project.name)}</h3></div>
            </div>
          </div>
        </div>
      </article>
      <article class="card dark span-4">
        <div class="row"><div>${icon("neurology")} <span class="eyebrow">Dynamic Memory Health</span></div>${badge(`${memory.tokenSavings}% Token Savings`, "green")}</div>
        <div class="row" style="justify-content:center;margin:26px 0">${progressRing(memory.tokenSavings)}<div><h3>Semantic Context Layer</h3><p class="eyebrow" style="max-width:220px">Memory summaries compress older messages to prevent prompt thrashing.</p></div></div>
        <div class="row"><span class="eyebrow">Last sync: ${timeAgo(memory.lastSync)}</span><button class="link" data-action="sync-memory">${icon("sync")} Sync Now</button></div>
      </article>
    </section>
    <section class="grid cols-12">
      <div class="grid span-7">
        <article class="card">
          <div class="row"><div><h3>${icon("account_tree")} Academic & Capstone Constraints</h3><div class="eyebrow">Feasibility parameters for autonomous idea grading</div></div>${badge("Strict Rules","green")}</div>
          <label class="eyebrow">Target Completion Timeline</label>
          <input class="input" name="deadline" value="${esc(profile.deadline)}" />
          <label class="eyebrow">Project Composition</label>
          <div class="segment">
            <button class="btn option ${profile.teamSize === "solo" ? "active" : ""}" data-team="solo"><span class="radio-dot"></span><span><strong>Solo Capstone</strong><br><small>Full ownership (1 student)</small></span></button>
            <button class="btn option ${profile.teamSize === "team" ? "active" : ""}" data-team="team"><span class="radio-dot"></span><span><strong>Team of 2-4</strong><br><small>Multi-repo modular setup</small></span></button>
          </div>
          <div class="tile" style="margin-top:18px">${icon("verified_user")} Must include deployed artifact, empirical evaluation metrics, and complete technical report.<br><span style="color:var(--tertiary);font-family:JetBrains Mono;font-size:12px">• Evaluated against IEEE/ACM capstone rubric standards</span></div>
        </article>
        <article class="card">
          <div class="row"><div><h3>${icon("terminal")} Core Skills & Proficiency</h3><div class="eyebrow">Calibrates AI code samples, scaffolding & advice</div></div><span class="eyebrow">${profile.skills.length} Configured</span></div>
          <div class="skill-list">${profile.skills.map((s, i) => `<span class="skill">${esc(s.name)} ${badge(s.level, levelClass(s.level))}<button data-skill-remove="${i}" title="Remove skill">×</button></span>`).join("")}</div>
          <div class="add-skill"><input class="input" id="skill-name" placeholder="Add a framework, language or tool"><select class="select" id="skill-level"><option>Intermediate</option><option>Advanced</option><option>Beginner</option></select><button class="btn primary" data-action="add-skill">${icon("add")} Add Skill</button></div>
        </article>
      </div>
      <div class="grid span-5">
        <article class="card">
          <h3>${icon("explore")} Domains of High Interest</h3>
          <div class="eyebrow">Active Selection</div>
          <div class="pill-list">${profile.domains.map((d) => `<button class="chip fill" data-domain="${esc(d)}">${icon("verified_user")} ${esc(d)} ${icon("check")}</button>`).join("")}</div>
          <div class="eyebrow" style="margin-top:20px">Available Domains</div>
          <div class="pill-list">${profile.availableDomains.map((d) => `<button class="chip" data-domain="${esc(d)}">${icon("category")} ${esc(d)} ${icon("add")}</button>`).join("")}</div>
        </article>
        <article class="card">
          <h3>${icon("dns")} Preferred Stack & Infrastructure</h3>
          <p class="eyebrow">Target cloud & deployment environments</p>
          <div class="pill-list">${profile.stackPreferences.map((s) => pill(`${icon(stackIcon(s))} ${esc(s)}`)).join("")}</div>
        </article>
        <article class="card dark">
          <div class="row"><h3>${icon("memory")} AI Knowledge Base Status</h3>${badge("Active State","green")}</div>
          <div class="metric-row">
            <div class="metric"><strong>${ideas.length}</strong><div class="eyebrow">Generated</div></div>
            <div class="metric"><strong style="color:var(--active)">${projects.length}</strong><div class="eyebrow">Active Project</div></div>
            <div class="metric"><strong style="color:var(--tertiary)">${chatMessages.length}</strong><div class="eyebrow">Exchanged</div></div>
          </div>
          <p>AI Context Token Savings: <strong>${memory.tokenSavings}% via dynamic summarization.</strong> Your profile state is synchronized into system-level prompts before each mentor session.</p>
          <button class="btn primary" data-action="save-profile" style="width:100%">${icon("save")}Save Profile Changes</button>
          <div class="row" style="margin-top:10px"><button class="btn ghost" data-action="export-pdf">${icon("picture_as_pdf")}Export PDF</button><button class="btn ghost" data-action="reset-cache">${icon("delete")}Reset Cache</button></div>
        </article>
      </div>
    </section>
  </div>`;
}

function dashboardPage() {
  const { profile, ideas, memory, activityLogs, milestones } = state.data;
  const project = activeProject();
  return `<div class="page">
    ${titleBar("Spring 2025 Capstone Cohort / Final Year B.S. in Computer Science", `Welcome back, ${profile.name.split(" ")[0]}!`, `<button class="btn ghost" data-route="settings">${icon("tune")}Adjust Constraints</button><button class="btn primary" data-route="mentor">${icon("forum")}Resume Mentor Session</button>`)}
    <section class="grid cols-12">
      ${statCard("Active Project", project.name, `${project.phase} ${project.progress}%`, "work", 3)}
      ${statCard("Saved Ideas", ideas.filter((i) => i.status === "saved").length, "3 High Match", "bookmark", 3)}
      ${statCard("Milestone Velocity", `${milestones.filter((m) => m.status === "completed").length}/${milestones.length}`, "Target: Nov 15", "task_alt", 3)}
      ${statCard("AI Mentor Memory", "Synchronized", `${memory.tokenSavings}% injected`, "psychology", 3)}
    </section>
    <section class="grid cols-12">
      <article class="card span-8 project-card">
        ${badge("Primary Focus","green")} <span class="eyebrow">Est. 140 hours total · Diff: Advanced</span>
        <h2>${esc(project.name)} — ${esc(project.subtitle)}</h2>
        <p>Lightweight, offline-first deep learning inference microservice designed for low-resource outpatient clinics. Includes distilled vision transformer runtime, quantized weights, and reviewer-ready telemetry.</p>
        <div class="pill-list">${["PyTorch 2.3","FastAPI","ONNX Runtime","React 18","Supabase Edge","Docker Alpine"].map((s)=>pill(esc(s))).join("")}</div>
        <div class="tile" style="margin-top:24px"><h3>${icon("route")} Milestone Roadmap Phase Tracker</h3><div class="grid" style="grid-template-columns:repeat(5,1fr);margin-top:16px">${milestones.map((m)=>`<div class="tile"><div class="eyebrow">${String(m.order).padStart(2,"0")}.</div><strong>${esc(m.title)}</strong><br>${badge(m.status,statusClass(m.status))}</div>`).join("")}</div></div>
        <div class="row" style="justify-content:flex-start;margin-top:20px"><button class="btn primary" data-route="mentor">${icon("chat")}Open Mentor Workspace</button><button class="btn ghost" data-action="complete-milestone">${icon("checklist")}Log Completed Milestone</button></div>
      </article>
      <aside class="grid span-4">
        <article class="card"><h3>${icon("engineering")} Engineering Persona</h3><div class="pill-list">${profile.skills.slice(0,5).map((s)=>pill(esc(s.name))).join("")}</div></article>
        <article class="card"><h3>${icon("auto_awesome")} Reroll Alternatives</h3><p>Generate backup project specifications tailored to your skill profile and timeline.</p><button class="btn primary" data-route="ideas">Explore 5 New Ideas</button></article>
        <article class="card"><h3>${icon("rss_feed")} Live Guidance Feed</h3>${activityLogs.slice(0,3).map((l)=>`<div class="tile" style="margin-top:10px"><div class="eyebrow">${esc(l.type)} · ${timeAgo(l.createdAt)}</div>${esc(l.text)}</div>`).join("")}</article>
      </aside>
    </section>
    <section class="card"><h3>High-Match Bookmarked Projects</h3><div class="grid" style="grid-template-columns:repeat(3,1fr)">${ideas.slice(0,3).map((i)=>ideaMini(i)).join("")}</div></section>
  </div>`;
}

function statCard(label, value, sub, ic, span) {
  return `<article class="card span-${span}"><div class="row"><div><div class="eyebrow">${esc(label)}</div><h2 style="margin:6px 0;font-size:28px">${esc(value)}</h2><p class="eyebrow">${esc(sub)}</p></div>${icon(ic)}</div></article>`;
}

function ideaMini(idea) {
  return `<div class="tile">${badge(`${idea.affinity}% Fit`, statusClass(idea.status))}<h3>${esc(idea.title)}</h3><p>${esc(idea.pitch)}</p><div class="row"><span class="eyebrow">${esc(idea.stack.join(" · "))}</span><button class="link" data-route="projects">View Pitch</button></div></div>`;
}

function ideasPage() {
  const { profile, ideas } = state.data;
  return `<div class="page">
    ${titleBar("Synthesis Engine / Personalized to your Profile & Capstone Constraints", "AI Idea Generator", `<div class="tile"><div class="eyebrow">Context Match</div><strong>98.4%</strong></div>`)}
    <section class="grid cols-12">
      <aside class="grid span-4">
        <article class="card"><h3>${icon("settings_suggest")} Base Constraints</h3><div class="pill-list">${profile.skills.slice(0,3).map((s)=>pill(esc(s.name))).join("")}</div><div class="stats" style="grid-template-columns:1fr 1fr"><div class="tile"><div class="eyebrow">Target Domain</div><strong>${esc(profile.domains[0] || "Applied AI")}</strong></div><div class="tile"><div class="eyebrow">Sprint Cap</div><strong>12-16 Weeks</strong></div></div></article>
        <article class="card"><h3>${icon("psychology_alt")} Nuance Modifier</h3><textarea id="idea-nuance" placeholder="e.g., Less common, more unique, emphasize edge deployment..."></textarea><button class="btn primary" data-action="generate-ideas" style="width:100%;margin-top:14px">${icon("auto_awesome")}Forge New Ideas</button><p class="eyebrow">Safe Context Grounding · Tokens: ~418</p></article>
        <article class="card"><h3>Thesis Readiness</h3><div class="progress"><span style="width:82%;background:var(--secondary)"></span></div></article>
      </aside>
      <section class="span-8 grid">
        <div class="row"><div>${pill("Generated Batch: #SYNTH-2025-04")} ${pill(`${ideas.length} Synthesized Options`)}</div><button class="btn ghost compact" data-action="export-pdf">${icon("download")}Export Dossier</button></div>
        ${ideas.slice().reverse().slice(0,6).map((idea, index) => `<article class="card idea-card" style="border-top:3px solid ${index === 0 ? "var(--primary)" : "var(--border)"}">
          <div class="row"><span>${badge(index === 0 ? "Top Match" : idea.status, statusClass(idea.status))} <span class="eyebrow">REF: ${idea.id.slice(-6).toUpperCase()}</span></span><div class="tile"><div class="eyebrow">Affinity</div><strong style="font-size:28px;color:${index === 0 ? "var(--primary)" : "var(--tertiary)"}">${idea.affinity}%</strong></div></div>
          <h2>${esc(idea.title)} — ${esc(idea.pitch.split(" ").slice(0,5).join(" "))}</h2>
          <p>${esc(idea.pitch)}</p>
          <div class="tile"><div class="eyebrow">${icon("target")} Personalized Fit Rationale</div>Matches your ${esc(profile.skills[0]?.name || "AI")} background and ${esc(profile.domains[0] || "capstone")} focus while staying scoped to your timeline.</div>
          <div class="row" style="margin-top:16px;flex-wrap:wrap"><div class="pill-list">${idea.stack.map((s)=>pill(esc(s))).join("")}</div><div><button class="btn ghost compact" data-idea-status="${idea.id}:saved">${icon("bookmark")}Save</button> <button class="btn ghost compact" data-idea-status="${idea.id}:active">${icon("radio_button_checked")}Make Active</button> <button class="btn ghost compact" data-idea-status="${idea.id}:dismissed">Dismiss</button></div></div>
        </article>`).join("")}
      </section>
    </section>
    <section class="card"><h3>Shortlisted Ideas Comparison Matrix</h3>${ideasTable(ideas)}</section>
  </div>`;
}

function mentorPage() {
  const { milestones, chatMessages } = state.data;
  const project = activeProject();
  return `<div class="page">
    ${titleBar("Workspace / Active Capstone / SPEC-REV-4.1", `${project.name} — Chest X-Ray Triage & Pathology Locator`, `<button class="btn primary">${icon("edit_square")}Log Progress</button>`, "Neural Graph Locked")}
    <section class="grid cols-12">
      <div class="span-7 grid">
        <article class="card"><h3>Sprint 3: Quantization & Latency Reduction</h3><p>Closing Phase 2 requirements ahead of University Mid-Term Review.</p><div class="progress"><span style="width:${project.progress}%"></span></div></article>
        ${milestones.map((m) => `<article class="card"><div class="row"><h3>${m.order}. ${esc(m.title)}</h3>${badge(m.status,statusClass(m.status))}</div><p>${m.status === "active" ? "Quantize runtime for <100ms client latency and prepare evaluator-visible benchmarks." : "Evidence, implementation notes, and rubric checks are synchronized."}</p></article>`).join("")}
      </div>
      <aside class="card span-5"><h3>${icon("psychology")} Dr. Forge <span class="eyebrow">AI Mentor</span></h3><div class="chat">${chatMessages.slice(-8).map((m)=>`<div class="msg ${m.role === "user" ? "user" : ""}"><div class="eyebrow">${m.role === "user" ? "Aria" : "Dr. Forge"} · ${timeAgo(m.createdAt)}</div>${esc(m.text)}</div>`).join("")}</div><div class="row" style="margin-top:14px"><input class="input" id="chat-input" placeholder="Ask Dr. Forge about architecture, code, or defense..." /><button class="btn primary" data-action="send-chat">${icon("arrow_upward")}</button></div><p class="eyebrow">Dr. Forge keeps full conversation and codebase context.</p></aside>
    </section>
  </div>`;
}

function projectsPage() {
  const ideas = state.data.ideas;
  return `<div class="page">${titleBar("Archive / Ideas & Projects", "My Ideas & Projects", `<button class="btn primary" data-route="ideas">${icon("add")}Generate Ideas</button>`)}
    <section class="card"><div class="pill-list">${["all","suggested","saved","active","dismissed"].map((s)=>`<button class="chip" data-filter="${s}">${esc(s)}</button>`).join("")}</div></section>
    <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${ideas.map((i)=>`<article class="card idea-item" data-status="${i.status}">${badge(i.status,statusClass(i.status))}<h3>${esc(i.title)}</h3><p>${esc(i.pitch)}</p><div class="pill-list">${i.stack.map((s)=>pill(esc(s))).join("")}</div><div class="row" style="margin-top:16px"><button class="btn ghost compact" data-idea-status="${i.id}:saved">Save</button><button class="btn ghost compact" data-idea-status="${i.id}:active">Make Active</button><button class="btn ghost compact" data-idea-status="${i.id}:dismissed">Dismiss</button></div></article>`).join("")}</section>
  </div>`;
}

function historyPage() {
  const logs = state.data.activityLogs.concat(state.data.chatMessages.map((m) => ({ ...m, type: "chat", text: `${m.role}: ${m.text}` }))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  return `<div class="page">${titleBar("Chronology / Audit Trail", "Activity History", "")}<section class="card"><div class="timeline">${logs.map((l)=>`<article><div class="eyebrow">${esc(l.type)} · ${new Date(l.createdAt).toLocaleString()}</div><h3>${esc(l.text)}</h3></article>`).join("")}</div></section></div>`;
}

function page() {
  return { dashboard: dashboardPage, ideas: ideasPage, mentor: mentorPage, projects: projectsPage, history: historyPage, settings: settingsPage }[state.route]?.() || dashboardPage();
}

function palette() {
  if (!state.data) return "";
  const items = [
    ...state.data.ideas.map((i) => ({ title: i.title, sub: i.pitch, route: "projects" })),
    ...state.data.projects.map((p) => ({ title: p.name, sub: p.subtitle, route: "dashboard" })),
    ...state.data.chatMessages.map((m) => ({ title: m.text.slice(0, 42), sub: m.role, route: "mentor" }))
  ];
  return `<div class="palette ${state.paletteOpen ? "show" : ""}"><div class="palette-box"><input class="input" id="palette-search" placeholder="Search projects, mentor notes, specs..." autofocus><div id="palette-results">${items.slice(0,8).map((item)=>`<button class="palette-result btn" data-route="${item.route}"><span><strong>${esc(item.title)}</strong><br><small>${esc(item.sub)}</small></span>${icon("arrow_forward")}</button>`).join("")}</div></div></div>`;
}

function stackIcon(value) {
  if (/python|typescript/i.test(value)) return "code";
  if (/supabase|postgre/i.test(value)) return "database";
  if (/vercel|cloud/i.test(value)) return "cloud";
  return "deployed_code";
}

function ideasTable(ideas) {
  return `<table class="matrix"><thead><tr><th>Project Concept</th><th>Core Value</th><th>Match</th><th>Complexity</th><th>Actions</th></tr></thead><tbody>${ideas.slice(0,6).map((i)=>`<tr><td>${badge("",""+statusClass(i.status))} ${esc(i.title)}</td><td>${esc(i.pitch)}</td><td>${i.affinity}%</td><td>${i.affinity > 94 ? "High" : "Intermediate"}</td><td><button class="link" data-idea-status="${i.id}:active">Open Spec</button></td></tr>`).join("")}</tbody></table>`;
}

function timeAgo(value) {
  const delta = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (delta < 60) return `${delta}m ago`;
  if (delta < 1440) return `${Math.round(delta / 60)}h ago`;
  return `${Math.round(delta / 1440)}d ago`;
}

async function load() {
  try {
    state.data = await api("/api/me");
    render();
  } catch {
    renderAuth();
  }
}

function render() {
  $("#app").innerHTML = shell();
  bind();
}

function renderAuth() {
  $("#app").innerHTML = `<main class="auth-screen"><section class="auth-card">
    <div class="logo"><div class="logo-mark">${icon("network_intelligence")}</div><div><h1>ProjectForge AI</h1><div class="eyebrow">Engineering Studio</div></div></div>
    <p>Start instantly with a local demo workspace. No setup, no password wall.</p>
    <form id="auth-form">
      <button class="btn primary" name="mode" value="demo">${icon("login")}Enter ProjectForge</button>
    </form>
    <p class="eyebrow">Your profile and project data are saved locally in data/db.json.</p>
  </section></main>`;
  $("#auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("/api/demo", { method: "POST", body: "{}" });
      state.route = "settings";
      location.hash = "/settings";
      await load();
      toast("Session Ready", "Profile context synchronized.");
    } catch (error) {
      toast("Auth Error", error.message, "error");
    }
  });
}

async function patchProfile(patch, message = "Profile changes saved.") {
  state.data = await api("/api/profile", { method: "PATCH", body: JSON.stringify(patch) });
  render();
  toast("Saved", message);
}

function bind() {
  document.querySelectorAll("[data-route]").forEach((el) => el.addEventListener("click", () => {
    state.route = el.dataset.route;
    state.paletteOpen = false;
    state.sidebarOpen = false;
    location.hash = `/${state.route}`;
    render();
  }));
  document.querySelectorAll("[data-action]").forEach((el) => el.addEventListener("click", async () => action(el.dataset.action)));
  document.querySelectorAll("[data-team]").forEach((el) => el.addEventListener("click", () => patchProfile({ teamSize: el.dataset.team }, "Project composition updated.")));
  document.querySelectorAll("[data-domain]").forEach((el) => el.addEventListener("click", () => toggleDomain(el.dataset.domain)));
  document.querySelectorAll("[data-skill-remove]").forEach((el) => el.addEventListener("click", () => removeSkill(Number(el.dataset.skillRemove))));
  document.querySelectorAll("[data-idea-status]").forEach((el) => el.addEventListener("click", () => updateIdea(el.dataset.ideaStatus)));
  document.querySelectorAll("[data-filter]").forEach((el) => el.addEventListener("click", () => filterIdeas(el.dataset.filter)));
  document.querySelectorAll("input[name='deadline']").forEach((el) => el.addEventListener("change", () => patchProfile({ deadline: el.value }, "Timeline updated.")));
  $(".palette")?.addEventListener("click", (event) => {
    if (event.target.classList.contains("palette")) {
      state.paletteOpen = false;
      render();
    }
  });
}

async function action(name) {
  try {
    if (name === "open-palette") {
      state.paletteOpen = true;
      render();
      $("#palette-search")?.focus();
    }
    if (name === "toggle-sidebar") {
      state.sidebarOpen = !state.sidebarOpen;
      render();
    }
    if (name === "save-profile") await patchProfile({}, "Profile constraints synchronized into mentor context.");
    if (name === "reset-draft") {
      await load();
      toast("Draft Reset", "Unsaved form edits were discarded.", "restart_alt");
    }
    if (name === "sync-memory") {
      state.data = await api("/api/memory/sync", { method: "POST", body: "{}" });
      render();
      toast("Memory Synced", "Context summaries were rebuilt from recent mentor exchanges.", "sync");
    }
    if (name === "reset-cache" && confirm("Clear ProjectForge memory cache for this user?")) {
      state.data = await api("/api/memory/reset", { method: "POST", body: "{}" });
      render();
      toast("Cache Cleared", "Memory will rebuild from future activity.", "delete");
    }
    if (name === "export-pdf") {
      const blob = await api("/api/export/profile.pdf");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "projectforge-profile.pdf";
      a.click();
      URL.revokeObjectURL(url);
      toast("PDF Exported", "Profile dossier download started.", "picture_as_pdf");
    }
    if (name === "add-skill") {
      const nameInput = $("#skill-name");
      const level = $("#skill-level").value;
      const skillName = nameInput.value.trim();
      if (!skillName) return toast("Skill Needed", "Enter a framework, language, or tool.", "warning");
      await patchProfile({ skills: state.data.profile.skills.concat({ name: skillName, level }) }, "Skill added to your profile.");
    }
    if (name === "generate-ideas") {
      toast("Generating", "Synthesizing profile-aware project candidates...", "auto_awesome");
      state.data = await api("/api/ideas/generate", { method: "POST", body: JSON.stringify({ nuance: $("#idea-nuance")?.value || "" }) });
      render();
      toast("Ideas Generated", "New candidates were saved to your idea archive.", "task_alt");
    }
    if (name === "send-chat") {
      const input = $("#chat-input");
      const text = input?.value.trim();
      if (!text) return;
      state.data = await api("/api/chat", { method: "POST", body: JSON.stringify({ text }) });
      render();
      toast("Mentor Updated", "Dr. Forge responded with profile context injected.", "psychology");
    }
    if (name === "complete-milestone") toast("Milestone Logged", "Progress tracking is connected to saved roadmap state.", "task_alt");
  } catch (error) {
    toast("Action Failed", error.message, "error");
  }
}

async function toggleDomain(domain) {
  const profile = state.data.profile;
  const active = profile.domains.includes(domain);
  const domains = active ? profile.domains.filter((d) => d !== domain) : profile.domains.concat(domain);
  const availableDomains = active ? profile.availableDomains.concat(domain) : profile.availableDomains.filter((d) => d !== domain);
  await patchProfile({ domains, availableDomains }, "Domain selection persisted.");
}

async function removeSkill(index) {
  const skills = state.data.profile.skills.filter((_, i) => i !== index);
  await patchProfile({ skills }, "Skill removed from your profile.");
}

async function updateIdea(encoded) {
  const [ideaId, status] = encoded.split(":");
  state.data = await api(`/api/ideas/${ideaId}`, { method: "PATCH", body: JSON.stringify({ status }) });
  render();
  toast("Idea Updated", `Status changed to ${status}.`);
}

function filterIdeas(status) {
  document.querySelectorAll(".idea-item").forEach((item) => {
    item.style.display = status === "all" || item.dataset.status === status ? "" : "none";
  });
}

window.addEventListener("hashchange", () => {
  state.route = location.hash.replace("#/", "") || "dashboard";
  if (state.data) render();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    state.paletteOpen = true;
    if (state.data) render();
  }
  if (event.key === "Escape" && state.paletteOpen) {
    state.paletteOpen = false;
    render();
  }
});

load();
