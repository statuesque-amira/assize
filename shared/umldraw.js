// SVG drawings of the three UML diagrams.
import { esc, wrap, label, defs } from './flow.js';
import { activityGraph } from './uml.js';
const CH = 7.3;
const svg = (w, h, name, body) => `<svg class="diagram" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" role="img" aria-label="${name}">${defs}${body}</svg>`;
const textAt = (t, x, y, anchor = 'middle', cls = '') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central">${esc(t)}</text>`;
const plate = (t, x, y) => { const w = t.length * 6.6 + 8; return `<rect class="plate" x="${x - w / 2}" y="${y - 9}" width="${w}" height="18"/>` + textAt(t, x, y, 'middle', 'tag'); };

export function drawUseCase(m) {
  const actors = m.nodes.filter(n => n.kind === 'actor'), cases = m.nodes.filter(n => n.kind === 'case');
  const near = new Set(m.links.filter(l => l.a.kind !== l.b.kind).flatMap(l => [l.a, l.b]));
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : Infinity);
  const left = cases.filter(c => near.has(c) || !m.links.some(l => l.a === c || l.b === c)), right = cases.filter(c => !left.includes(c));
  const kin = (n, group) => m.links.filter(l => l.a === n || l.b === n).map(l => group.indexOf(l.a === n ? l.b : l.a)).filter(i => i >= 0);
  const sortBy = (list, key) => { const k = new Map(list.map((x, i) => [x, [key(x), i]])); list.sort((a, b) => (k.get(a)[0] === k.get(b)[0] ? 0 : k.get(a)[0] - k.get(b)[0]) || k.get(a)[1] - k.get(b)[1]); };
  sortBy(left, c => mean(kin(c, actors)));
  sortBy(right, c => mean(kin(c, left)));
  const W = 190, H = 54, STEP = 78, pos = new Map(), X1 = 330, X2 = right.length ? 640 : 330, top = 64;
  const rows = Math.max(left.length, right.length, actors.length * 1.6, 1), height = rows * STEP;
  left.forEach((c, i) => pos.set(c, { x: X1, y: top + height * (i + .5) / left.length }));
  right.forEach((c, i) => pos.set(c, { x: X2, y: top + height * (i + .5) / right.length }));
  const want = actors.map(a => { const ys = kin(a, left).map(i => pos.get(left[i]).y); return ys.length ? mean(ys) : top + height / 2; });
  const order = actors.map((_, i) => i).sort((a, b) => want[a] - want[b]);
  let y = -Infinity;
  for (const i of order) { y = Math.max(want[i], y + 112); pos.set(actors[i], { x: 70, y }); }
  const over = y - (top + height - 40);
  if (over > 0) for (const a of actors) pos.get(a).y -= Math.min(over, Math.max(0, Math.min(...actors.map(b => pos.get(b).y)) - 50));
  let s = `<rect class="frame" x="205" y="14" width="${X2 - 205 + W / 2 + 52}" height="${top + height - 8}"/>` + textAt(m.system, (205 + X2 + W / 2 + 52) / 2, 34, 'middle', 'title');
  const tags = [];
  for (const l of m.links) {
    const a = pos.get(l.a), b = pos.get(l.b), style = l.kind === 'link' ? '' : l.kind === 'isa' ? 'marker-end="url(#hollow)"' : 'marker-end="url(#open)" stroke-dasharray="6 5"';
    const word = { include: '«include»', extend: '«extend»' }[l.kind];
    if (l.a.kind === 'actor' && l.b.kind === 'actor') {
      const up = b.y < a.y;
      s += Math.abs(a.y - b.y) < 130 ? `<path class="wire" ${style} d="M${a.x} ${a.y + (up ? -34 : 52)}V${b.y + (up ? 52 : -34)}"/>` : `<path class="wire" ${style} d="M${a.x - 22} ${a.y}C${a.x - 70} ${a.y} ${b.x - 70} ${b.y} ${b.x - 22} ${b.y}"/>`;
    } else if (l.a.kind !== l.b.kind) {
      const [p, q] = l.a.kind === 'actor' ? [a, b] : [b, a];
      s += `<path class="wire" ${style} d="M${p.x + 24} ${p.y}L${q.x - W / 2} ${q.y}"/>`;
    } else if (a.x === b.x) {
      const e = a.x + W / 2, bow = 34 + Math.abs(a.y - b.y) * .12;
      s += `<path class="wire" ${style} d="M${e - 6} ${a.y}C${e + bow} ${a.y} ${e + bow} ${b.y} ${e} ${b.y}"/>`; if (word) tags.push(plate(word, e + bow * .72, (a.y + b.y) / 2));
    } else {
      const d = a.x < b.x ? 1 : -1, x1 = a.x + d * W / 2, x2 = b.x - d * W / 2;
      s += `<path class="wire" ${style} d="M${x1} ${a.y}L${x2} ${b.y}"/>`; if (word) tags.push(plate(word, (x1 + x2) / 2, (a.y + b.y) / 2));
    }
  }
  for (const c of cases) { const p = pos.get(c); s += `<ellipse class="n dec" cx="${p.x}" cy="${p.y}" rx="${W / 2}" ry="${H / 2}"/>` + label(wrap(c.name, 20), p.x, p.y); }
  for (const a of actors) { const { x, y } = pos.get(a); s += `<circle class="n term" cx="${x}" cy="${y - 22}" r="9"/><path class="wire" d="M${x} ${y - 13}V${y + 10}M${x - 16} ${y - 4}H${x + 16}M${x - 12} ${y + 26}L${x} ${y + 10}L${x + 12} ${y + 26}"/>` + label(wrap(a.name, 16), x, y + 40 + (wrap(a.name, 16).length - 1) * 8); }
  const low = Math.max(top + height + 10, ...actors.map(a => pos.get(a).y + 76));
  return svg(X2 + W / 2 + 72, low, 'Your use case diagram', s + tags.join(''));
}

