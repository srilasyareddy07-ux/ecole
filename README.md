# ✦ Ecole — Learn Different. Learn Your Way.

Ecole is a full‑stack, AI‑powered classroom. Students pick their education level and course,
get a curriculum, and learn a topic in an adaptive AI classroom (powered by **Groq**), then
evaluate themselves with personalized, AI‑generated tests that adapt to their weak areas.

## Tech stack

| Layer      | Choice                                                                 |
|------------|-------------------------------------------------------------------------|
| Frontend   | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide icons |
| Backend    | Next.js API routes (same app — deploys as one project on Vercel)       |
| Database   | PostgreSQL via Prisma ORM (works with Vercel Postgres, Neon, Supabase) |
| Auth       | NextAuth.js — email/password (hashed with bcrypt) + optional Google OAuth |
| AI         | **Groq API only** (`llama-3.3-70b-versatile` by default) for teaching and evaluation |

No other AI provider is used anywhere in the app.

## Project structure

```
src/
  app/
    page.tsx                 # Landing page
    login/                   # Login / signup
    onboarding/               # Education level → course → class/semester wizard
    home/                     # Dashboard: AI search, continue learning, subjects, AI recommendation
    subjects/[subject]/       # Topic list per subject
    classroom/[subject]/[topic] # AI classroom: modes + adaptive chat teaching
    evaluate/                 # Evaluate Me: scope → subject/topic → difficulty → live test → results
    progress/                 # Mastery/progress dashboard
    settings/                 # Account + profile
    api/
      auth/[...nextauth]      # NextAuth handler
      auth/register           # Signup endpoint
      onboarding              # Saves profile + generates subject list from curriculum
      curriculum               # Returns subjects/topics for the logged-in student
      progress                 # Reads/updates topic progress
      ai/teach                 # Adaptive AI teaching (Groq)
      ai/evaluate               # Personalized test generation + grading (Groq)
  components/                 # AppShell (sidebar + mobile nav), AIOrb, Providers
  lib/
    curriculum.ts             # Source-of-truth syllabus (AI teaches/tests from this, not invented)
    groq.ts                    # Groq API wrapper
    auth.ts                    # NextAuth config
    prisma.ts                  # Prisma client singleton
prisma/schema.prisma          # User, Profile, UserSubject, TopicProgress, Evaluation
```

## 1. Get a Groq API key

Create a free key at **https://console.groq.com/keys**. This is the only AI provider used.

## 2. Get a Postgres database

Any of these work great with Vercel:
- **Vercel Postgres** (Storage tab in your Vercel project)
- **Neon** (https://neon.tech) — free tier, works well locally too
- **Supabase** (https://supabase.com)

Copy the connection string — you'll use it as `DATABASE_URL`.

## 3. Local setup

```bash
npm install
cp .env.example .env.local
# then fill in DATABASE_URL, NEXTAUTH_SECRET, GROQ_API_KEY in .env.local

# generate a NEXTAUTH_SECRET:
openssl rand -base64 32

npx prisma db push     # creates tables in your Postgres database
npm run dev            # http://localhost:3000
```

### Optional: Google sign-in

Leave `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` blank to skip it — the app works fully with
email/password. To enable it, create OAuth credentials in the Google Cloud Console with redirect
URI `https://<your-domain>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google`
for local dev), then add the two env vars.

## 4. Push to GitHub

```bash
cd ecole
git init
git add .
git commit -m "Ecole: AI-powered adaptive classroom"
git branch -M main
git remote add origin https://github.com/<your-username>/ecole.git
git push -u origin main
```

## 5. Deploy on Vercel

1. Go to https://vercel.com/new and import your GitHub repo.
2. Framework preset: **Next.js** (auto-detected).
3. Add environment variables in the Vercel project settings:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` → `https://<your-vercel-domain>`
   - `GROQ_API_KEY`
   - `GROQ_MODEL` (optional, defaults to `llama-3.3-70b-versatile`)
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (optional)
4. Deploy. The `postinstall` script runs `prisma generate` automatically.
5. After the first deploy, run `npx prisma db push` once (locally, pointed at your production
   `DATABASE_URL`) to create the tables in your production database — or add it as a one-off
   Vercel build step.

## Design system

Dark, soft-light glassmorphism. Background `#0B111A`, cards `#111A26` / `#162231`, sky-blue accent
`#6EC8FF`, Inter typeface, Lucide icons, subtle fade/slide animations only — no flashy effects.
Every screen (landing, auth, onboarding, home, classroom, evaluation) shares the same tokens defined
in `tailwind.config.ts` and `globals.css`.

## How the AI stays on-curriculum

`src/lib/curriculum.ts` is the single source of truth for what subjects/topics exist for each
education level, course, branch and semester. Every Groq prompt (teaching and evaluation) is given
the exact topic list for the student's context and instructed not to invent syllabus outside of it.

## Known limitations (by design, for a lean MVP)

- The evaluation answer key is generated by Groq and returned to the client so the quiz can be
  taken and graded in one flow; for a production deployment you'd want to store the generated
  test server-side (keyed by a session id) instead of round-tripping the answer key through the
  browser.
- Chat history for the AI classroom lives in React state per session (not persisted) — topic
  *progress* is persisted, but the conversation itself resets if you leave the page.
- Light mode tokens are defined in Tailwind but the UI currently ships dark-mode only.
