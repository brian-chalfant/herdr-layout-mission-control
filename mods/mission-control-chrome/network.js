// STAR MAP: the command deck's moving field. A seeded scatter of stars (varied
// brightness, a soft glow), some of them joined into stick-figure constellations with
// a faint name. One packet per agent relays across it WIRELESSLY: each hop jumps
// through open space to any star in radio range (not along the constellation lines),
// heading for the far side of the map. During a hop a dashed beam joins the two stars
// and a signal ring pulses out of the star it left. The timer in main.js calls
// stepNet() every HOP ms and re-renders; each packet keeps its id, so Herdr glides it
// natively (transition on left/top) along the beam.

import { div } from "gpui-kit";
import { C, MONO, line, agentColor } from "./eva.js";

export const HOP = 450;

const NAMES = ["LYRA", "DRACO", "CYGNUS", "AQUILA", "ORION", "PERSEUS", "HYDRA", "PHOENIX", "LUPUS", "CORVUS", "VELA", "CARINA"];

// Small seeded random (mulberry32): the same field size always draws the same sky.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** A sky for a w×h field: stars, constellations (lines) and the radio graph (adj). */
export function buildNet(w, h) {
  const r = rng(Math.round(w) * 7919 + Math.round(h));
  const pad = 8;
  // Stars: scattered, at least 13px apart; brightness 0..1 (a few bright ones).
  const target = Math.max(24, Math.round((w * h) / 1700));
  const nodes = [];
  for (let tries = 0; nodes.length < target && tries < target * 30; tries++) {
    const s = { x: pad + r() * (w - 2 * pad), y: pad + r() * (h - 2 * pad) };
    if (nodes.some((n) => dist(n, s) < 13)) continue;
    const m = r();
    s.mag = m > 0.93 ? 1 : m > 0.7 ? 0.6 : 0.3;
    s.warm = r() < 0.18;
    nodes.push(s);
  }
  // Faint dust: tiny points that are only scenery.
  const dust = Array.from({ length: Math.round(target * 2.2) }, () => ({ x: r() * w, y: r() * h, a: 0.12 + r() * 0.25 }));

  // Constellations: groups of 4..7 stars grown from a seed by nearest neighbour,
  // joined by their minimum spanning tree (stick figures), spread across the width.
  const used = new Set();
  const lines = [];
  const constellations = [];
  const groups = Math.max(3, Math.round(w / 240));
  const names = [...NAMES].sort(() => r() - 0.5);
  for (let g = 0; g < groups; g++) {
    const cx = ((g + 0.5) / groups) * w + (r() - 0.5) * (w / groups) * 0.5;
    const free = nodes.map((n, i) => i).filter((i) => !used.has(i));
    if (!free.length) break;
    const seed = free.sort((a, b) => Math.abs(nodes[a].x - cx) - Math.abs(nodes[b].x - cx))[0];
    const size = 4 + Math.floor(r() * 4);
    const members = [seed];
    used.add(seed);
    while (members.length < size) {
      let best = null;
      for (const i of nodes.keys()) {
        if (used.has(i)) continue;
        const d = Math.min(...members.map((m) => dist(nodes[m], nodes[i])));
        if (d < 70 && (!best || d < best.d)) best = { i, d };
      }
      if (!best) break;
      members.push(best.i);
      used.add(best.i);
    }
    if (members.length < 3) continue;
    // Prim's MST over the members.
    const inTree = new Set([members[0]]);
    while (inTree.size < members.length) {
      let best = null;
      for (const a of inTree)
        for (const b of members) {
          if (inTree.has(b)) continue;
          const d = dist(nodes[a], nodes[b]);
          if (!best || d < best.d) best = { a, b, d };
        }
      lines.push([best.a, best.b]);
      inTree.add(best.b);
    }
    // The brightest member names the constellation.
    const lead = members.reduce((a, b) => (nodes[b].mag > nodes[a].mag ? b : a));
    nodes[lead].mag = 1;
    constellations.push({ name: names[g % names.length], lead });
  }

  // Radio graph: every star within range of another; islands joined to their nearest.
  const range = Math.max(90, Math.min(170, w / 9));
  const adj = nodes.map(() => []);
  const link = (a, b) => {
    if (!adj[a].includes(b)) adj[a].push(b);
    if (!adj[b].includes(a)) adj[b].push(a);
  };
  nodes.forEach((n, i) => nodes.forEach((m, j) => { if (i < j && dist(n, m) <= range) link(i, j); }));
  const group = new Set(nodes.length ? [0] : []);
  const grow = () => {
    const queue = [...group];
    while (queue.length) for (const m of adj[queue.shift()]) if (!group.has(m)) { group.add(m); queue.push(m); }
  };
  grow();
  while (group.size < nodes.length) {
    let best = null;
    for (const i of group)
      nodes.forEach((m, j) => {
        if (group.has(j)) return;
        const d = dist(nodes[i], m);
        if (!best || d < best.d) best = { i, j, d };
      });
    link(best.i, best.j);
    group.add(best.j);
    grow();
  }
  return { w, h, nodes, dust, lines, constellations, adj, packets: new Map(), rand: r, tick: 0 };
}