export function drawClass(m) {
  const n = m.classes.length, LH = 18;
  if (!n) return '';
  const row = x => `${x.vis ?? '?'} ${x.name}${x.args ?? ''}${x.type ? ': ' + x.type : ''}`;
  const size = new Map(m.classes.map(c => [c, { w: Math.max(130, ...[c.name, ...c.attrs.map(row), ...c.methods.map(row)].map(t => t.length * CH + 24)), h: 34 + Math.max(1, c.attrs.length) * LH + 8 + Math.max(1, c.methods.length) * LH + 8 }]));
  const cols = Math.min(3, Math.ceil(Math.sqrt(n))), cells = cols * Math.ceil(n / cols) + (n > 4 && n % cols === 0 ? cols : 0);
  const grid = Array.from({ length: cells }, (_, i) => m.classes[i] ?? null);
  const place = () => {
    const rws = Math.ceil(cells / cols), cw = Array(cols).fill(0), rh = Array(rws).fill(0), box = new Map();
    grid.forEach((c, i) => { if (c) { cw[i % cols] = Math.max(cw[i % cols], size.get(c).w); rh[i / cols | 0] = Math.max(rh[i / cols | 0], size.get(c).h); } });
    const xs = [], ys = []; let x = 20, y = 20;
    for (const w of cw) { xs.push(x + w / 2); x += w + (w ? 130 : 0); } for (const h of rh) { ys.push(y + h / 2); y += h + (h ? 84 : 0); }
    grid.forEach((c, i) => { if (c) box.set(c, { x: xs[i % cols], y: ys[i / cols | 0], ...size.get(c) }); });
    return { box, W: x - 110, H: y - 64 };
  };
  const crosses = (p, q, r, s) => { const o = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)); return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q); };
  const through = (p, q, b) => { const L = b.x - b.w / 2 - 8, R = b.x + b.w / 2 + 8, T = b.y - b.h / 2 - 8, B = b.y + b.h / 2 + 8; for (let t = .02; t < 1; t += .04) { const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (x > L && x < R && y > T && y < B) return true; } return false; };
  const rel = m.relations.filter(r => r.a !== r.b);
  const cost = () => {
    const { box } = place(); let c = 0;
    rel.forEach((r, i) => {
      const p = box.get(r.a), q = box.get(r.b);
      c += Math.hypot(p.x - q.x, p.y - q.y) / 100 + (r.kind === 'isa' && q.y >= p.y ? 4 : 0);
      for (const [k, b] of box) if (k !== r.a && k !== r.b && through(p, q, b)) c += 40;
      for (const t of rel.slice(i + 1)) if (![t.a, t.b].some(v => v === r.a || v === r.b) && crosses(p, q, box.get(t.a), box.get(t.b))) c += 12;
    });
    return c;
  };
  let best = cost();
  for (let pass = 0, better = true; better && pass < 12; pass++) { better = false; for (let i = 0; i < cells; i++) for (let j = i + 1; j < cells; j++) { [grid[i], grid[j]] = [grid[j], grid[i]]; const c = cost(); if (c < best - 1e-9) { best = c; better = true; } else [grid[i], grid[j]] = [grid[j], grid[i]]; } }
  const { box, W, H } = place();
  let s = ''; const tags = [];
  const seen = new Map();
  for (const r of m.relations) {
    const a = box.get(r.a), b = box.get(r.b);
    if (r.a === r.b) { const x = a.x + a.w / 2, y = a.y - a.h / 2; s += `<path class="wire" d="M${x - 24} ${y}V${y - 14}H${x + 16}V${y + 24}H${x}"/>`; continue; }
    // Two lines between the same pair sit side by side.
    const key = [m.classes.indexOf(r.a), m.classes.indexOf(r.b)].sort().join(), k = seen.get(key) ?? 0; seen.set(key, k + 1);
    const len = Math.hypot(b.x - a.x, b.y - a.y), off = k * 34, sign = m.classes.indexOf(r.a) < m.classes.indexOf(r.b) ? 1 : -1;
    const ox = -(b.y - a.y) / len * off * sign, oy = (b.x - a.x) / len * off * sign;
    const clip = (p, q) => { const dx = q.x - p.x, dy = q.y - p.y, t = Math.min(dx > 0 ? (p.w / 2 - ox) / dx : dx < 0 ? (-p.w / 2 - ox) / dx : Infinity, dy > 0 ? (p.h / 2 - oy) / dy : dy < 0 ? (-p.h / 2 - oy) / dy : Infinity); return [p.x + ox + dx * t, p.y + oy + dy * t]; };
    const [x1, y1] = clip(a, b), [x2, y2] = clip(b, a), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    s += `<path class="wire" ${r.kind === 'isa' ? 'marker-end="url(#hollow)"' : r.kind === 'aggregate' ? 'marker-start="url(#whole)"' : r.kind === 'compose' ? 'marker-start="url(#part)"' : ''} d="M${x1} ${y1}L${x2} ${y2}"/>`;
    // Put each number beside its end of the line, on whichever side stays clear of the boxes.
    const end = (t, x, y, d, far) => {
      if (!t) return;
      const half = t.length * 3.6 + 3;
      const clear = (X, Y) => ![...box.values()].some(b => Math.abs(X - b.x) < b.w / 2 + half && Math.abs(Y - b.y) < b.h / 2 + 9);
      const gap = Math.abs(uy) * half + Math.abs(ux) * 8 + 5, spots = [];
      for (const f of [far, far + 10, far + 20, far + 32]) for (const k of [1, -1]) spots.push([x + d * ux * f - uy * gap * k, y + d * uy * f + ux * gap * k]);
      const [X, Y] = spots.find(q => clear(...q)) ?? spots[0];
      tags.push(textAt(t, X, Y, 'middle', 'mult'));
    };
    end(r.ma, x1, y1, 1, r.kind === 'assoc' ? 18 : 34); end(r.mb, x2, y2, -1, 18);
    if (r.label) tags.push(plate(r.label, (x1 + x2) / 2, (y1 + y2) / 2));
  }
  for (const c of m.classes) {
    const { x, y, w, h } = box.get(c), L = x - w / 2, T = y - h / 2, a = T + 34, b = a + Math.max(1, c.attrs.length) * LH + 8;
    s += `<rect class="n" x="${L}" y="${T}" width="${w}" height="${h}"/><rect class="n term" x="${L}" y="${T}" width="${w}" height="34"/><path class="wire" d="M${L} ${b}h${w}"/>` + textAt(c.name, x, T + 17, 'middle', c.abstract ? 'title it' : 'title');
    c.attrs.forEach((t, i) => { s += textAt(row(t), L + 10, a + 4 + LH * (i + .5), 'start'); }); c.methods.forEach((t, i) => { s += textAt(row(t), L + 10, b + 4 + LH * (i + .5), 'start'); });
  }
  return svg(Math.max(W, 200), Math.max(H, 100) + 10, 'Your class diagram', s + tags.join(''));
}

