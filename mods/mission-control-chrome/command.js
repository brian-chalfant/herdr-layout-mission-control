import { div, Background } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, spaces, shared, setShared, run } from "herdr";
import { C, mincho, MONO, line, motion, fill, cut, unzoom, bar } from "./eva.js";
import { machine, formatBytes, countdown } from "./machine.js";
import { updateLabel } from "./update.js";
import { usage } from "./usage.js";
import { buildNet, networkMap, syncPackets } from "./network.js";

// Hundredths for the battery clock: one lap a second, run natively by frames().
const CENTI = Array.from({ length: 50 }, (_, i) => `:${String(98 - i * 2).padStart(2, "0")}`);

// Click the map to hold its packets still; MOTION off stills it too. Kept across restarts.
const flowing = () => shared("eva.signal") !== false;
const toggleSignal = () => setShared("eva.signal", !flowing());

// Host readouts. Green while healthy, red past a threshold; "--" until the first poll lands.
function gauge(percent, tone) {
  return bar(percent, tone, { w: 78, h: 5 });
}

const digits = (text, tone) => div().font_family("Nunito").font_weight(700).text_size(11.5).line_height(1).text_color(tone).child(text);
const unit = (text, tone = C.muted) => div().font_family(MONO).text_size(9).text_color(tone).child(text);
const pct = (value) => (value == null ? "--" : String(Math.round(value)).padStart(2, "0"));

function host(m) {
  const row = (code, ...body) => h_flex().h(18).gap(8).items_center()
    .child(div().w(40).flex_none().font_family(MONO).font_weight(700).text_size(9).text_color(C.white).child(code))
    .child(h_flex().flex_1().gap(6).items_center().children(body));
  const meter = (code, value, alarm) => {
    const tone = value == null ? C.dim : alarm ? C.red : C.green;
    return row(code, gauge(value, tone), digits(pct(value), tone), unit("%"));
  };
  const rate = (value) => {
    const text = value == null ? "--K" : formatBytes(value);
    return [digits(text.slice(0, -1), value == null ? C.dim : C.green), unit(text.slice(-1))];
  };
  const battery = m?.battery;
  const power = !battery || battery.external
    ? battery?.percent == null
      ? row("POWER", unit("EXTERNAL", C.green))
      : m.charge == null
        ? meter("POWER", battery.percent, false)
        : row("POWER", gauge(battery.percent, C.green), digits(pct(battery.percent), C.green), unit("%"),
          digits(String(Math.round(m.charge)), C.green), unit("W"))
    : (() => {
      // On internal power the row grows into the battery clock: seconds from render, hundredths native.
      const tone = battery.percent < 20 ? C.red : C.green;
      const clock = m.deadline == null
        ? div().font_family(MONO).text_size(9).text_color(C.muted).child("MEASURING")
        : h_flex().items_end().gap(1)
          .child(div().font_family("Nunito").font_weight(700).text_size(13).line_height(1).text_color(tone).child(countdown(m.deadline, Date.now())))
          .child(div().id("countdown-centi").font_family("Nunito").font_weight(700).text_size(10).line_height(1).text_color(tone).frames(CENTI, 20));
      return h_flex().h(33).gap(8).items_center()
        .child(div().w(40).flex_none().font_family(MONO).font_weight(700).text_size(9).text_color(C.white).child("POWER"))
        .child(v_flex().flex_1().gap(0)
          .child(unit(`ACTIVE LIMIT / BATT ${battery.percent}%`, tone))
          .child(clock));
    })();
  const thermal = m?.thermal;
  return v_flex().w(244).h_full().flex_none().justify_center().gap(2).px(14).bg("#0d0d0d").border_l(1).border_color(C.dim)
    .child(div().font_family(MONO).text_size(9).text_color(C.orange).child("HOST"))
    .child(meter("CPU", m?.cpu, m?.cpu >= 90))
    .child(meter("MEM", m?.memory?.used, m?.memory && m.memory.pressure !== "normal"))
    .child(row("NET", unit("↓"), ...rate(m?.rate?.rx), unit("↑"), ...rate(m?.rate?.tx)))
    .child(row("THERM", unit(!thermal ? "--" : thermal.throttled ? `THROTTLED ${thermal.limit}%` : "NOMINAL", !thermal ? C.dim : thermal.throttled ? C.red : C.green)))
    .child(power);
}

