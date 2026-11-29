// Edge Function: report-spec
// Turns a typed request ("HOFs of Sector A with photo and a signature column")
// into a small JSON report spec. It receives ONLY the typed sentence, the list of
// valid field keys and the sector names. No member data is ever sent to the AI.
//
// Secrets:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// Optional: supabase secrets set ANTHROPIC_MODEL=claude-haiku-5-5
// Deploy:   supabase functions deploy report-spec
//           (if you get "Invalid JWT", deploy with --no-verify-jwt; this function
//            verifies the user and their role itself)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-haiku-5-5";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

// Best-effort per-user limit (resets when the function instance recycles).
const hits = new Map<string, number[]>();
function limited(uid: string) {
  const now = Date.now();
  const recent = (hits.get(uid) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(uid, recent);
  return recent.length > 15;
}

const TOOL = {
  name: "build_report",
  description: "Return the report settings that match the user's request.",
  input_schema: {
    type: "object",
    properties: {
      search: { type: "string", description: "Name/ITS text filter, or comma-separated ITS numbers. Empty if not asked." },
      startAge: { type: "integer", minimum: 0, maximum: 120 },
      endAge: { type: "integer", minimum: 0, maximum: 120 },
      sector: { type: "string", description: "Exactly one of the provided sector names, or empty." },
      gender: { type: "string", enum: ["", "Male", "Female"] },
      status: { type: "string", enum: ["", "Active", "Inactive"] },
      hofOnly: { type: "boolean" },
      hasPhone: { type: "boolean" },
      template: { type: "string", enum: ["detailed", "compact", "hof"] },
      columns: { type: "array", items: { type: "string" }, description: "Keys from the provided field list only." },
      extraCols: { type: "array", items: { type: "string" }, maxItems: 6, description: "Blank columns to write in by hand, e.g. Signature, Remarks." },
      layout: { type: "string", enum: ["auto", "portrait", "landscape"] },
      explanation: { type: "string", description: "One short sentence describing what was built." },
    },
    required: ["columns", "template", "explanation"],
  },
};

const SYSTEM = `You configure a printable member-report builder for a community database.
Rules:
- Pick "columns" ONLY from the provided field keys. Always include "its" and "name" unless the user says otherwise.
- "sector" must be exactly one of the provided sector names, otherwise leave it empty.
- "Heads of family" / "HOF" / "HOF directory" => hofOnly true and template "hof".
- Sheets that need handwriting (signature, attendance, remarks, tick, amount received) => put those words in "extraCols", NOT in "columns".
- "photo" is a field key; use it only if the user asks for photos.
- "landscape"/"portrait" only if requested, else "auto".
- Do not invent filters the user did not ask for. Never output anything except the tool call.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ error: "Sign in first." }, 401);

  // Verify the user and require an admin/editor role.
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) return json({ error: "Session expired. Please sign in again." }, 401);
  const { data: roleRow } = await supabase.from("user_roles").select("role").eq("user_id", userData.user.id).maybeSingle();
  if (!roleRow || !["admin", "editor"].includes(roleRow.role)) return json({ error: "Editor or admin access is required." }, 403);
  if (limited(userData.user.id)) return json({ error: "Too many requests. Wait a minute and retry." }, 429);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const request = typeof body?.request === "string" ? body.request.trim().slice(0, 600) : "";
  const fields = Array.isArray(body?.fields) ? body.fields.slice(0, 150).map((f: any) => ({ key: String(f?.key ?? "").slice(0, 60), label: String(f?.label ?? "").slice(0, 80) })) : [];
  const sectors = Array.isArray(body?.sectors) ? body.sectors.slice(0, 100).map((s: any) => String(s).slice(0, 80)) : [];
  if (!request) return json({ error: "Type what report you want." }, 400);
  if (!fields.length) return json({ error: "Field list is missing." }, 400);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ error: "AI is not configured on the server." }, 500);

  const prompt = `Valid field keys (key = label):\n${fields.map((f: any) => `${f.key} = ${f.label}`).join("\n")}\n\nSector names:\n${sectors.join("\n") || "(none)"}\n\nUser request:\n${request}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 800,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
      tools: [TOOL],
      tool_choice: { type: "tool", name: "build_report" },
    }),
  });
  if (!res.ok) {
    console.error("Anthropic error", res.status, await res.text());
    return json({ error: "The AI service could not process this request." }, 502);
  }
  const data = await res.json();
  const block = (data.content ?? []).find((b: any) => b.type === "tool_use");
  if (!block?.input) return json({ error: "The AI did not return a report. Try rephrasing." }, 502);
  return json({ spec: block.input });
});
