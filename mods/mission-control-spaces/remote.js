// A machine's remote desktop: which viewer, where it is, and how to open it.
// Kept in shared "mc.remote": { [machine]: { kind: "rdp" | "vnc", host, port } }.
// mission-control-spaces carries a copy of this file: edit one, then copy it.
import { exec, shared, setShared, window } from "herdr";

export const PORTS = { rdp: 3389, vnc: 5900 };
const TIGHTVNC = "C:\\Program Files\\TightVNC\\tvnviewer.exe";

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

// Start-Process lets go of the viewer, so it outlives exec's time limit.
export async function openRemote({ kind, host, port }) {
  if (window()?.platform !== "windows") throw new Error("Remote desktop buttons only work on Windows for now.");
  const p = port || PORTS[kind];
  const [file, arg] = kind === "rdp" ? ["mstsc.exe", `/v:${host}:${p}`] : [TIGHTVNC, `${host}::${p}`];
  const script = `$ErrorActionPreference='Stop'; try { Start-Process -FilePath '${file}' -ArgumentList '${arg}' } catch { [Console]::Error.Write($_.Exception.Message); exit 1 }`;
  const r = await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", script]);
  if (r.code !== 0) throw new Error(r.stderr.trim() || "The viewer didn't start.");
}
