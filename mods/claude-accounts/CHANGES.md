# Changes from upstream

This folder is a modified copy of `mods/claude-accounts` from
https://github.com/djf1982/herdr-claude-accounts (commit 021d949, Apache-2.0, see LICENSE).

Changed for the Mission Control layout, 2026-12-10:

- `accounts.js`: Windows support. Paths are kept with forward slashes; folders are made and
  found with `cmd` where there is no `sh`; an extra account starts through a launcher,
  `data/claude-accounts/claude-<name>.cmd`, which sets `CLAUDE_CONFIG_DIR` and runs `claude`;
  `programs.json` entries run that launcher on Windows. macOS and Linux keep upstream's paths.
- `main.js`: the number shortcut is Ctrl+1-9 off macOS, and the labels say so.
