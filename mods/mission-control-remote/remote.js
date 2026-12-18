// A machine's remote desktop: which viewer, where it is, and how to open it.
// Kept in shared "mc.remote": { [machine]: { kind: "rdp" | "vnc", host, port } }.
// The viewer each machine's button started is in shared "mc.sessions":
// { [machine]: { kind, host, port, id, started } }, so its tab can control it.
// mission-control-remote, -session and -spaces each carry this file: edit one, then copy it.
import { appHome, exec, panes, run, shared, setShared, spaces, window } from "herdr";

export const PORTS = { rdp: 3389, vnc: 5900 };
const FILES = { rdp: "mstsc.exe", vnc: "C:\\Program Files\\TightVNC\\tvnviewer.exe" };

// A name or IPv4 address. Nothing else may reach the viewer's command line.
export const validHost = (host) => /^[a-z0-9_]([a-z0-9._-]*[a-z0-9_])?$/i.test(host);
// Empty means the usual port.
export const validPort = (port) => port === "" || (/^\d{1,5}$/.test(port) && Number(port) >= 1 && Number(port) <= 65535);

export function remoteFor(machine) {
  const all = shared("mc.remote") ?? {};
  const r = machine && Object.hasOwn(all, machine) ? all[machine] : null;
  return r && Object.hasOwn(PORTS, r.kind) && validHost(String(r.host ?? "")) && validPort(String(r.port ?? "")) ? r : null;
}

// Null turns it off.
export function setRemote(machine, remote) {
  const all = { ...(shared("mc.remote") ?? {}) };
  if (remote) all[machine] = remote;
  else delete all[machine];
  setShared("mc.remote", all);
}

async function ps(action, kind, args) {
  const r = await exec("powershell", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
    `${appHome()}/mods/mission-control-session/window.ps1`, "-Action", action, "-File", FILES[kind], ...args]);
  if (r.code !== 0) throw new Error(r.stderr.trim() || "The viewer didn't answer.");
  return r.stdout.trim();
}

export function sessionFor(machine) {
  const all = shared("mc.sessions") ?? {};
  const s = machine && Object.hasOwn(all, machine) ? all[machine] : null;
  return s && Object.hasOwn(FILES, s.kind) ? s : null;
}

// "state", "show", "full", "hide" or "close". Resolves with "open" or "gone".
export async function control(machine, action) {
  const s = sessionFor(machine);
  return s ? ps(action, s.kind, ["-Id", String(s.id), "-Started", String(s.started)]) : "gone";
}

// Cheap enough to ask every few seconds: no PowerShell.
export async function alive(machine) {
  const s = sessionFor(machine);
  if (!s) return false;
  const name = FILES[s.kind].split("\\").pop();
  const r = await exec("tasklist", ["/NH", "/FO", "CSV", "/FI", `PID eq ${s.id}`, "/FI", `IMAGENAME eq ${name}`]);
  return r.stdout.includes(`"${s.id}"`);
}

// Starts the machine's viewer, or brings the one it has to the front.
export async function openSession(machine) {
  if (window()?.platform !== "windows") throw new Error("Remote desktop buttons only work on Windows for now.");
  const r = remoteFor(machine), old = sessionFor(machine);
  if (!r) throw new Error("Right-click the machine's header to set it up first.");
  const same = old && ["kind", "host", "port"].every((k) => String(old[k]) === String(r[k]));
  if (same && (await control(machine, "state")) === "open") return control(machine, "show");
  const port = r.port || PORTS[r.kind];
  const out = await ps("open", r.kind, ["-Argument", r.kind === "rdp" ? `/v:${r.host}:${port}` : `${r.host}::${port} -warnfullscr=no`]);
  const [id, started] = out.split(" ");
  setShared("mc.sessions", { ...(shared("mc.sessions") ?? {}), [machine]: { ...r, id, started } });
  return "open";
}

// The machine's session tab: the one it has, else a new one.
export function showTab(machine, kind) {
  const name = `${machine} ${kind.toUpperCase()}`;
  const mine = new Set(panes().filter((p) => p.mod === "mission-control-session").map((p) => p.tab));
  const tab = spaces().flatMap((s) => s.tabs).find((t) => t.name === name && mine.has(t.id));
  if (tab) run("tab.select", { id: tab.id });
  else run("tab.new", { name, mod: "mission-control-session", props: { machine } });
}
