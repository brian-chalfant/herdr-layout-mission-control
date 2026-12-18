# Mission Control

A Herdr window styled as a black, orange and white mission-control HUD over a starfield.
Spaces run down the left and agents down the right as compact cards with animated LED strips.
A command deck runs across the top: a live star map where each agent is a packet relaying
from star to star, a Claude usage readout, host gauges, and an ACTIVE / HOLD / STANDBY board.
It is a restyle of Dylan0203's EVA HUD layout (github.com/Dylan0203/herdr-layout-eva, v0.12.1).

![Mission Control](preview.png)

## What you see

Left to right. The window background is `starfield.png` (cover); every panel is near-black
glass (`#0d0d0d9e`) so the stars show through. Dividers are 1 px `#ff6b0066`. The UI font is
Nunito throughout: Black for titles, Bold for numbers (its 0.6 em tabular digits keep the HUD
from jittering).

- **Left sidebar** (304 px, not resizable; collapses to a 44 px rail):
  - Brand (46 px, window drag): `HERDR`, then search and sidebar-toggle icons.
  - `SPACES` title with `+`, then the spaces, grouped by machine when there is more than one.
    Machine headers are orange, bold, uppercase, 30 px with an orange bottom rule. Space rows
    are 60 px (worktrees 36 px, nested): the name in white caps, and under it the repo or
    branch, plus ahead/behind only where unusual. The shown space has a graphite (`#2a2a2a`)
    plate with an orange left edge. Its status tag is RUN (light orange `#ff9a3c`) / ALERT
    (orange) / DONE (white) / IDLE (grey `#707070`).
  - Footer (114 px): LOCAL TIME and a 16 px orange clock, then SETTINGS and ADD MACHINE.
- **Command deck** (156 px, full width of the centre):
  - A strip with `HERDR / COMMAND INTERFACE`, `SECTOR <space>`, and on the right
    `AUTONOMOUS OPERATION v1.0.0` (`ACTION REQUIRED` while an agent is blocked).
  - From 1150 px: a title block, `GENERAL SUPPORT SYSTEM / 01` in orange, `Mission` / `Control`
    in 34 px Nunito Black white, and a light-orange `MULTI-AGENT OPERATIONS` rule.
  - From 560 px: the **star map** (`STAR MAP / WIRELESS RELAY`, LIVE or HOLD). Seeded stars
    at least 13 px apart in 3 brightness levels (bright ones with 6 px spikes, 18% warm) and
    faint dust. Constellations are groups of 4-7 stars joined as a minimum spanning tree in
    19% white and labelled with real constellation names. Footer: `STARS n · CONSTELLATIONS n`
    and `PACKETS n IN FLIGHT · 1 PER AGENT`.
  - From 960 px: **CLAUDE USAGE**: WEEK % large, 5 HOUR %, and the weekly RESET time, each with
    a 78×5 px pill gauge.
  - **HOST**: CPU / MEM / NET / THERM / POWER with gauges.
  - **Board**: three 3 px-bordered plates joined by thick orange connectors: `ACTIVE` (working
    count, light orange), `HOLD` (blocked count, white when > 0, else grey) and `STANDBY`
    (`IDLE` when compact; orange). Counts are 24 px (20 px compact).
- **Tabs** (42 px, window drag): a slanted plate per tab, `01 POWERSHELL`, `02 <title>`. The
  focused tab is orange; a spinner shows while its agent works. On Windows, minimize, maximize
  and close icons sit at the right.
- **Panes**: transparent with a 1 px `#ff6b0033` border (accent when focused), 8 px gaps,
  terminal opacity 0.55. Each has a 30 px header: a slanted label slab (orange when focused)
  reading `PANE 01  <program>  <folder>`, and the agent's status tag on the right.
- **Side panel** (368 px, hidden until opened): FILES (a lazy tree with read-only previews) or
  CHANGES (a git diff).
- **Status bar** (28 px): machine and branch chips, `AGENTS nn`, a blinking `NEEDS YOU` when
  blocked, the `MOTION ON/OFF` toggle, and the palette key.
- **Right sidebar** (304 px): `AGENTS` title with a sort control. Sections are WORKING n,
  IDLE n and so on. Each agent is a 74 px card:
  1. A colour dot, the name in white caps, the version (orange) and `T+` elapsed time.
  2. The task (its terminal title, trimmed), `CMP nn` (compactions), `LOG` size, and a status tag.
  3. A 6-lamp LED strip, `SYNC 72.7%` (context-window use) in 11 px bold, and a 4 px pill bar.
  Claude subagents appear as slim plates under their parent. A blocked card gets a hazard
  frame and a blinking `NEEDS YOU` in place of the sync text.

