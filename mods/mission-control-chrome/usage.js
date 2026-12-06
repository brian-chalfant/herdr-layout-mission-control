// USAGE: the Claude account's weekly and 5-hour limits for the command deck.
// The numbers come from ~/.claude/herdr/rate-limits.json, which the Claude Code
// status line (quest-bar/statusline-herdr.py) writes on every update. The limits are
// the account's, so the newest file from this machine or any connected one wins.

import { home, readTextFile, exec, machines } from "herdr";

const POLL = 30000;
let state = null;
const homes = new Map();

async function homeOf(m) {
  if (!m) return home();
  if (!homes.has(m)) {
    let h = "";
    try { h = (await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", "$env:USERPROFILE"], { on: m, timeout: 15000 })).stdout.trim(); } catch {}
    if (!h) try { h = (await exec("sh", ["-c", 'printf %s "$HOME"'], { on: m, timeout: 15000 })).stdout.trim(); } catch {}
    if (!h) return null;
    homes.set(m, h.replace(/\\/g, "/"));
  }
  return homes.get(m);
}

async function read(m) {
  try {
    const h = await homeOf(m);
    if (!h) return null;
    return JSON.parse(await readTextFile(`${h}/.claude/herdr/rate-limits.json`, m ? { on: m } : undefined));
  } catch { return null; }
}

async function poll() {
  const names = [null, ...machines().map((m) => m.name).filter(Boolean)];
  const found = (await Promise.all(names.map(read))).filter(Boolean);
  const newest = found.sort((a, b) => (b.saved_at ?? 0) - (a.saved_at ?? 0))[0];
  if (newest) state = newest;
}

export const resetAt = (v) => (typeof v === "number" ? v * 1000 : Date.parse(v));

/** One limit's used percent (0 once its reset has passed) and reset time in ms, or null. */
export function limit(entry, now = Date.now()) {
  const pct = entry?.used_percentage ?? entry?.utilization;
  if (pct == null) return null;
  const at = resetAt(entry.resets_at);
  const past = Number.isFinite(at) && at < now;
  return { used: past ? 0 : Number(pct), at: Number.isFinite(at) && !past ? at : null };
}

/** The newest limits seen: { week, five, saved } or null before the first read. */
export function usage() {
  if (!state) return null;
  return { week: limit(state.seven_day), five: limit(state.five_hour), saved: (state.saved_at ?? 0) * 1000 };
}

export function startUsage(cx) {
  cx.spawn(async (cx) => {
    for (;;) {
      await poll().catch(() => {});
      cx.notify();
      await cx.sleep(POLL);
    }
  });
}
