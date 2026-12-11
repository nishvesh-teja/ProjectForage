# ProjectForge AI

ProjectForge AI is a **hackathon project** — a working demo built during a hackathon to show how an AI studio can help a final-year Computer Science student plan and track their capstone project.

It is a local full-stack prototype: a dark dashboard-style website plus a small Node.js server. Everything runs on your machine with no installs and no database setup. Sign in with one click, edit your profile, generate project ideas, chat with an AI mentor, and export your profile as a PDF.

> Note: this is a hackathon prototype, so the "AI" is simulated. Idea generation and mentor replies come from simple built-in logic in `server.js` (no real LLM is connected yet), which keeps the demo instant and offline-friendly.

## Features

Everything below is inside the website, behind the one-click demo sign-in.

**Dashboard**
- Welcome view with four summary cards: active project, saved ideas, milestone progress, and mentor memory status
- The active project (seeded as *MediScan AI*, a chest X-ray triage tool) with its 5-step milestone roadmap
- Your skills, a feed of your latest activity, and your top ideas

**AI Idea Generator**
- Generates 4 project ideas matched to your profile, each with a "fit" score (affinity %)
- Save an idea, make it active, or dismiss it
- A comparison table of your shortlisted ideas
- A "nuance" box where you can type what kind of idea you want

**Mentor Workspace**
- Your project milestones with status badges and a progress bar
- Chat with **Dr. Forge**, the AI mentor — replies use your capstone track, deadline, and active project

**My Ideas & Projects**
- Your full idea archive with filters: all, suggested, saved, active, dismissed

**Activity History**
- One timeline of everything that happened: profile updates, ideas generated, and mentor chats

**Profile & Settings**
- Your student profile: program, university, graduation, capstone track
- Edit your deadline, team size (solo or team of 2–4), skills (add/remove, with levels), and domains of interest (tap to toggle)
- Preferred tech stack display
- **Memory health** widget with a token-savings ring, plus Sync and Reset Cache buttons
- **Export PDF** — downloads your profile summary as `projectforge-profile.pdf`

**Around the app**
- Sidebar with navigation, active-sprint progress, and a Generate Ideas shortcut
- Command palette — press `Ctrl + K` (or `Cmd + K`) to jump between ideas, projects, and chats; `Esc` closes it
- Toast notifications confirming each action
- Fully responsive — the sidebar becomes a drawer on mobile

## Quick start

**You need:** Node.js 18 or newer. That's it — there are no dependencies to install.

```bash
npm run dev
```

Then open <http://localhost:4173> and click **Enter ProjectForge**. You'll land on the Profile & Settings page with a ready-made demo workspace.

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm start` | Start the server |
| `npm run check` | Quick syntax check of the backend |

## Demo account and data

The demo button signs you in as **Aria Chen** (`aria@projectforge.local`) and seeds a full workspace: profile, the MediScan AI project with 5 milestones, 3 starter ideas, a short mentor conversation, and a memory record.

All data is stored in one file, `data/db.json`, so your edits survive restarts. (Backend register/login endpoints exist in `server.js`, but the website itself only uses the demo button.)

**Start over:** stop the server, replace `data/db.json` with empty collections, then restart and sign in again:

```json
{ "users": [], "profiles": [], "ideas": [], "projects": [],
  "milestones": [], "chatMessages": [], "activityLogs": [], "memory": [] }
```

## How it works (in short)

- The website is a single page (`public/index.html` + `public/app.js` + `public/styles.css`) with hash routes like `#/dashboard` and `#/ideas`.
- `server.js` is the whole backend — routes, sign-in, data, and the simulated AI. It uses only Node built-ins.
- After sign-in you get a session cookie; each action calls the API and returns your full data bundle (profile, projects, ideas, chat, memory, activity), and the page re-renders.
- Sign-in sessions are kept in server memory, so restarting the server signs you out (just click the demo button again).

## Tech stack

- **Backend:** Node.js (`http`, `fs`, `path`, `crypto` only — zero packages)
- **Frontend:** plain HTML, CSS, and JavaScript (no framework, no build step)
- **Storage:** a single JSON file, `data/db.json`
- **Design:** dark theme defined in `tailwind.config.js` tokens, implemented by hand in `public/styles.css`
- **Fonts/icons:** Inter, JetBrains Mono, and Material Symbols from Google Fonts (needs internet; falls back gracefully offline)

## Project structure

```
├── server.js            # Entire backend: API, sign-in, simulated AI, PDF export
├── package.json         # Scripts and Node version (no dependencies)
├── tailwind.config.js   # Design tokens (reference only — not compiled)
├── data/db.json         # All stored data
└── public/
    ├── index.html       # Page shell
    ├── app.js           # All pages and interactions
    └── styles.css       # All styling
```

## Configuration

Optional environment variables (set them in your shell — a `.env` file is **not** loaded automatically):

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `4173` | Port the server listens on |
| `SESSION_SECRET` | `dev-projectforge-secret` | Signs sign-in cookies — change this if you ever share the server |
| `LLM_API_KEY` | — | Reserved for a future real AI integration; not used yet |

Example (Windows PowerShell): `$env:PORT = "8080"` then `npm run dev`.

## API at a glance

All data routes need the sign-in cookie and return your full data bundle as JSON.

- `POST /api/demo` — one-click demo sign-in · `POST /api/register` / `POST /api/login` — email + password accounts (API only) · `POST /api/logout`
- `GET /api/me` — your profile, projects, ideas, chat, memory, and activity
- `PATCH /api/profile` — update profile fields (skills, domains, deadline, team size)
- `POST /api/ideas/generate` — create 4 new ideas · `PATCH /api/ideas/:id` — set status (`saved` / `active` / `dismissed`)
- `POST /api/chat` — send a mentor message and get Dr. Forge's reply
- `POST /api/memory/sync` / `POST /api/memory/reset` — rebuild or clear the memory summary
- `GET /api/export/profile.pdf` — download the profile PDF

## Hackathon prototype notes

Things that are simplified because this was built as a hackathon demo:

- The AI is simulated with templates (see the note at the top) — connecting a real model means replacing the `aiIdeas` function and the chat reply in `server.js` and using `LLM_API_KEY`.
- A few buttons are decorative: the notifications bell, the active-project pill, and "Log Completed Milestone" only show a toast or do nothing; there is no logout button in the UI.
- A few numbers on screen are fixed demo values (e.g. "98.4% context match", "Thesis Readiness 82%").
- Making an idea "active" does not switch the active project — the project stays MediScan AI, since projects only come from the initial seed.
- Storage is one JSON file rewritten on each change — perfect for a local demo, not for many concurrent users.

---

*ProjectForge AI — built in a hackathon as a local, zero-dependency demo. Run `npm run dev`, open <http://localhost:4173>, and click **Enter ProjectForge**.*