export function drawActivity(m) {
  const { nodes, edges, loose } = activityGraph(m), lanes = m.lanes.length ? m.lanes : ['?'];
  const NW = 156, col = v => Math.max(0, lanes.indexOf(v.lane));
  for (const v of nodes) {
    v.ls = wrap(v.text, v.kind === 'dec' ? 15 : 20);
    [v.w, v.h] = { start: [22, 22], end: [26, 26], merge: [24, 24], bar: [130, 7], act: [NW, v.ls.length * 17 + 20], dec: [NW, Math.max(60, v.ls.length * 30 + 24)] }[v.kind];
    v.used = {};
  }
  // Short hops go straight down. All others leave by a side and travel along the gutters between lanes.
  const gaps = nodes.map(() => 0), gutters = Array(lanes.length + 1).fill(0);
  for (const e of edges) if (e.b.row === e.a.row + 1 && !e.a.used.down) { e.a.used.down = true; e.down = true; e.slot = col(e.a) === col(e.b) ? null : gaps[e.b.row]++; }
  for (const e of edges) if (!e.down) {
    const back = e.b.row <= e.a.row, first = back || col(e.b) < col(e.a) ? 'L' : 'R';
    e.side = !e.a.used[first] ? first : first === 'L' ? 'R' : 'L'; e.a.used[e.side] = true;
    e.g = col(e.a) + (e.side === 'R' ? 1 : 0); e.track = gutters[e.g]++;
  }
  // A path may enter a merge or an end from the side, which shows where the paths really meet.
  for (const e of edges) if (!e.down) {
    const enter = e.g > col(e.b) ? 'R' : 'L';
    if (['merge', 'end'].includes(e.b.kind) && !e.b.used[enter]) { e.b.used[enter] = true; e.enter = enter; }
    else { e.slot = gaps[e.b.row]++; if (e.b.kind === 'bar') e.shift = (e.b.joins = (e.b.joins ?? 0) + 1) * (enter === 'R' ? 26 : -26); }
  }
  const gw = gutters.map(k => 36 + k * 12), gx = []; let x = 0;
  const cx = lanes.map((l, i) => { gx.push(x); x += gw[i]; const c = x + Math.max(NW, l.length * 8) / 2; x += Math.max(NW, l.length * 8); return c; });
  gx.push(x); x += gw.at(-1);
  let y = 40; for (const v of nodes) { v.gap = y; v.gh = 26 + gaps[v.row] * 11; y += v.gh; v.y = y; y += v.h; }
  const H = y + 24;
  let s = `<rect class="frame" x="1" y="1" width="${x - 2}" height="${H - 2}"/><path class="wire" d="M1 32H${x - 1}"/>`;
  lanes.forEach((l, i) => { s += textAt(l, cx[i], 17, 'middle', 'title'); if (i) s += `<path class="wire" opacity=".5" d="M${gx[i] + 9} 1V${H - 1}"/>`; });
  const tags = [];
  for (const e of edges) {
    const { a, b } = e, ax = cx[col(a)], bx = cx[col(b)], sy = b.gap + 9 + (e.slot ?? 0) * 11;
    let pts;
    if (e.down) { pts = e.slot === null ? [[ax, a.y + a.h], [bx, b.y]] : [[ax, a.y + a.h], [ax, sy], [bx, sy], [bx, b.y]]; if (e.label) tags.push(textAt(`[${e.label}]`, ax + 7, a.y + a.h + 9, 'start', 'tag')); }
    else {
      const d = e.side === 'R' ? 1 : -1, my = a.y + a.h / 2, tx = gx[e.g] + 18 + e.track * 12;
      const ex = bx + Math.max(-58, Math.min(58, e.shift ?? 0)), bm = b.y + b.h / 2;
      pts = [[ax + d * a.w / 2, my], [tx, my], ...(e.enter ? [[tx, bm], [bx + (e.enter === 'R' ? 1 : -1) * b.w / 2, bm]] : [[tx, sy], [ex, sy], [ex, b.y]])];
      if (e.label) tags.push(textAt(`[${e.label}]`, ax + d * (a.w / 2 + 3), my - 11, d > 0 ? 'start' : 'end', 'tag'));
    }
    s += `<polyline class="wire" marker-end="url(#tip)" points="${pts.map(p => p.join()).join(' ')}"/>`;
  }
  for (const v of nodes) {
    const X = cx[col(v)], M = v.y + v.h / 2;
    s += { start: `<circle class="tip" cx="${X}" cy="${M}" r="11"/>`, end: `<circle class="n" cx="${X}" cy="${M}" r="13"/><circle class="tip" cx="${X}" cy="${M}" r="7.5"/>`, bar: `<rect class="tip" x="${X - v.w / 2}" y="${v.y}" width="${v.w}" height="${v.h}"/>`,
      act: `<rect class="n term" x="${X - v.w / 2}" y="${v.y}" width="${v.w}" height="${v.h}" rx="14"/>`, dec: `<polygon class="n dec" points="${X},${v.y} ${X + v.w / 2},${M} ${X},${v.y + v.h} ${X - v.w / 2},${M}"/>`, merge: `<polygon class="n dec" points="${X},${v.y} ${X + 12},${M} ${X},${v.y + v.h} ${X - 12},${M}"/>` }[v.kind];
    if (v.text) s += label(v.ls, X, M);
  }
  return svg(x, H, 'Your activity diagram', s + tags.join(''));
}
