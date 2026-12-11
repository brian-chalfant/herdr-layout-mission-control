// Phone alerts: every notification this toast shows is also pushed to the person's phone
// through ntfy (https://ntfy.sh; the ntfy app subscribes to a topic), but only when they have
// been away from this computer's keyboard and mouse for AWAY ms (Windows; elsewhere always).
// Off until a topic is set: <herdr-app home>/data/mission-control-toast/phone.json holds
// { "topic": "<a long private name>", "server": "https://ntfy.sh" } (server optional). The
// file is the person's own and is never part of the layout's repo: anyone who knows a topic
// can read what is sent to it.
// Only the notification's title and body leave the machine. Switched with the status bar's
// PHONE ON/OFF (shared "mc.phone", on unless false); turning it on sends TEST, which skips the
// away check so the phone confirms it.
import { exec, shared, window, checking, appHome, readTextFile } from "herdr";

const SERVER = "https://ntfy.sh";
const CONFIG = () => `${appHome()}/data/mission-control-toast/phone.json`;
const AWAY = 60000;
export const TEST = "Phone alerts on";
export const phoneOn = () => shared("mc.phone") !== false;

const IDLE = `Add-Type @'
using System; using System.Runtime.InteropServices;
public static class HerdrIdle {
  [StructLayout(LayoutKind.Sequential)] struct LII { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII p);
  public static uint Ms() { LII l = new LII(); l.cbSize = 8; GetLastInputInfo(ref l); return (uint)Environment.TickCount - l.dwTime; }
}
'@
[Console]::Out.Write([HerdrIdle]::Ms())`;

// { server, topic } from the person's file, or null when no topic is set.
async function config() {
  try {
    const c = JSON.parse((await readTextFile(CONFIG())) ?? "null");
    const topic = typeof c?.topic === "string" ? c.topic.trim() : "";
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(topic)) return null;
    const server = typeof c.server === "string" && /^https:\/\//.test(c.server) ? c.server.replace(/\/+$/, "") : SERVER;
    return { server, topic };
  } catch {
    return null;
  }
}

// How long since the last key or mouse move, in ms; null when it can't be told.
async function idleMs() {
  if (window()?.platform !== "windows") return null;
  try {
    const r = await exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", IDLE], { timeout: 8000 });
    const n = Number((r.stdout ?? "").trim());
    return r.code === 0 && Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

// Called once per toast, from its init. Never throws.
export async function push(p) {
  try {
    if (checking() || !p || !phoneOn()) return;
    const title = String(p.title ?? "").trim(), body = String(p.body ?? "").trim();
    if (!title && !body) return;
    const to = await config();
    if (!to) return;
    if (title !== TEST) {
      const idle = await idleMs();
      if (idle !== null && idle < AWAY) return;
    }
    const urgent = p.level === "error" || p.level === "warning" || /need|block|wait/i.test(`${title} ${body}`);
    await fetch(to.server, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: to.topic, title: title || "Herdr", message: body || title, priority: urgent ? 4 : 3, tags: [urgent ? "warning" : "white_check_mark"] }),
    });
  } catch {
    /* the toast still shows */
  }
}
