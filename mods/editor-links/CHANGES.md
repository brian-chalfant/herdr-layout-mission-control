# Changes from upstream

This folder is a modified copy of `packages/file-editor/mods/editor-links` from
https://github.com/stefanoginella/herdr-powertools (commit f486492, Apache-2.0, see LICENSE
and NOTICE).

Changed for the Mission Control layout, 2026-12-10: in `link.js`, on Windows the check that
a clicked path is a regular file uses PowerShell's `Test-Path` (there is no `test` there).