// How each agent status looks and moves. `every`: hops once per that many ticks.
const LOOK = {
  working: { halo: C.orange + "55", core: C.white, beam: C.orange, every: 1 },
  done: { halo: C.white + "40", core: C.white, beam: C.white, every: 1 },
  idle: { halo: C.dim + "55", core: C.muted, beam: C.dim, every: 2 },
  blocked: { halo: C.orange + "80", core: C.orange, beam: C.orange, every: 0 },
};
// An agent's assigned colour (agents panel) replaces the status colours; status still
// shows through motion: idle dimmer and at half speed, blocked still and blinking.
const look = (status, color) => {
  const l = LOOK[status] ?? LOOK.idle;
  if (!color) return l;
  const idle = l.every === 2;
  return { ...l, halo: color + (idle ? "30" : status === "blocked" ? "80" : "55"), core: idle ? color : status === "blocked" ? color : C.white, beam: idle ? color + "99" : color };
};

/** One packet per agent: new agents appear at a random star, gone ones leave. */
export function syncPackets(net, list) {
  if (!net?.nodes.length) return;
  const want = new Map(list.map((a) => [a.address, a.status]));
  for (const a of [...net.packets.keys()]) if (!want.has(a)) net.packets.delete(a);
  for (const [a, status] of want) {
    let p = net.packets.get(a);
    if (!p) {
      const at = Math.floor(net.rand() * net.nodes.length);
      p = { from: at, at, path: [], hops: 0 };
      net.packets.set(a, p);
    }
    p.status = status;
  }
}

// Fewest radio hops from a to b (breadth-first), without a.
function route(net, a, b) {
  const back = new Map([[a, -1]]);
  const queue = [a];
  while (queue.length) {
    const n = queue.shift();
    if (n === b) break;
    for (const m of net.adj[n]) if (!back.has(m)) { back.set(m, n); queue.push(m); }
  }
  if (!back.has(b)) return [];
  const path = [];
  for (let n = b; n !== a; n = back.get(n)) path.unshift(n);
  return path;
}

// A destination on the far side of the map from star `at`.
function farFrom(net, at) {
  const x = net.nodes[at].x;
  const all = net.nodes.map((n, i) => i);
  const far = all.filter((i) => Math.abs(net.nodes[i].x - x) > net.w * 0.45);
  const pool = far.length ? far : all.filter((i) => i !== at);
  return pool[Math.floor(net.rand() * pool.length)];
}

/** One tick: each packet makes the next radio hop toward its far destination, and
 * picks a new one on arrival. Blocked agents hold still; idle ones go at half speed. */
export function stepNet(net) {
  if (!net) return;
  net.tick++;
  for (const p of net.packets.values()) {
    const { every } = look(p.status);
    if (!every || net.tick % every) {
      if (!every) p.from = p.at;
      continue;
    }
    if (!p.path.length) p.path = route(net, p.at, farFrom(net, p.at));
    if (!p.path.length) continue;
    p.from = p.at;
    p.at = p.path.shift();
    p.hops++;
  }
}

