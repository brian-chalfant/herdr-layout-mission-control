// A machine's RDP or VNC session, as a tab: the session itself is the viewer's own
// window, and these buttons bring it up, fill the screen, put it away or end it.
// Opened by the button on a machine's header (props.machine).

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, window, checking } from "herdr";
import { C, mincho } from "./eva.js";
import { remoteFor, sessionFor, control, alive, openSession } from "./remote.js";

export default class Session extends View {
  init(_props, cx) {
    this.machine = props()?.machine ?? "";
    this.open = null; // null: not looked yet
    this.busy = null;
    this.error = null;
    if (checking()) return;
    this.look(cx);
    cx.timer.every(3000, (cx) => { if (window()?.visible !== false) this.look(cx); });
  }

  look(cx) {
    if (this.looking || this.busy) return;
    this.looking = true;
    cx.spawn(async (cx) => {
      try {
        const open = await alive(this.machine);
        if (!this.busy && open !== this.open) { this.open = open; cx.notify(); }
      } catch { /* asked again in a moment */ } finally { this.looking = false; }
    });
  }

  act(action, cx) {
    if (this.busy) return;
    this.busy = action;
    this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        this.open = (await (action === "open" ? openSession(this.machine) : control(this.machine, action))) === "open";
      } catch (e) { this.error = String(e?.message ?? e); }
      this.busy = null;
      cx.notify();
    });
  }

  button(action, label, primary) {
    return div().id(`session-${action}`).h(40).px(20).flex().items_center().cursor_pointer().text_size(13).font_weight(800)
      .bg(primary ? C.orange : C.purple).text_color(primary ? C.ink : C.text).hover((s) => s.opacity(0.85))
      .when(Boolean(this.busy), (el) => el.opacity(0.5))
      .on_click((_e, cx) => this.act(action, cx)).child(label);
  }

  render() {
    const s = this.open ? sessionFor(this.machine) : remoteFor(this.machine) ?? sessionFor(this.machine);
    const kind = s?.kind;
    const state = this.open === null ? "CHECKING" : this.open ? "WINDOW OPEN" : "CLOSED";
    const hint = !s ? "Right-click this machine's header in Spaces to set up RDP or VNC."
      : !this.open ? ""
      : kind === "rdp" ? "Leave full screen with Ctrl+Alt+Break, or the bar at the top of the screen."
      : "Leave full screen with Ctrl+Alt+Shift+F.";
    return v_flex().id("mission-control-session").size_full().items_center().justify_center().gap(18).p(24)
      .text_color(C.text).font_family(mincho())
      .child(div().text_size(34).font_weight(800).text_color(C.white).child(this.machine.toUpperCase()))
      .child(h_flex().gap(10).items_center().text_size(13)
        .child(div().px(8).py(3).border(1).border_color(this.open ? C.orange : C.dim).text_color(this.open ? C.orange : C.dim).font_weight(800).child(state))
        .child(div().text_color(C.muted).child(s ? `${kind.toUpperCase()} to ${s.host}${s.port ? `, port ${s.port}` : ""}` : "")))
      .child(h_flex().flex_wrap().justify_center().gap(10).children(
        this.open ? [this.button("show", "SHOW WINDOW", true), this.button("full", "FULL SCREEN", false), this.button("hide", "MINIMIZE", false), this.button("close", "DISCONNECT", false)]
          : this.open === false && remoteFor(this.machine) ? [this.button("open", "CONNECT", true)] : []))
      .child(div().text_size(12).text_color(this.error ? C.orange : C.dim).child(this.error ?? hint));
  }
}