Theme `Mission-Control`: background `#050505`, foreground `#ececec`, accent and cursor
`#ff6b00`, selection `#4a2a10`. Surfaces run `#0d0d0d` → `#101010` → `#1a1a1a` → `#262626`;
border `#3a3a3a`; muted `#b3b3b3`, dim `#707070`. ANSI keeps functional red, green and yellow.

## How it behaves

- **Agent status**:
  - working: light orange tag, green `#39e75f` LED scanner sweep (85 ms).
  - done: white tag, yellow `#ffd23f` fill-up sweep (170 ms).
  - blocked: orange-on-black hazard frame, red `#ff3b30` halves flashing (210 ms),
    `NEEDS YOU`, and the deck strip reads `ACTION REQUIRED`.
  - idle: grey tag and a grey heartbeat (140 ms).
- **Star map**: one packet per agent. Every 450 ms (`HOP`) each packet hops wirelessly to a
  star within range (clamp(width/9, 90, 170) px), routed by BFS toward a destination on the far
  side of the map, then it picks a new one. Mid-hop it draws a dashed beam and a growing
  signal ring.
  - working: orange halo with a white core, every hop.
  - done: white, every hop.
  - idle: grey, every second hop.
  - blocked: holds still, blinking orange (520 ms).

  An agent given its own colour uses that colour instead (dimmer and half speed when idle).
  Click the map to hold or resume it.
- **Agent colours**: click a card's dot (or right-click the card) to pick one of 12 swatches,
  or Auto. The colour fills the dot, puts a 3 px stripe on the card's left edge, and colours
  that agent's packet.
- Click a card: focus that agent's pane. Click a space: switch to it. Right-click a space: its
  menu. Drag a space to reorder it.
- **Twinkle**: panels (spaces 26 stars, agents 26, tabs 10, status 8, deck 16, footer 6,
  brand 4) carry seeded stars that loop opacity on 1.8-5.2 s periods. The terminal area keeps
  the still starfield.
- **Launch card**: a full-window card plays for about 1.8 s when a new agent starts (click to
  dismiss).
- **Switch card**: a hazard-banded strip near the top names the space or agent focus moved to.
- **Toasts**: cut-corner plates reading ALERT / WARN / CLEAR / NOTICE.
- **MOTION** (status bar; shared `eva.motion`) stops every animation: LEDs show a still
  frame, the map holds, and the twinkle, launch and switch cards don't animate.

## Built from

- `layouts/Mission-Control.json`: root row `[sidebar column 304, work column, agents-sidebar
  column 304]`.
  - `sidebar` is `[brand 46 (mission-control-chrome), spaces (mission-control-spaces),
    sidebar-footer 114 (chrome, props.footer)]`.
  - `work` is `[command 156 (chrome, props {command: true, updates: false}), tabs 42
    (mission-control-tabs), work-body row [main (tab: active, pane header
    mission-control-pane), panel column 368 hidden (stack: files | changes)], status 28
    (mission-control-status), switch-watch 0 px (mission-control-switch, props.watch)]`.
  - Root also sets `theme`, `toast: mission-control-toast`, `background.image`,
    `terminal_opacity 0.55`, `ui_font: Nunito` and `titlebar: none`.
- 11 mods, each cloned from a shipped mod or written for EVA. Every mod has the same `eva.js`
  helper with palette `C`, `LABEL`, `TONE`, `AGENT_COLORS`, `bar()` gauges and `twinkle()`.
  The 11 copies are identical: edit one and copy it to the others.
  - `chrome` (`command.js` deck, `network.js` star map, `machine.js` + `host.ps1` host
    readouts, `usage.js`, `update.js`, `version.js`).
  - `agents` (`sync.js` + `win.ps1` SYNC rate, subagents).
  - `spaces`, `tabs`, `pane`, `status`, `files`, `changes`, `launch` (overlay window),
    `switch` (frameless window), `toast`.