// A dashed straight beam from a to b.
function beam(a, b, color) {
  const len = dist(a, b);
  const n = Math.max(2, Math.floor(len / 7));
  const out = [];
  for (let i = 0; i < n; i += 2) {
    const t0 = i / n, t1 = Math.min(1, (i + 1) / n);
    out.push(line([[a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0], [a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1]], color, 1.2));
  }
  return out;
}

/** The sky, sized to its net. `live` glides packets and pulses the signal rings. */
export function networkMap(net, live) {
  const { w, h, nodes, dust, lines, constellations, packets } = net;
  const list = [...packets.entries()];
  const held = new Map(list.map(([address, p]) => [p.at, look(p.status, agentColor(address)).beam.slice(0, 7)]));
  const els = [];
  for (const d of dust) els.push(div().absolute().left(d.x).top(d.y).size(1).bg(C.white).opacity(d.a));
  for (const [a, b] of lines) els.push(line([[nodes[a].x, nodes[a].y], [nodes[b].x, nodes[b].y]], C.white + "30", 0.8));
  for (const c of constellations) {
    const n = nodes[c.lead];
    els.push(div().absolute().left(Math.min(n.x + 8, w - 46)).top(Math.max(0, n.y - 14)).font_family(MONO).text_size(7)
      .line_height(1).text_color(C.muted).opacity(0.75).child(c.name));
  }
  // Beams and signal rings for packets mid-hop.
  list.forEach(([address, p]) => {
    if (p.from === p.at) return;
    const l = look(p.status, agentColor(address));
    els.push(...beam(nodes[p.from], nodes[p.at], l.beam.slice(0, 7) + "b0"));
    const src = nodes[p.from];
    const period = HOP * Math.max(1, l.every) * 2;
    els.push(div().absolute().left(src.x - 20).top(src.y - 20).w(40).h(40).flex().items_center().justify_center()
      .child(div().id(`ping-${address}-${p.hops}`).rounded_full().border(1).border_color(l.beam.slice(0, 7))
        .w(4).h(4)
        .when(live, (el) => el.loop("width", { from: 4, to: 40, period, easing: "ease-out" })
          .loop("height", { from: 4, to: 40, period, easing: "ease-out" })
          .loop("opacity", { from: 1, to: 0, period, easing: "ease-out" }))));
  });
  // Stars: a glow and a core sized by brightness; bright ones get small spikes.
  nodes.forEach((n, i) => {
    const tone = held.get(i) ?? (n.warm ? "#ffd2a8" : C.white);
    const core = 1.6 + n.mag * 2.4, glow = core * 3.2;
    els.push(div().absolute().left(n.x - glow / 2).top(n.y - glow / 2).size(glow).rounded_full()
      .bg(tone + (held.has(i) ? "55" : n.mag >= 1 ? "30" : "1c")));
    if (n.mag >= 1) {
      els.push(line([[n.x - 6, n.y], [n.x + 6, n.y]], tone + "70", 0.7));
      els.push(line([[n.x, n.y - 6], [n.x, n.y + 6]], tone + "70", 0.7));
    }
    els.push(div().absolute().left(n.x - core / 2).top(n.y - core / 2).size(core).rounded_full()
      .bg(tone).opacity(held.has(i) ? 1 : 0.55 + n.mag * 0.45));
  });
  // Packets.
  list.forEach(([address, p]) => {
    const n = nodes[p.at];
    const l = look(p.status, agentColor(address));
    const slide = { duration: Math.round(HOP * Math.max(1, l.every) * 0.82), easing: "linear" };
    els.push(div().id(`net-packet-${address}`).absolute().left(n.x - 11).top(n.y - 11).w(22).h(22).rounded_full()
      .bg(l.halo).flex().items_center().justify_center()
      .when(live, (el) => el.transition("left", slide).transition("top", slide))
      .when(live && !l.every, (el) => el.loop("opacity", { from: 0.25, to: 1, period: 520 }))
      .child(div().w(10).h(10).rounded_full().bg(l.core)));
  });
  return div().relative().w(w).h(h).overflow_hidden().children(els);
}
