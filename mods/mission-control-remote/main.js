// Remote desktop for one machine: off, RDP or VNC, and its address. Opened by
// right-clicking a machine's header in mission-control-spaces (props.machine).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, props, closeOverlay, checking } from "herdr";
import { C, mincho } from "./eva.js";
import { PORTS, remoteFor, setRemote, validHost, validPort } from "./remote.js";

const KINDS = [["off", "OFF"], ["rdp", "RDP"], ["vnc", "VNC"]];

export default class Remote extends View {
  init(_props, cx) {
    this.machine = props()?.machine ?? "";
    const saved = remoteFor(this.machine);
    this.kind = saved?.kind ?? "off";
    this.error = null;
    this.handle = cx.focus_handle();
    this.host = this.field("name or IP address", saved?.host ?? this.machine);
    this.port = this.field("usual port", String(saved?.port ?? ""));
    this.handle.focus();
    if (saved || !this.machine || checking()) return;
    // Start from the address ssh uses for this machine's name.
    cx.spawn(async (cx) => {
      const r = await exec("ssh", ["-G", "--", this.machine]).catch(() => null);
      const found = r?.stdout.match(/^hostname (\S+)/m)?.[1];
      if (found && this.host.value() === this.machine) this.host.set_value(found);
      cx.notify();
    });
  }

  field(placeholder, value) {
    const input = InputState.new({ placeholder });
    input.set_value(value);
    input.on("change", (_e, cx) => { this.error = null; cx.notify(); });
    input.on("submit", (_e, cx) => this.save(cx));
    return input;
  }

  close() {
    closeOverlay(props().overlay);
  }

  save(cx) {
    const host = this.host.value().trim(), port = this.port.value().trim();
    if (this.kind !== "off") {
      this.error = !validHost(host) ? "Enter a machine name or an IPv4 address."
        : !validPort(port) ? "The port is a number from 1 to 65535." : null;
      if (this.error) return cx.notify();
    }
    setRemote(this.machine, this.kind === "off" ? null : { kind: this.kind, host, port });
    this.close();
  }

  input(label, state) {
    return v_flex().gap(5)
      .child(div().text_size(11).font_weight(700).text_color(C.muted).child(label))
      .child(Input.new(state).h(34).w_full().px(10).items_center().border(1).border_color(C.orange + "66").bg(C.ink).text_size(13).text_color(C.white));
  }

  button(id, label, primary, action) {
    return div().id(id).h(32).px(16).flex().items_center().cursor_pointer().text_size(12).font_weight(800)
      .bg(primary ? C.orange : C.purple).text_color(primary ? C.ink : C.text).hover((s) => s.opacity(0.85))
      .on_click(action).child(label);
  }

  render() {
    const on = this.kind !== "off";
    return v_flex().id("mission-control-remote").track_focus(this.handle).w_full().p(18).gap(14)
      .bg(C.deep).border(1).border_color(C.orange).text_color(C.text).font_family(mincho())
      .on_key_down((e, cx) => { if (e.key === "escape") { this.close(); cx.stop_propagation(); } })
      .child(v_flex().gap(3)
        .child(div().text_size(18).font_weight(800).text_color(C.white).child("REMOTE DESKTOP"))
        .child(div().text_size(12).text_color(C.muted).child(this.machine)))
      .child(h_flex().gap(6).children(KINDS.map(([kind, label]) =>
        this.button(`remote-${kind}`, label, this.kind === kind, (_e, cx) => { this.kind = kind; this.error = null; cx.notify(); }))))
      .when(on, (el) => el.child(h_flex().gap(10)
        .child(div().flex_1().min_w(0).child(this.input("ADDRESS", this.host)))
        .child(div().w(120).flex_none().child(this.input(`PORT (${PORTS[this.kind]})`, this.port)))))
      .when(Boolean(this.error), (el) => el.child(div().text_size(12).text_color(C.orange).child(this.error ?? "")))
      .child(h_flex().gap(8).justify_end()
        .child(this.button("remote-cancel", "Cancel", false, () => this.close()))
        .child(this.button("remote-save", "Save", true, (_e, cx) => this.save(cx))));
  }
}