// USAGE: the Claude account's weekly limit large, the 5-hour limit under it, and when
// the week resets. Light orange under 70%, orange under 90%, white past it.
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
function left(ms) {
  const h = Math.max(0, Math.floor(ms / 3600000));
  return h >= 24 ? `${Math.floor(h / 24)}D ${h % 24}H` : `${h}H ${Math.floor((ms % 3600000) / 60000)}M`;
}
function consumption(u) {
  const now = Date.now();
  const tone = (v) => (v == null ? C.dim : v >= 90 ? C.red : v >= 70 ? C.orange : C.green);
  const week = u?.week?.used ?? null;
  const five = u?.five?.used ?? null;
  const at = u?.week?.at ? new Date(u.week.at) : null;
  const when = at ? `${DAYS[at.getDay()]} ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}` : "--";
  // Readings older than a day are dimmed: no Claude session has updated them since.
  const stale = u && now - u.saved > 86400000;
  const label = (code) => div().w(40).flex_none().font_family(MONO).font_weight(700).text_size(9).text_color(C.white).child(code);
  return v_flex().w(236).h_full().flex_none().justify_center().gap(3).px(14).bg("#0d0d0d").border_l(1).border_color(C.dim)
    .child(h_flex().justify_between()
      .child(div().font_family(MONO).text_size(9).text_color(C.orange).child("CLAUDE USAGE"))
      .when(Boolean(stale), el => el.child(div().font_family(MONO).text_size(8).text_color(C.dim).child("STALE"))))
    .child(h_flex().h(30).gap(8).items_center()
      .child(label("WEEK"))
      .child(h_flex().gap(2).items_end()
        .child(div().font_family("Nunito").font_weight(700).text_size(14).line_height(1).text_color(tone(week)).child(pct(week)))
        .child(unit("%", tone(week))))
      .child(div().flex_1())
      .child(gauge(week, tone(week))))
    .child(h_flex().h(18).gap(8).items_center()
      .child(label("5 HOUR"))
      .child(gauge(five, tone(five)))
      .child(digits(pct(five), tone(five)))
      .child(unit("%")))
    .child(h_flex().h(16).gap(8).items_center()
      .child(label("RESET"))
      .child(unit(when, C.text))
      .when(Boolean(at), el => el.child(unit(`T-${left(at - now)}`, C.dim))));
}

function triad(working, blocked, standby, compact) {
  const width = compact ? 248 : 316;
  const cellWidth = compact ? 110 : 132;
  const cellHeight = compact ? 46 : 52;
  const bottom = cellHeight + 8;
  const right = width - cellWidth;
  const center = (width - cellWidth) / 2;
  const cell = (name, count, x, y, tone) => div().absolute().left(x).top(y).w(cellWidth).h(cellHeight)
    .border(1.5).border_color(tone).bg("#0d0d0d").px(9)
    .child(h_flex().h_full().gap(9).items_center()
      .child(div().font_family("Nunito").font_weight(700).text_size(compact ? 20 : 24).line_height(1).text_color(tone).child(String(count).padStart(2, "0")))
      .child(div().text_size(compact ? 9 : 11).font_weight(700).text_color(tone).child(name)));
  return div().relative().w(width).h(bottom + cellHeight).flex_none()
    .child(line([[cellWidth / 2, cellHeight / 2], [right + cellWidth / 2, cellHeight / 2], [width / 2, bottom + cellHeight / 2], [cellWidth / 2, cellHeight / 2]], C.green, 5))
    .child(cell("ACTIVE", working, 0, 0, C.green))
    .child(cell("HOLD", blocked, right, 0, blocked ? C.red : C.dim))
    .child(cell(compact ? "IDLE" : "STANDBY", standby, center, bottom, C.orange));
}

// The map is rebuilt only when the field changes size; main.js steps its packets.
function netFor(view) {
  const w = Math.round(view.signalWidth), h = Math.round(view.signalHeight);
  if (!view.net || view.net.w !== w || view.net.h !== h) view.net = buildNet(w, h);
  // One packet per agent.
  syncPackets(view.net, agents());
  return view.net;
}

