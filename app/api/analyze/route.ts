import { NextResponse } from "next/server";
import { CATALOG, Plan, ruleBasedPlan, sanitizePlan } from "@/lib/plan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Vercel: allow enough time for the model; we give up on it after 20 s and use the offline planner.
export const maxDuration = 30;

/** Only signed-in SafeCircle users may call the AI (protects the key from abuse). */
async function verifyUser(idToken: string | undefined) {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!idToken || !key) return false;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

const SYSTEM = `You are SafeCircle's case planner for an Indian university's student-wellbeing office.
A student has written about what they are going through. Decide which university teams should act and what each should do.

Rules:
- Choose tasks ONLY from this catalog (kind → team):
${CATALOG.map((c) => `  ${c.kind} → ${c.dept}: ${c.title}`).join("\n")}
- Include a team only if the story gives a real reason. Counselling is usually appropriate when the student is distressed.
- "reason" is written TO the student, warm and plain, one sentence, explaining why that team is involved.
- "note" is practical context FOR the team. Never include story details, names or anything sensitive in a note.
- risk: "high" if there is any sign of self-harm, suicide, violence, threats, or the student being unsafe right now; "medium" for ongoing ragging or harassment; otherwise "low".
- summary: 2–3 short sentences TO the student explaining how their story will be handled. If risk is high, say a human wellbeing lead has been alerted right away.
- tags from: ragging, attendance, academics, hostel, wellbeing, money, career.
Respond with JSON only.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    risk: { type: "STRING", enum: ["low", "medium", "high"] },
    riskReason: { type: "STRING" },
    tags: { type: "ARRAY", items: { type: "STRING", enum: ["ragging", "attendance", "academics", "hostel", "wellbeing", "money", "career"] } },
    departments: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          dept: { type: "STRING", enum: ["counselling", "anti_ragging", "attendance", "academics", "hostel", "accounts", "placement"] },
          reason: { type: "STRING" },
          tasks: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { kind: { type: "STRING", enum: CATALOG.map((c) => c.kind) }, note: { type: "STRING" } },
              required: ["kind", "note"],
            },
          },
        },
        required: ["dept", "reason", "tasks"],
      },
    },
  },
  required: ["summary", "risk", "riskReason", "tags", "departments"],
};

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const idToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!(await verifyUser(idToken))) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const story = String(body?.story ?? "").slice(0, 6000);
  const addition = body?.addition ? String(body.addition).slice(0, 3000) : null;
  const existingKinds: string[] = Array.isArray(body?.existingKinds) ? body.existingKinds : [];
  if (story.trim().length < 10) return NextResponse.json({ error: "The story is too short." }, { status: 400 });

  // For an addition, analyse the full story but keep only what is new.
  const fullText = addition ? `${story}\n\nAdded later by the student:\n${addition}` : story;
  const fallback = ruleBasedPlan(fullText);
  let plan: Plan = fallback;

  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const prompt = addition
        ? `Original story:\n"""${story}"""\n\nThe student has now added:\n"""${addition}"""\n\nTasks already planned (do not repeat these kinds): ${existingKinds.join(", ") || "none"}.\nReturn ONLY the new teams/tasks the addition requires (an empty departments list is fine), an updated risk, and a summary that tells the student what changed.`
        : `Student's story:\n"""${story}"""`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0.2 },
        }),
      });
      if (r.ok) {
        const j = await r.json();
        const text = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          if (addition && Array.isArray(parsed.departments) && parsed.departments.length === 0) {
            plan = { ...sanitizePlan({ ...parsed, departments: [] }, fallback), departments: [] };
          } else plan = sanitizePlan(parsed, fallback);
        }
      } else {
        console.error("Gemini error", r.status, await r.text());
      }
    } catch (e) {
      console.error("Gemini call failed", e);
    }
  }

  if (addition) {
    // Only return tasks that aren't already on the case.
    plan = {
      ...plan,
      departments: plan.departments
        .map((d) => ({ ...d, tasks: d.tasks.filter((t) => !existingKinds.includes(t.kind)) }))
        .filter((d) => d.tasks.length > 0),
    };
  }
  if (addition && plan.engine === "rules") {
    const n = plan.departments.reduce((x, d) => x + d.tasks.length, 0);
    plan = {
      ...plan,
      summary: n
        ? `We read what you added and found ${n} new task${n > 1 ? "s" : ""} for ${plan.departments.length} team${plan.departments.length > 1 ? "s" : ""}. Everything already on your case stays as it is.`
        : "We read what you added. Your existing tasks already cover it, so nothing new is needed.",
    };
  }
  return NextResponse.json({ plan });
}
