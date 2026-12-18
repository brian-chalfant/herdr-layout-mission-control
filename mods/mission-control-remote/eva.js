// Shared EVA look. Each eva-* mod carries its own copy: mods load modules
// only from their own folder. Edit one, then copy it to the others.
import { div, PathBuilder, Background } from "gpui-kit";
import { shared, setShared, settings, window } from "herdr";

// Palette: black, orange #ff6b00, white. The names are EVA's originals:
// orange = accent, green = ok/working (light orange), red = alarm (white),
// purple = plates (graphite).
export const C = {
  ink: "#050505",
  deep: "#0d0d0d",
  slab: "#161616",
  purple: "#2a2a2a",
  orange: "#ff6b00",
  green: "#ff9a3c",
  red: "#ffffff",
  white: "#ffffff",
  text: "#ececec",
  muted: "#b3b3b3",
  dim: "#707070",
  // Text on a selected plate.
  lilac: "#ffffff",
};
// Titles, labels and HUD digits: Nunito (OFL, tabular digits), bundled in mission-control-chrome/fonts.
// mincho() keeps its old name so the callers stay as upstream wrote them.
export const mincho = () => "Nunito";
export const MONO = "Nunito";

// What each agent status reads as on screen.
export const LABEL = {
  working: "RUN",
  blocked: "ALERT",
  done: "DONE",
  idle: "IDLE",
  unknown: "IDLE",
};
export const TONE = {
  working: C.green,
  blocked: C.orange,
  done: C.white,
  idle: C.dim,
  unknown: C.dim,
};

// Colours a person can give an agent (agents panel: the dot on a card, or right-click).
// Kept in shared "eva.agentColors" by terminal address; the network map's packet for
// that agent takes the colour. None set: the packet keeps its status colours.
export const AGENT_COLORS = [
  "#ff6b00", "#ffb000", "#ffd23f", "#9be34a", "#39e75f", "#2ee6c5",
  "#36c5ff", "#5b8cff", "#a77bff", "#ff5fa2", "#ff3b30", "#ffffff",
];
export const agentColor = (address) => {
  const c = shared("eva.agentColors")?.[address];
  return typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : null;
};
export function setAgentColor(address, color) {
  const all = { ...(shared("eva.agentColors") ?? {}) };
  if (color) all[address] = color;
  else delete all[address];
  setShared("eva.agentColors", all);
}

// Animation is on unless the person turned it off (status bar: MOTION).
export const motion = () => shared("eva.motion") !== false;
export const toggleMotion = () => setShared("eva.motion", !motion());

// A w×h polygon with 45° cuts of the given size at each corner, in px.
export function cut(w, h, { tl = 0, tr = 0, br = 0, bl = 0 } = {}) {
  return [
    [tl, 0],
    [w - tr, 0],
    [w, tr],
    [w, h - br],
    [w - br, h],
    [bl, h],
    [0, h - bl],
    [0, tl],
  ];
}

// herdr also exports `window`; the drawing one is gpui-kit's global.
const paint = (path, bg) =>
  globalThis.window.paint_path(path, bg).absolute().inset_0();

export function fill(points, color) {
  return paint(PathBuilder.fill().add_polygon(points, true).build(), color);
}

export function stroke(points, color, width = 1) {
  return paint(
    PathBuilder.stroke(width).add_polygon(points, true).build(),
    color,
  );
}

// An open polyline (tick marks, underlines).
export function line(points, color, width = 1.5) {
  return paint(PathBuilder.stroke(width).add_polygon(points, false).build(), color);
}

// Orange/black hazard stripes clipped to the polygon.
export function hazard(points) {
  const path = () => PathBuilder.fill().add_polygon(points, true).build();
  return [paint(path(), C.ink), paint(path(), Background.pattern_slash(C.orange, 5, 12))];
}

// Fades `el` in and out while motion is on; still otherwise.
export function blink(id, el, period = 900) {
  return div()
    .id(id)
    .when(motion(), (d) => d.loop("opacity", { from: 0.35, to: 1, period }))
    .child(el);
}

