# SafeCircle

**Tell it once. Choose who's in your circle.**
ServiceNow hackathon 2026, Track 03: Joined-Up Case Management.

Students start privately (fully anonymous, or with an email no staff can see), tell their story once,
and decide which teams are in their circle. Story-reader teams (counselling, anti-ragging) can read
the story only if the student allows it. Task-only teams (attendance, tutor, hostel) never see the
story. They get action cards. Every staff view is logged for the student.

## The fastest way to see it: `/demo`

With demo mode on (see Setup), open **http://localhost:3000/demo**. It explains every role and has a 7-step guided walkthrough.
Every button signs you in as the right role (demo accounts are created automatically on first use)
and opens the right screen. On any screen, the **Demo** button at the bottom-right switches role in
one click.

### Roles

| Role | Who | Sees | Does | Never |
| --- | --- | --- | --- | --- |
| Student | Dhruv | Own story, tracker, who viewed | Tells story once, picks circle, chats, reveals identity | Repeats the story |
| Circle Lead | Ms. Anjali Sharma | All cases, the story as allowed | Takes case, chats, sends action cards, resolves | Sends tasks outside the circle |
| Attendance office / Tutor / Hostel | task-only departments | Only their action cards | Do the task, Mark done | See the story |
| Counselling / Anti-ragging | story-reader departments | Their cards + story if allowed | Read shared story (logged), Mark done | Read it without consent |

### The guided story (7 steps)

1. **Student**: tell the story once, choose the circle, send.
2. **Circle Lead**: open the new case, Take this case, say hello.
3. **Student**: read the reply, share identity.
4. **Circle Lead**: send "Hold attendance penalty" (Attendance) and "Book a first counselling session" (Counselling).
5. **Attendance office**: sees only roll no. + task, Mark done.
6. **Counselling centre**: read the shared story (logged), Mark done.
7. **Student**: tracker is green; Who viewed shows every view.

## Architecture

```
Next.js (App Router, client components)  ──>  Firebase Auth (anonymous + email)
   app/student  app/lead  app/dept        ──>  Cloud Firestore
   app/demo (role picker + guide)               users/{uid}            role, alias / department
   components/  (CircleViz, Tracker, Chat)      cases/{id}             status, tags, consent, identity
   lib/data.ts  (all reads/writes + hooks)      cases/{id}/private/story   the story (consent-gated)
   lib/demo.ts  (demo accounts)                 cases/{id}/messages    student <-> Circle Lead
                                                actions/{id}           action cards per department
                                                accessLog/{id}         every staff view
firestore.rules = the security layer: consent, roles and identity checks run in the database.
```

## Three screens

| Route | Who | What |
| --- | --- | --- |
| `/start`, `/student` | Student | Start anonymously, tell the story, set My Circle, track help, chat, reveal identity |
| `/lead` | Circle Lead | All cases (urgent and 48h-untouched first), read story, take case, send action cards, chat |
| `/dept` | Department | Only its own action cards; story-reader teams can open the story if consented |

## Setup

```bash
cp .env.example .env.local   # fill in your Firebase web config
npm install
npm run dev
```

1. Create a Firebase project with Firestore and Authentication (Anonymous + Email/Password).
2. Put the web app config into `.env.local`.
3. Create the Firestore document `config/staff` with a field `code` (a long random string).
   Staff accounts can only be created with this code, and no app user can ever read it.
4. Deploy the rules: `firebase deploy --only firestore:rules,auth`.

### Demo mode (presentations only)

Set `NEXT_PUBLIC_DEMO_MODE=true` plus `NEXT_PUBLIC_DEMO_PASSWORD` and `NEXT_PUBLIC_DEMO_STAFF_CODE`
in `.env.local` to enable the `/demo` role picker and the floating role switcher. Demo accounts are
created on first use. Anything prefixed `NEXT_PUBLIC_` is visible in the browser bundle, so never
enable demo mode on a deployment that holds real student data.

## Security

- **Consent is enforced in the database.** `firestore.rules` decides who can read a story, send an
  action card or see a case. The UI only reflects those rules.
- **Departments can never read cases**, only action cards addressed to them. Story-reader teams
  can read a story only when the student put them in the circle.
- **Record-touching tasks** (attendance, tutor, hostel) are refused until the student reveals identity.
- **Staff sign-up needs a code** stored in `config/staff`, a document no client can read or write.
- **Profiles are readable only by their owner.**
- **Every staff view** of a case writes to an access log the student can read.
- **No secrets in the repo.** Config lives in `.env.local` (git-ignored). Restrict your Firebase API
  key to your domains in Google Cloud Console before deploying.

## Where the innovation lives

| Feature | Where |
| --- | --- |
| Anonymous first, identity later | `app/start`, `lib/data.ts` (`startAnonymous`, `secureWithEmail`), Identity tab on the case page |
| Student holds the key (My Circle) | `components/CircleViz.tsx`, `app/student/new` step 2, My circle tab |
| Departments see actions, not stories | `app/dept`, rules on `/actions` and `/cases/{id}/private` |
| One case, one Circle Lead | `app/lead`, "Take this case" |
| Tracker + 48-hour rule | `components/Tracker.tsx`, `needsAttention()` in `lib/helpers.ts` |
| Access log | `logAccess()` in `lib/data.ts`, "Who viewed" tab |
| Danger detection | `detectDanger()` + `CrisisPanel` (112, Tele-MANAS 14416, Anti-Ragging 1800-180-5522) |
| Consent enforced by the database | `firestore.rules` |

## Demo script (3 minutes)

1. Open `/start` in a private window, then click **Start anonymously** (you become e.g. "Quiet Falcon").
2. Write Dhruv's story (ragging in the hostel, skipping classes, attendance warning, marks dropping).
   The tags light up and the circle suggests counselling, anti-ragging, attendance and tutor.
3. Send it. The tracker shows "Case received" and the code.
4. In a normal window, sign in at `/staff` as the Circle Lead. The new case sits on top. Open it
   (this is logged for the student) and press **Take this case**. Say hello in Conversation.
5. Try sending an attendance task: it's blocked until the student reveals identity.
6. As the student, go to **Your identity** and share name and roll number.
7. As the lead, send "Hold attendance penalty" to the Attendance office.
8. Sign in as the Attendance office. It sees one card with roll number and task only, and no story. Mark done.
9. Back as the student, the tracker turns green, and **Who viewed** shows every view.

## Deploy rules

```bash
firebase deploy --only firestore:rules,auth
```
