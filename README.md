# Mission Control — a Herdr layout

A black, orange and white command-center HUD for [Herdr](https://herdr.dev). Spaces sit on
the left and agents on the right as compact cards with LED strips. A command deck runs across
the top: a live star map where every agent is a packet hopping between stars, Claude usage,
host readouts and an ACTIVE / HOLD / STANDBY board. All of it sits over a starfield.

![Mission Control](preview.png)

Mission Control is a restyle of Dylan0203's
[EVA HUD layout](https://github.com/Dylan0203/herdr-layout-eva) (v0.12.1). The structure,
mods and most of the behaviour are theirs. This version changes the palette, font, background,
deck and agent cards.

It also bundles three mods by other people, each under its own license in its folder:
[Claude Accounts](https://github.com/djf1982/herdr-claude-accounts) by djf1982, and File
Explorer and File Editor from [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools)
by Stefano Ginella. See [CREDITS.md](CREDITS.md).

## Install

Needs a recent Herdr (the mods were cloned from 0.1.12). Windows and macOS are both supported; the host readouts and
SYNC rate use PowerShell on Windows.

Ask your agent to add it from this repo (Herdr's `AGENTS.md` describes how), or by hand:

1. Copy `layouts/`, `themes/` and `mods/` into `~/.config/herdr-app/`. If you already have
   `claude-accounts`, `file-explorer`, `file-editor` or `editor-links`, keep yours or compare
   first: the copies here are changed (each folder's `CHANGES.md` says how).
2. Merge `keys.json` into yours, keeping any key you already use. Its shortcuts are the
   Windows and Linux spellings; on macOS use the ones in the two upstream repos.
3. `herdr-app do layout.switch '{"name":"Mission-Control"}'`, or pick it in Settings.

File Explorer needs Git for Windows on Windows (it uses Git's `sh.exe`).

To remove it, delete `layouts/Mission-Control.*`, `themes/Mission-Control.json`,
`mods/mission-control-*` and the four bundled mod folders, and take the keys back out.

## Using it

| Where | What |
|---|---|
| Left sidebar | Spaces grouped by machine, with repo, branch and ahead/behind where unusual. Click to switch, right-click for the menu, drag to reorder. Right-click a machine's orange header to give it an RDP or VNC button (Windows only). |
| Command deck | Star map (click to hold or resume it), Claude usage, host CPU/MEM/NET/THERM/POWER, and agent counts. |
| Right sidebar | One card per agent: name, version, elapsed time, task, status tag, LED strip and SYNC (context window) gauge. Click to focus. Click the colour dot to give an agent its own colour. |
| Accounts | Under the agents: one plate per Claude account, with its email and, when usage is on, 5-hour and weekly use. Click a plate to start Claude Code on that account in a new tab. The + (or Ctrl+Shift+A) opens the Claude Accounts dialog to add or remove accounts and switch usage on. |
| Files | The FILES button in the tab bar opens a file tree beside the terminals: file-type icons, Git change marks, drag to move, right-click to rename, duplicate, recycle or open elsewhere. Click a file to open it in the editor pane. The button shows when Files is enabled in Herdr's panel choices. |
| Terminals | Right-click has Copy and Paste on top of Herdr's own menu. Ctrl-click a file path to open it in the editor. |
| Status bar | Machine and branch, agent count, a blinking NEEDS YOU when an agent is blocked, the PHONE toggle and the MOTION toggle (turns every animation off). |
| Pane headers | PANE NN, the program and the folder; hover for split, zoom and close. |

Agent status: working is a green scanner sweep, done is a yellow fill-up, blocked is red
flashing with a hazard frame, idle is a grey heartbeat. On the star map each agent's packet
glides from star to star: fast when working, half speed when idle, held and blinking when
blocked.

## Remote desktop

A connected machine can have an RDP or VNC button on its header in the Spaces list. It is
Windows only, and no button shows until you set one up:

1. Right-click the machine's orange header and choose RDP or VNC.
2. Check the address (it starts from your ssh config) and, if it isn't the usual one, the port.
3. Save, then click the button. The session opens in its own window, with a tab in Herdr to
   control it: Show window, Full screen, Minimize and Disconnect, or Connect once it has closed.

Closing the tab leaves the session running; the machine's button brings both back.

RDP uses Windows' own Remote Desktop. VNC needs [TightVNC](https://www.tightvnc.com) Viewer in
its default folder, `C:\Program Files\TightVNC`. The other machine must already accept RDP or
VNC connections. Passwords are never stored here; the viewer asks for them.

## Phone alerts

Herdr's alerts (an agent needs you, an agent finished) can also go to your phone through
[ntfy](https://ntfy.sh). It is off until you set a topic:

1. Install the ntfy app and subscribe to a topic with a long, private name. Anyone who knows
   the name can read what is sent to it.
2. Write `~/.config/herdr-app/data/mission-control-toast/phone.json`:
   `{ "topic": "<your topic>" }` (add `"server": "https://..."` for your own ntfy server).
3. Click PHONE in the status bar off and on: a test alert arrives.

Only an alert's title and one-line body are sent. On Windows they are sent only after a
minute away from the keyboard and mouse; elsewhere, always.

## What it touches

- Runs `git` in your spaces' folders (read-only) for repo, branch and diff info.
- Runs PowerShell on Windows (`host.ps1`, `win.ps1`) for host readouts and the SYNC rate.
- Reads `~/.claude/sessions/`, `~/.claude/projects/` and `~/.claude/settings.json` for the
  SYNC rate, and `~/.claude/herdr/rate-limits.json` for the usage panel. That last file has
  to be written by your Claude Code status line; without it the usage panel stays empty.
- The remote desktop dialog runs `ssh -G` to look up a machine's address, and keeps your choices
  in Herdr's `shared.json`. Its button starts `mstsc` or TightVNC Viewer through PowerShell, and
  the session tab shows, resizes or ends only the viewer it started.
- The daily update check to GitHub is off (`"updates": false` in the layout).
- Claude Accounts reads `~/.claude.json` and each `~/.claude-*/.claude.json` for the account
  email, makes `~/.claude-<name>` folders and launchers under `data/claude-accounts/`, and
  writes `programs.json`. With usage switched on (it is off at first) it reads each account's
  login token from `.credentials.json` and sends it to `api.anthropic.com` only.
- File Explorer and File Editor browse, open, save, move, rename, copy and recycle files in
  your project folders, and run `git`, PowerShell and Git's `sh.exe` to do it. The Delete
  key in the tree recycles the selection without asking; Alt+Shift+Z undoes it.
- Phone alerts, once a topic is set, send alert titles and bodies to the ntfy server.

## Regenerating art

- `python -I mods/mission-control-chrome/make_starfield.py <out.png>`: the background.
- `python -I mods/mission-control-chrome/make_preview.py <herdr-app home> <out.png>`: the
  settings preview.

Both need Python 3 with Pillow (and numpy for the starfield).
