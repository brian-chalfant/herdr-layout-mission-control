# Mission Control — a Herdr layout

A black, orange and white command-center HUD for [Herdr](https://herdr.dev). Spaces sit on
the left and agents on the right as compact cards with LED strips. A command deck runs across
the top: a live star map where every agent is a packet hopping between stars, Claude usage,
host readouts and an ACTIVE / HOLD / STANDBY board. All of it sits over a starfield.

![Mission Control](preview.png)

Mission Control is a restyle of Dylan0203's
[EVA HUD layout](https://github.com/Dylan0203/herdr-layout-eva) (v0.12.1). The structure,
mods and most of the behaviour are theirs. This version changes the palette, font, background,
deck and agent cards. See [CREDITS.md](CREDITS.md).

## Install

Needs a recent Herdr (the mods were cloned from 0.1.12). Windows and macOS are both supported; the host readouts and
SYNC rate use PowerShell on Windows.

Ask your agent to add it from this repo (Herdr's `AGENTS.md` describes how), or by hand:

1. Copy `layouts/`, `themes/` and `mods/` into `~/.config/herdr-app/`.
2. `herdr-app do layout.switch '{"name":"Mission-Control"}'`, or pick it in Settings.

To remove it, delete `layouts/Mission-Control.*`, `themes/Mission-Control.json` and
`mods/mission-control-*`.

## Using it

| Where | What |
|---|---|
| Left sidebar | Spaces grouped by machine, with repo, branch and ahead/behind where unusual. Click to switch, right-click for the menu, drag to reorder. |
| Command deck | Star map (click to hold or resume it), Claude usage, host CPU/MEM/NET/THERM/POWER, and agent counts. |
| Right sidebar | One card per agent: name, version, elapsed time, task, status tag, LED strip and SYNC (context window) gauge. Click to focus. Click the colour dot to give an agent its own colour. |
| Status bar | Machine and branch, agent count, a blinking NEEDS YOU when an agent is blocked, and the MOTION toggle (turns every animation off). |
| Pane headers | PANE NN, the program and the folder; hover for split, zoom and close. |

Agent status: working is a green scanner sweep, done is a yellow fill-up, blocked is red
flashing with a hazard frame, idle is a grey heartbeat. On the star map each agent's packet
glides from star to star: fast when working, half speed when idle, held and blinking when
blocked.

## What it touches

- Runs `git` in your spaces' folders (read-only) for repo, branch and diff info.
- Runs PowerShell on Windows (`host.ps1`, `win.ps1`) for host readouts and the SYNC rate.
- Reads `~/.claude/sessions/`, `~/.claude/projects/` and `~/.claude/settings.json` for the
  SYNC rate, and `~/.claude/herdr/rate-limits.json` for the usage panel. That last file has
  to be written by your Claude Code status line; without it the usage panel stays empty.
- The daily update check to GitHub is off (`"updates": false` in the layout).

## Regenerating art

- `python -I mods/mission-control-chrome/make_starfield.py <out.png>`: the background.
- `python -I mods/mission-control-chrome/make_preview.py <herdr-app home> <out.png>`: the
  settings preview.

Both need Python 3 with Pillow (and numpy for the starfield).