// A small status badge: outlined, or filled for emphasis.
export function badge(status, { filled = false, size = 11 } = {}) {
  const tone = TONE[status] ?? C.dim;
  return div()
    .flex_none()
    .px(5)
    .h(size + 6)
    .flex()
    .items_center()
    .border(1)
    .border_color(tone)
    .when(filled, (d) => d.bg(tone).text_color(C.ink))
    .when(!filled, (d) => d.text_color(tone))
    .font_family(mincho())
    .text_size(size)
    .line_height(1)
    .font_weight(700)
    .child(LABEL[status] ?? LABEL.idle);
}

// The blocked badge: hazard frame around ALERT, blinking.
export function warning(id, text = LABEL.blocked, size = 10) {
  const wide = (c) => /[\u3000-\u9fff]/.test(c);
  const w = [...text].reduce((sum, c) => sum + (wide(c) ? size * 1.05 : size * 0.72), 16),
    h = size + 8;
  return blink(
    id,
    div()
      .relative()
      .w(w)
      .h(h)
      .flex_none()
      .children([
        ...hazard(cut(w, h)),
        div().absolute().top(2).left(3).right(3).bottom(2).bg(C.ink),
        div()
          .absolute()
          .inset_0()
          .flex()
          .items_center()
          .justify_center()
          .text_size(size)
          .font_weight(700)
          .text_color(C.orange)
          .child(text),
      ]),
  );
}

// A gauge: a thin rounded track with a pill fill at the exact percent (no segments).
// Without w it fills its row.
export function bar(percent, tone, { w = null, h = 6 } = {}) {
  const p = percent == null ? 0 : Math.max(0, Math.min(100, Number(percent)));
  return div()
    .relative()
    .h(h)
    .flex_none()
    .rounded_full()
    .overflow_hidden()
    .bg(C.white + "1a")
    .when(w != null, (d) => d.w(w))
    .when(w == null, (d) => d.w_full())
    .when(p > 0, (d) =>
      d.child(div().absolute().left(0).top(0).bottom(0).w(`${Math.max(p, (h / 2))}%`).rounded_full().bg(tone)),
    );
}

// Twinkling stars behind a panel's content, for panels the starfield background shows
// through (a layout background is a still image and nothing can be layered under the
// terminals, so the twinkle lives in the panels). Positions are percentages, so no size
// is needed; each star breathes on its own period, so they drift out of step. Seeded:
// the same panel always gets the same stars. MOTION off: they hold still.
export function twinkle(body, { count = 16, seed = 1 } = {}) {
  let a = (seed * 2654435761) >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = Array.from({ length: count }, (_, i) => {
    const size = 1.5 + r() * 1.8;
    const bright = r() < 0.18;
    const color = r() < 0.25 ? "#ffd2a8" : "#ffffff";
    const low = 0.05 + r() * 0.15, high = bright ? 1 : 0.55 + r() * 0.35;
    const period = 1800 + Math.floor(r() * 3400);
    const box = bright ? 9 : 7;
    return div()
      .id(`twinkle-${seed}-${i}`)
      .absolute()
      .left(`${(r() * 98).toFixed(2)}%`)
      .top(`${(r() * 98).toFixed(2)}%`)
      .size(box)
      .flex()
      .items_center()
      .justify_center()
      .opacity(motion() ? low : (low + high) / 2)
      .when(motion(), (d) => d.loop("opacity", { from: low, to: high, period, easing: "ease-in-out" }))
      .when(bright, (d) =>
        d.child(div().absolute().left(0).top((box - 1) / 2).w(box).h(1).bg(color + "60"))
          .child(div().absolute().top(0).left((box - 1) / 2).h(box).w(1).bg(color + "60")),
      )
      .child(div().size(size).rounded_full().bg(color));
  });
  return div().relative().size_full().child(div().absolute().inset_0().overflow_hidden().children(stars)).child(body);
}

// on_size_change reports window px, but a mod draws in zoomed units: divide by the
// person's zoom, as Herdr's own picker does. A missing or bad zoom leaves px as is.
export const toUnits = (px, zoom) => px / (Number(zoom) > 0 ? Number(zoom) : 1);
export const unzoom = (px) => toUnits(px, settings()?.zoom);
