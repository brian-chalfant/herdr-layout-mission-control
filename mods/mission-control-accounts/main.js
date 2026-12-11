// Mission Control: Claude accounts, pinned under the Agents list. One plate per account
// from the Claude Accounts mod's list (data/claude-accounts/accounts.json): click one to
// start Claude Code on it in a new tab. The + opens the Claude Accounts dialog (add,
// remove, usage on/off, worktree start). With usage on there, each plate shows its
// 5-hour and weekly use.
//
// accounts.js is a copy of mods/claude-accounts/accounts.js (mods load modules only from
// their own folder): edit that one, then copy it here. eva.js is the shared look.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, focused, spaces, notify, window, checking } from "herdr";
import { C, mincho, line, unzoom, bar, twinkle } from "./eva.js";
import * as A from "./accounts.js";

const HEAD = 44, ROW = 46, GAP = 10, PAD = 20, MAX_ROWS = 5;
const tone = (p) => (p >= 90 ? C.white : p >= 70 ? C.orange : C.green);

export default class Accounts extends View {
  init(_props, cx) {
    this.state = null;
    this.mail = {};
    this.use = {};
    this.width = 304;
    this.busy = null;
    this.sized = 0;
    this.usedAt = 0;
    if (checking()) return;
    this.reload(cx);
    // The dialog edits the list; pick its changes up. Usage at most every 5 minutes.
    cx.timer.every(15000, (cx) => {
      if (window()?.visible !== false) this.reload(cx);
    });
  }

  machine() {
    const f = focused();
    return spaces().find((s) => s.id === f?.space)?.machine ?? null;
  }

  reload(cx) {
    cx.spawn(async (cx) => {
      try {
        const next = await A.load();
        const changed = next.text !== this.state?.text;
        this.state = next;
        const list = next.accounts;
        if (changed) {
          await Promise.all(list.map(async (a) => { this.mail[a.name] = await A.email(a).catch(() => null); }));
          this.resize(list.length);
        }
        if (next.usage && (changed || Date.now() - this.usedAt > 300000)) {
          this.usedAt = Date.now();
          await Promise.all(list.map(async (a) => { this.use[a.name] = await A.usage(a); }));
        }
        cx.notify();
      } catch (e) {
        this.error = String(e);
        cx.notify();
      }
    });
  }

  // The block is as tall as its accounts (up to MAX_ROWS, then it scrolls).
  resize(n) {
    const rows = Math.max(1, Math.min(n, MAX_ROWS));
    const px = HEAD + rows * ROW + (rows - 1) * GAP + PAD;
    if (px === this.sized) return;
    this.sized = px;
    run("layout.resize", { id: "accounts", px });
  }

  start(a, cx) {
    if (this.busy) return;
    this.busy = a.name;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const argv = await A.argv(a, "", this.machine());
        this.state.last = a.name;
        await A.save(this.state);
        run("tab.new", { name: `claude (${a.name})`, argv });
      } catch (e) {
        notify({ title: "Claude Accounts", body: String(e?.message ?? e), level: "warning" });
      }
      this.busy = null;
      cx.notify();
    });
  }

  meter(label, pct) {
    return h_flex().flex_none().gap(5).items_center().text_size(10)
      .child(div().w(18).flex_none().whitespace_nowrap().text_color(C.dim).child(label))
      .child(bar(pct, tone(pct), { w: 44, h: 4 }))
      .child(div().w(28).font_weight(700).text_color(C.text).child(`${pct}%`));
  }

  row(a, i) {
    const u = this.use[a.name];
    const last = this.state.last === a.name;
    const sub = this.busy === a.name ? "starting…" : this.mail[a.name] ?? "not logged in yet";
    return h_flex().id(`acct-${i}`).flex_none().h(ROW).pl(10).pr(8).gap(8).items_center().cursor_pointer()
      .bg(C.slab + "cc").border(1).border_color(C.orange + "33").border_l(3)
      .when(last, (el) => el.border_color(C.orange))
      .hover((s) => s.bg(C.purple))
      .on_click((_e, cx) => this.start(a, cx))
      .tooltip(`Start Claude Code as ${a.name} in a new tab`)
      .child(v_flex().flex_1().min_w(0)
        .child(div().truncate().font_weight(800).text_size(13).text_color(C.white).child(a.name.toUpperCase()))
        .child(div().truncate().text_size(10.5).text_color(C.dim).child(sub)))
      .when(Boolean(this.state.usage), (el) => el.child(
        !u ? div().text_size(10).text_color(C.dim).child("…")
          : u.error ? div().text_size(10).text_color(C.dim).child(u.error)
          : v_flex().flex_none().gap(4).child(this.meter("5H", u.five)).child(this.meter("WK", u.week))));
  }

  render(cx) {
    return twinkle(this.panel(cx), { count: 6, seed: 41 });
  }

  panel(_cx) {
    const list = this.state?.accounts ?? [];
    return v_flex().id("mission-control-accounts").size_full().min_h(0)
      .border_t(1).border_color("#ff6b0059").text_size(13)
      .on_size_change((size, cx) => {
        const width = unzoom(size.width);
        if (Math.abs(width - this.width) < 1) return;
        this.width = width;
        cx.notify();
      })
      .child(h_flex().relative().px(14).h(HEAD).pt(8).pb(10).flex_none().items_end().gap(8)
        .child(div().font_family(mincho()).font_weight(700).text_size(20).line_height(1).text_color(C.white).child("ACCOUNTS"))
        .child(div().flex_1())
        .child(div().absolute().left(14).right(14).bottom(4).h(10).child(line([[0, 9], [this.width - 46, 9], [this.width - 30, 0]], C.orange)))
        .child(div().id("acct-manage").px(4).text_size(16).line_height(1).font_weight(700).text_color(C.dim).cursor_pointer()
          .hover((s) => s.text_color(C.orange))
          .on_click(() => run("mod.open", { name: "claude-accounts" }))
          .tooltip("Add or manage accounts (Ctrl+Shift+A)")
          .child("+")))
      .child(v_flex().id("acct-rows").flex_1().min_h(0).px(14).pt(6).gap(GAP).overflow_y_scroll()
        .when(Boolean(this.error), (el) => el.child(div().px(4).text_size(11).text_color(C.muted).child(this.error ?? "")))
        .when(Boolean(this.state && list.length === 0), (el) => el.child(div().px(4).text_size(11).text_color(C.dim).child("No accounts yet. Press + to add one.")))
        .children(list.map((a, i) => this.row(a, i))));
  }
}