export function commandDeck(view) {
  const list = agents();
  const working = list.filter(a => a.status === "working").length;
  const blocked = list.filter(a => a.status === "blocked").length;
  const standby = list.filter(a => a.status !== "working" && a.status !== "blocked").length;
  const current = spaces().find(s => s.active);
  const version = updateLabel();
  return v_flex().id("command-deck").size_full().bg("#0d0d0d9e").overflow_hidden().border_b(2).border_color(C.purple)
    .on_size_change((size, cx) => {
      const width = unzoom(size.width);
      if (Math.abs(width - view.deckWidth) < 1) return;
      view.deckWidth = width;
      cx.notify();
    })
    // The strip is a warning light: a red rule while agents run on their own, solid red when one needs you.
    .child(h_flex().h(18).flex_none().bg(blocked ? C.red : C.deep).border_b(1).border_color(C.red).px(12).items_center().gap(12).text_size(10).font_weight(700).text_color(blocked ? C.ink : C.red)
      .child(div().child("HERDR / COMMAND INTERFACE"))
      .child(div().flex_1().truncate().child(`SECTOR  ${current?.name?.toUpperCase() ?? "NO ACTIVE SPACE"}`))
      // Then the layout version, one space after, in the strip's color; orange and a link to the releases once a newer one is out.
      .child(h_flex().flex_none().gap(3)
        .child(div().child(blocked ? "ACTION REQUIRED" : "AUTONOMOUS OPERATION"))
        .child(div().id("deck-version").flex_none().when(version.newer && !blocked, el => el.text_color(C.orange).cursor_pointer().on_click(() => run("mission-control-chrome.releases", {})))
          .child(version.text))))
    .child(h_flex().flex_1().min_h(0).px(16).gap(24).items_center()
      .when(view.deckWidth >= 1150, el => el.child(v_flex().w(255).h_full().flex_none().items_center().justify_center().gap(0)
        .child(div().font_family(MONO).text_size(9).text_color(C.orange).child("GENERAL SUPPORT SYSTEM / 01"))
        .child(v_flex().items_center().py(2)
          .child(div().font_family(mincho()).font_weight(900).text_size(34).line_height(1.05).text_color(C.white).child("Mission"))
          .child(div().font_family(mincho()).font_weight(900).text_size(34).line_height(1.05).text_color(C.white).child("Control")))
        .child(h_flex().gap(8).items_center()
          .child(div().h(5).w(33).bg(C.green))
          .child(div().text_size(11).font_weight(700).text_color(C.green).child("MULTI-AGENT OPERATIONS")))))
      .when(view.deckWidth >= 560, el => el.child(v_flex().flex_1().min_w(0).h_full().min_h(0).py(4).gap(3)
        .child(h_flex().h(10).flex_none().justify_between().text_size(8).font_family(MONO).text_color(C.muted)
          .child(div().child("STAR MAP / WIRELESS RELAY"))
          .child(div().child(flowing() && motion() ? "LIVE" : "HOLD")))
        .child(div().id("signal-size").w_full().flex_1().min_h(0).border_y(1).border_color(C.dim)
          .cursor_pointer().on_click(toggleSignal)
          .on_size_change((size, cx) => {
            const width = unzoom(size.width);
            const height = Math.max(16, unzoom(size.height) - 2);
            if (Math.abs(width - view.signalWidth) < 1 && Math.abs(height - view.signalHeight) < 1) return;
            view.signalWidth = width;
            view.signalHeight = height;
            cx.notify();
          }).child(networkMap(netFor(view), flowing() && motion())))
        .child(h_flex().h(10).flex_none().justify_between().text_size(8).font_family(MONO).text_color(C.dim)
          .child(div().child(`STARS ${netFor(view).nodes.length}  ·  CONSTELLATIONS ${netFor(view).constellations.length}`))
          .child(div().child(`PACKETS ${netFor(view).packets.size} IN FLIGHT · 1 PER AGENT`)))))
      .when(view.deckWidth < 560, el => el.child(div().flex_1()))
      .when(view.deckWidth >= 1400, el => el.child(host(machine())))
      .when(view.deckWidth >= 960, el => el.child(consumption(usage())))
      .child(v_flex().flex_none().px(24).gap(4)
        .child(div().font_family(MONO).text_size(9).text_color(C.orange).child(`DISTRIBUTED CONTROL · ${String(list.length).padStart(2, "0")} AGENTS`))
        .child(triad(working, blocked, standby, view.deckWidth < 800))))
    .child(div().relative().h(5).flex_none().child(fill(cut(view.deckWidth, 5), Background.pattern_slash(C.purple + "88", 6, 14))));
}