- Added in 1.1.0:
  - `agents-sidebar` is `[agents, accounts 98 (mission-control-accounts)]`. The accounts panel
    lists `data/claude-accounts/accounts.json`, starts Claude Code with `tab.new`, opens
    `claude-accounts` with `mod.open`, and sizes its own block with `layout.resize` (44 + 46
    a row, up to 5). It carries copies of `eva.js` and of `claude-accounts/accounts.js`.
  - The `files` block shows `file-explorer`, restyled (square orange-edged frame, no
    background); the `panel` column's background is transparent. `file-editor` opens files in
    a pane; root `link_handlers: ["editor-links"]`.
  - Root `terminal_menu: "mission-control-menu"`: Herdr's `menu` cloned, with Copy and Paste
    first for a terminal. Both run `pane.focus {terminal}` for the clicked terminal, then
    `terminal.copy` / `terminal.paste`, which act on the focused one.
  - `mission-control-toast/phone.js`: each toast's title and body are POSTed as JSON to an
    ntfy server when `data/mission-control-toast/phone.json` holds a topic, shared `mc.phone`
    is not false, and (Windows) `GetLastInputInfo` says a minute has passed. The status bar's
    PHONE toggle sets `mc.phone`.
  - `keys.json`: `ctrl-shift-a` for the accounts dialog, and the explorer's and editor's keys.
- Remote desktop: right-click a machine's header in `spaces` to open `mission-control-remote`
  (Off / RDP / VNC, address, port), kept in shared `mc.remote`. The header then shows a button
  that starts `mstsc` or TightVNC Viewer (Windows only). It also opens a tab,
  `mission-control-session`, whose buttons control that viewer's window through `window.ps1` (UI
  Automation, no compiled code); the viewer's process id and start time are in shared `mc.sessions`.
  `remote.js` is the same in all three mods.
- Shared keys: `mc.phone`, `mc.remote`, `mc.sessions`, `eva.motion`, `eva.signal` (map held), `eva.agentColors`, `agents.sort`,
  `sidebar.width`, `workspace.panels`.
- Runs: `git` (read-only), PowerShell on Windows, and `hc` (spaces). Reads
  `~/.claude/sessions/<pid>.json`, `~/.claude/projects/…`, `~/.claude/settings.json` and
  `~/.claude/herdr/rate-limits.json`, here or on connected machines.
- Art: `starfield.png` 3840×2160 from `make_starfield.py` (numpy + Pillow, seeded: about 9000
  faint stars in a warm diagonal dust band, about 420 medium stars with glow, and 26 bright ones
  with rays). `make_preview.py` draws the preview. Fonts: Nunito static weights subset to
  Latin, and Shippori Mincho. Icons: Lucide SVGs.

## Watch out

- Herdr can't layer anything under terminals or animate the layout background, so the
  twinkle lives in the panels only.
- Nunito has no U+25CF: the lit LED is a U+2022 bullet at 26 px, offset `left(-7)/top(-10)`.
- A new mod folder must arrive whole: build it elsewhere and move it into `mods/` in one
  step. Herdr docks a folder it sees before its `mod.json` into the shown layout.
- Never put an ntfy topic in the mod: it is read from the person's own file.
- Claude Accounts upstream is macOS and Linux only; the copy here adds Windows. Extra accounts
  on a remote Windows machine are refused.
- `mod.json` must stay `"place": "none"`: these mods appear only through the layout.
- The usage panel needs something to write `~/.claude/herdr/rate-limits.json` (a Claude Code
  status line). Without it the panel has nothing to show.
- The SYNC rate on Windows is Claude Code only; Codex and OpenCode agents show no rate.
- Remote Windows machines get `~/.herdr-eva/sync-remote.ps1` copied over, because the script
  is too long for a cmd line.
- git older than 2.31 echoes `--path-format=absolute` back; `oldGit()` in spaces handles it.
- The `eva.*` shared keys and `herdr-eva` folders keep their EVA names so state carries over.
- The update check is off. If you turn it on, bump `version.js` with every release tag.

## Done when

- `herdr-app check` passes for all 13 `mods/mission-control-*` and the four bundled mods.
- `layout.switch {"name":"Mission-Control"}` shows black panels over the starfield, with
  SPACES on the left, AGENTS on the right and the deck across the top.
- Starting an agent plays the launch card, adds a card on the right and a packet on the map,
  and the ACTIVE count rises while it works.
- An agent waiting on input turns its card into a hazard frame with `NEEDS YOU`, its packet
  holds and blinks, and the deck reads `ACTION REQUIRED`.
- Toggling MOTION off freezes the LEDs, the map and the twinkle.
