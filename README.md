# SafeCircle

**Tell your story once. AI turns it into coordinated action across every department, and you stay in control of who knows what.**
ServiceNow hackathon 2026, Track 03: Joined-Up Case Management. AI-coordinated case management with a human in the loop.

## How it works

1. **Two ways in.** Fully anonymous, or email + name + roll number. Staff always see a random alias.
2. **Tell it once.** SafeCircle AI (Gemini, server-side) reads the story and picks tasks from a fixed catalog
   for the departments that can help, with a plain reason for each and a risk level.
3. **The student checks the plan.** Every team, why it was chosen and how each task starts. Any team can be
   removed (with a warning when removing one that matters). Nothing is sent before they confirm.
4. **Parallel by default, smart dependencies.** Independent tasks start at once. Fixed rules in code:
   - anti-ragging inquiry waits for the hostel room change (move the student before anyone is questioned);
   - condoning absences waits for the first counselling session (the counsellor's note);
   - attendance, tutor and hostel tasks wait for the roll number. Marking a task done unblocks what waited on it.
5. **Human in the loop.** The wellbeing lead sees only cases needing a person: high risk, a department flag,
   an overdue task (each task has a deadline: 12 h for high risk, 24 to 72 h otherwise), or the student asking.
   The lead can step in, chat, add, cancel or force-start tasks, and resolve.
6. **Add what I missed.** New details join the same case; the AI adds only the new tasks.
   One new case per student per day (`config/limits.newCaseHours`, default 24); additions and helplines are never limited.

## Roles

| Role | Sees | Does |
| --- | --- | --- |
| Student | Own plan, tracker, who viewed | Tells story, checks/edits plan, adds details, shares identity, asks for a person |
| Wellbeing lead | Cases needing a human first, all plans and tasks | Steps in, chats, overrides the AI, resolves |
| Counselling / Anti-ragging | Their tasks + story when on the plan (logged) | Mark done, flag for a human |
| Attendance / Tutor / Hostel | Their tasks, name + roll number only | Mark done, flag for a human |

## Architecture

```
Next.js 15 (App Router)                      Firebase Auth (anonymous + email)
  app/api/analyze  -> Gemini (server only)   Cloud Firestore
  lib/plan.ts      catalog, dependency rules,  users/{uid}             role, alias, lastCaseAt
                   offline fallback planner    cases/{id}              plan, risk, consent, identity
  lib/data.ts      reads/writes + hooks        cases/{id}/private/story  story + additions
  app/student  app/lead  app/dept              actions/{id}            tasks: status, dependsOn, dueAt, flags
firestore.rules  enforces consent, the daily limit, risk can't be lowered, and unblocking only when dependencies are done.
```

The AI never writes free-form actions: it can only choose catalog tasks, and every answer is validated
(`sanitizePlan`). If the rules see danger words, the case is high risk whatever the model says. Without a
`GEMINI_API_KEY` the app uses the rule-based planner, so it always works.

Simplification for the hackathon: tasks are written from the student's own session and constrained by
`firestore.rules`. In production, plan confirmation would move to a server function with the Admin SDK.

## Setup

```bash
cp .env.example .env.local   # fill in Firebase config and GEMINI_API_KEY
npm install
npm run dev
```

1. Create a Firebase project with Firestore and Authentication (Anonymous + Email/Password).
2. Put the web app config into `.env.local`, plus `GEMINI_API_KEY` from Google AI Studio (server-only, never `NEXT_PUBLIC_`).
3. Create the Firestore document `config/staff` with a field `code` (a long random string).
   Staff accounts can only be created with this code, and no app user can ever read it.
4. Deploy the rules: `firebase deploy --only firestore:rules,auth`.

### Demo mode (presentations only)

Set `NEXT_PUBLIC_DEMO_MODE=true` plus `NEXT_PUBLIC_DEMO_PASSWORD` and `NEXT_PUBLIC_DEMO_STAFF_CODE`
in `.env.local` to enable the `/demo` role picker and the floating role switcher. Demo accounts are
created on first use. Anything prefixed `NEXT_PUBLIC_` is visible in the browser bundle, so never
enable demo mode on a deployment that holds real student data.

## Security

- **Consent is enforced in the database.** Departments never read cases, only tasks addressed to them.
  Story-reader teams read a story only when they're on the student's confirmed plan.
- **The Gemini key stays on the server.** `/api/analyze` only answers signed-in users (ID token checked).
- **Record tasks stay blocked** until the student shares identity; blocked tasks open only when the rules confirm every dependency is done.
- **Staff sign-up needs a code** in `config/staff`, which no client can read.
- **Every staff view** is written to an access log the student can read.
- **No secrets in the repo.** Config lives in `.env.local` (git-ignored).

## Deploy rules

```bash
firebase deploy --only firestore:rules
```
