import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MAX_DAILY = 500000;
const MAX_BLITZ = 10000;
const MAX_DURATION_MS = 7200000;
const MAX_SUBMISSIONS_PER_WINDOW = 20;
const WINDOW_MS = 10 * 60 * 1000;
const DIFFS = new Set(["disciple", "watchman"]);
const DIFF_SCORE = { disciple: 0.85, watchman: 1 };
const DAILY_MAX_ATTEMPTS = 20;
const DAILY_MAX_BASE = 348000;
const DAILY_MAX_BASE_PER_CORRECT = 17400;

const CORS_HEADERS = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-retry-count",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

/* Browsers may call this function only from the game's own origin. Set ALLOWED_ORIGINS (comma separated) to add
   preview deployments. The native apps are not browsers and ignore CORS. */
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ||
  "https://complete-the-verse.vercel.app,http://localhost:8781,http://127.0.0.1:8781")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

function allowedOrigin(req: Request) {
  const origin = req.headers.get("Origin") || "";
  return ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
}

function withCors(req: Request, res: Response) {
  const headers = new Headers(res.headers);
  headers.set("Access-Control-Allow-Origin", allowedOrigin(req));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS }
  });
}

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDay(offsetDays: number) {
  return new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

/* play_date is the player's local calendar day, so it can sit one day
   ahead of UTC (east of Greenwich) or behind it (west, or a run finished
   just after midnight). */
function validDate(value: unknown) {
  const date = String(value || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + "T00:00:00.000Z");
  if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false;
  return date >= utcDay(-2) && date <= utcDay(1);
}

function diffScore(diff: string) {
  return DIFF_SCORE[diff] != null ? DIFF_SCORE[diff] : DIFF_SCORE.watchman;
}

function settleDaily(row) {
  const ds = diffScore(String(row.diff || "watchman"));
  const correct = Math.max(0, Number(row.correct) || 0);
  const attempts = Math.max(0, Number(row.attempts) || 0);
  const best = Math.max(0, Number(row.best) || 0);
  const base = Math.max(0, Math.round(Number(row.baseScore) || 0));
  const acc = attempts ? correct / attempts : 0;
  const streakBonus = Math.round(best * 120 * ds);
  const accBonus = Math.round(acc * 1200 * ds);
  const survivalBonus = Math.round(correct * 60 * ds);
  const sum = base + streakBonus + accBonus + survivalBonus;
  const total = String(row.reason || "") === "abandon" ? Math.round(sum * 0.85) : sum;
  return { total, accuracy: Math.round(acc * 100) };
}

function validDailyCounts(correct: number, attempts: number, best: number) {
  if (!Number.isInteger(correct) || !Number.isInteger(attempts) || !Number.isInteger(best)) return false;
  if (attempts < 1 || attempts > DAILY_MAX_ATTEMPTS) return false;
  if (correct < 0 || correct > attempts) return false;
  return best >= 0 && best <= correct;
}

function validOptionalDuration(value: unknown) {
  if (value == null) return true;
  const dur = Number(value);
  return Number.isFinite(dur) && dur >= 0 && dur <= MAX_DURATION_MS;
}

function plausibleDaily(row) {
  const correct = Number(row.correct);
  const attempts = Number(row.attempts);
  const best = Number(row.best);
  const base = Number(row.baseScore);
  const accuracy = Number(row.accuracy);
  const score = Number(row.score);
  if (!validDailyCounts(correct, attempts, best)) return false;
  if (!Number.isInteger(base) || !Number.isFinite(accuracy) || !Number.isInteger(score)) return false;
  if (correct === 0 && (base !== 0 || score !== 0)) return false;
  const maxBase = Math.min(DAILY_MAX_BASE, correct * DAILY_MAX_BASE_PER_CORRECT);
  if (base < 0 || base > maxBase) return false;
  if (!validOptionalDuration(row.duration_ms)) return false;
  const settled = settleDaily(row);
  if (Math.abs(accuracy - settled.accuracy) > 1) return false;
  return Math.abs(score - settled.total) <= 1;
}

function plausibleBlitz(row) {
  const score = Number(row.score);
  const correct = row.correct == null ? score : Number(row.correct);
  const survived = Number(row.survived_ms);
  if (!Number.isInteger(score) || !Number.isInteger(correct) || !Number.isFinite(survived)) return false;
  if (score !== correct) return false;
  if (score < 0 || score > MAX_BLITZ) return false;
  if (survived < 0 || survived > MAX_DURATION_MS) return false;
  return true;
}

function dailyRow(body, diff: string) {
  const rawDur = body.duration_ms == null ? null : Number(body.duration_ms);
  return {
    play_date: String(body.play_date),
    score: Number(body.score),
    accuracy: Number(body.accuracy),
    duration_ms: rawDur,
    diff,
    translation: (String(body.translation || "kjv").toLowerCase() === "nkjv") ? "nkjv" : "kjv",
    correct: Number(body.correct),
    attempts: Number(body.attempts),
    best: Number(body.best),
    baseScore: Number(body.baseScore),
    reason: String(body.reason || "")
  };
}

/* The first finished Daily of the day stands; later posts are logged and kept out. */
async function keptDailyScore(supabase, user, row) {
  const existing = await supabase.from("daily_scores")
    .select("score")
    .eq("user_id", user.id)
    .eq("play_date", row.play_date)
    .eq("translation", row.translation)
    .maybeSingle();
  if (existing.error) return json({ error: "rejected" }, 400);
  if (!existing.data) return null;
  return json({ ok: true, score: existing.data.score, kept: true });
}

async function upsertDailyScore(supabase, user, body) {
  if (!validDate(body.play_date)) return json({ error: "invalid-date" }, 400);
  const diff = String(body.diff || "watchman").slice(0, 32);
  if (!DIFFS.has(diff)) return json({ error: "invalid-difficulty" }, 400);
  const row = dailyRow(body, diff);
  if (!plausibleDaily(row)) return json({ error: "rejected" }, 400);
  const score = Math.round(Math.max(0, Math.min(MAX_DAILY, settleDaily(row).total)));
  const accuracy = Math.max(0, Math.min(100, row.accuracy));
  const durationMs = row.duration_ms == null ? null : Math.round(Math.max(0, Math.min(MAX_DURATION_MS, row.duration_ms)));
  const kept = await keptDailyScore(supabase, user, row);
  if (kept) return kept;
  const { error } = await supabase.from("daily_scores").insert({
    user_id: user.id,
    play_date: row.play_date,
    translation: row.translation,
    score,
    accuracy,
    duration_ms: durationMs,
    diff
  });
  if (error && error.code === "23505") return json({ ok: true, kept: true });
  if (error) return json({ error: "rejected" }, 400);
  return json({ ok: true, score });
}

async function upsertBlitzScore(supabase, user, body) {
  const diff = String(body.diff || "watchman").slice(0, 32);
  if (!DIFFS.has(diff)) return json({ error: "invalid-difficulty" }, 400);
  const row = {
    score: Number(body.score),
    survived_ms: Number(body.survived_ms),
    diff,
    correct: body.correct == null ? Number(body.score) : Number(body.correct)
  };
  if (!plausibleBlitz(row)) return json({ error: "rejected" }, 400);
  const survivedMs = Math.round(Math.max(0, Math.min(MAX_DURATION_MS, row.survived_ms)));
  /* Atomic best-only upsert: Postgres serializes conflicts on blitz_scores_user_uidx
     and the blitz_scores_preserve_best BEFORE UPDATE trigger prevents any regression. */
  const { data, error } = await supabase.from("blitz_scores").upsert({
    user_id: user.id,
    score: row.score,
    survived_ms: survivedMs,
    diff,
    created_at: new Date().toISOString()
  }, { onConflict: "user_id" }).select("score").single();
  if (error) return json({ error: "rejected" }, 400);
  return json({ ok: true, score: (data && data.score != null) ? data.score : row.score });
}

async function handle(req: Request): Promise<Response> {
  try {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (req.method !== "POST") {
      return json({ error: "method" }, 405);
    }
    const auth = req.headers.get("Authorization") || "";
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } }
    );
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "auth" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: "bad-json" }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "bad-json" }, 400);
    }
    const kind = body.kind === "blitz" ? "blitz" : "daily";
    /* Atomically check and log the submission slot under a per-user advisory lock
       before score writes so bursts and 23505 conflicts cannot bypass the window. */
    const slot = await supabase.rpc("claim_score_submission_slot", {
      p_user_id: user.id,
      p_kind: kind,
      p_limit: MAX_SUBMISSIONS_PER_WINDOW,
      p_window_ms: WINDOW_MS
    });
    if (slot.error) return json({ error: "rate-check-unavailable" }, 503);
    if (slot.data === false) {
      return json({ error: "rate-limited" }, 429);
    }

    if (kind === "daily") return await upsertDailyScore(supabase, user, body);
    return await upsertBlitzScore(supabase, user, body);
  } catch {
    return json({ error: "server-error" }, 500);
  }
}

Deno.serve(async (req) => withCors(req, await handle(req)));
