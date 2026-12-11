# Changes from upstream

This folder is a modified copy of `packages/file-explorer/mods/file-explorer` from
https://github.com/stefanoginella/herdr-powertools (commit f486492, Apache-2.0, see LICENSE
and NOTICE). The icons in `icons/` are Material Icon Theme's (MIT, `icons/LICENSE`).

Changed for the Mission Control layout, 2026-12-10, all in `main.js` (marked "local change"):

- The frame is square with an orange edge and no background, so the starfield shows through.
- The title is "FILES" in Nunito, as the layout's other panels.
- The file shown in the editor is highlighted in orange.
- The search lens shows only when the Search panel (`project-search`) has a key bound.

Left out: the `*.test.mjs` files and `icons/build.py`.
