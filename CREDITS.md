# Credits

- **EVA HUD layout** by [Dylan0203](https://github.com/Dylan0203/herdr-layout-eva), v0.12.1.
  Mission Control is a restyle of it: the layout tree, every `mission-control-*` mod it shipped (agents, changes, chrome,
  files, launch, pane, spaces, status, switch, tabs, toast), the SYNC rate, host readouts and
  the Windows support are their work. The upstream repo carries no license; all credit for
  the original design and code goes to its author.
- **Claude Accounts** by [djf1982](https://github.com/djf1982/herdr-claude-accounts)
  (Apache-2.0). `mods/claude-accounts` is their dialog for starting Claude Code on a chosen
  account, with a Windows port added here (`mods/claude-accounts/CHANGES.md`). The Accounts
  panel under Agents (`mods/mission-control-accounts`) is built on its `accounts.js`.
- **File Explorer** and **File Editor** by Stefano Ginella, from
  [Herdr Power Tools](https://github.com/stefanoginella/herdr-powertools) (Apache-2.0).
  `mods/file-explorer`, `mods/file-editor` and `mods/editor-links` are their work: the file
  tree in the side panel, the editor pane it opens files in, and Ctrl-click on a path in a
  terminal. The explorer is restyled here and the link handler has a Windows fix; each folder
  has its `LICENSE`, `NOTICE` and a `CHANGES.md`.
- **Material Icon Theme** by [Material Extensions](https://github.com/material-extensions/vscode-material-icon-theme)
  (MIT): the file-type icons in `mods/file-explorer/icons/`, with their license beside them.
- **Herdr** (Apache-2.0) shipped mods (`agents`, `changes`, `files`, `pane`, `spaces`, `tabs`,
  `workspace-chrome`, `workspace-status`) that the EVA mods were cloned from, and `menu`,
  which `mods/mission-control-menu` is a clone of with Copy and Paste added.
- **Nunito**, The Nunito Project Authors, SIL Open Font License 1.1
  (`mods/mission-control-chrome/fonts/LICENSE-Nunito.txt`).
- **Shippori Mincho**, The Shippori Mincho Project Authors, SIL Open Font License 1.1
  (`mods/mission-control-agents/fonts/OFL.txt`).
- Icons in the mod folders are [Lucide](https://lucide.dev) icons (ISC), as shipped with EVA.
- The starfield and the settings preview card are drawn by the scripts in
  `mods/mission-control-chrome/`.
- Phone alerts go through [ntfy](https://ntfy.sh) (the service and its apps are theirs).
