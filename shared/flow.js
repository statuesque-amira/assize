// Draws a pseudocode syntax tree as a flowchart, and a data flow diagram as SVG.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CH = 7.3, LH = 17, GAP = 26;

export function wrap(text, max) {
  const lines = [''];
  for (const word of String(text).split(/\s+/)) {
    const cur = lines[lines.length - 1];
    if (cur && (cur + ' ' + word).length > max) lines.push(word);
    else lines[lines.length - 1] = cur ? cur + ' ' + word : word;
  }
  return lines;
}
export const label = (ls, x, y, cls = '') => ls.map((l, i) => `<text class="${cls}" x="${x}" y="${y + (i - (ls.length - 1) / 2) * LH}" text-anchor="middle" dominant-baseline="central">${esc(l)}</text>`).join('');
export const line = pts => `<polyline class="wire" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
export const arrow = pts => `<polyline class="wire" marker-end="url(#tip)" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
const tag = (t, x, y) => `<text class="tag" x="${x}" y="${y}">${t}</text>`;

// Every block is { l, r, h, ends, draw(x, y) }: its reach left and right of the entry line, and its height.
function shape(kind, text) {
  const ls = wrap(text, kind === 'diamond' ? 18 : 26);
  const tw = Math.max(...ls.map(l => l.length)) * CH;
  let w, h;
  if (kind === 'diamond') { w = Math.max(120, tw * 1.45 + 40); h = Math.max(62, ls.length * LH * 1.9 + 26); }
  else { w = Math.max(96, tw + (kind === 'io' ? 52 : 34)); h = ls.length * LH + 20; }
  return { l: w / 2, r: w / 2, h, w, ends: false, draw(x, y) {
    const L = x - w / 2, R = x + w / 2, B = y + h, M = y + h / 2;
    const body = {
      term: `<rect class="n term" x="${L}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/>`,
      io: `<polygon class="n io" points="${L + 16},${y} ${R},${y} ${R - 16},${B} ${L},${B}"/>`,
      proc: `<rect class="n" x="${L}" y="${y}" width="${w}" height="${h}"/>`,
      sub: `<rect class="n" x="${L}" y="${y}" width="${w}" height="${h}"/><path class="wire" d="M${L + 8} ${y}V${B}M${R - 8} ${y}V${B}"/>`,
      diamond: `<polygon class="n dec" points="${x},${y} ${R},${M} ${x},${B} ${L},${M}"/>`,
    }[kind];
    return body + label(ls, x, M);
  } };
}

function seq(items) {
  if (!items.length) return { l: 20, r: 20, h: 0, empty: true, ends: false, draw: () => '' };
  let h = 0;
  const placed = [];
  for (const [i, it] of items.entries()) {
    placed.push([it, h]);
    h += it.h + (i < items.length - 1 ? GAP : 0);
    if (it.ends) { h = placed.at(-1)[1] + it.h; break; }
  }
  return { l: Math.max(...placed.map(p => p[0].l)), r: Math.max(...placed.map(p => p[0].r)), h, ends: placed.at(-1)[0].ends,
    draw: (x, y) => placed.map(([it, dy], i) => (i ? arrow([[x, y + dy - GAP], [x, y + dy]]) : '') + it.draw(x, y + dy)).join('') };
}

function branch(text, yes, no) {
  const d = shape('diamond', text);
  const dl = Math.max(d.l + 24, yes.r + 18), dr = Math.max(d.r + 24, no.l + 18);
  const top = d.h + 14, inner = Math.max(yes.h, no.h), h = top + inner + 26;
  return { l: dl + yes.l, r: dr + no.r, h, ends: yes.ends && no.ends, draw(x, y) {
    const m = y + d.h / 2, b = y + h;
    let s = d.draw(x, y) + tag('Yes', x - d.l - 24, m - 7) + tag('No', x + d.r + 5, m - 7);
    for (const [blk, bx, side] of [[yes, x - dl, x - d.l], [no, x + dr, x + d.r]]) {
      const pts = [[side, m], [bx, m]];
      if (blk.empty) s += line([...pts, [bx, b], [x, b]]);
      else {
        s += arrow([...pts, [bx, y + top]]) + blk.draw(bx, y + top);
        if (!blk.ends) s += line([[bx, y + top + blk.h], [bx, b], [x, b]]);
      }
    }
    return s;
  } };
}

function loop(text, body) {
  const d = shape('diamond', text);
  const l = Math.max(d.l, body.l) + 26, r = Math.max(d.r, body.r) + 26;
  const lead = 14, top = lead + d.h + GAP, h = top + body.h + 38;
  return { l, r, h, ends: false, draw(x, y) {
    const m = y + lead + d.h / 2, bb = y + top + body.h;
    return line([[x, y], [x, y + lead]]) + d.draw(x, y + lead) + tag('Yes', x + 6, y + lead + d.h + 14) + tag('No', x + d.r + 5, m - 7)
      + arrow([[x, y + lead + d.h], [x, y + top]]) + body.draw(x, y + top)
      + (body.ends ? '' : arrow([[x, bb], [x, bb + 14], [x - l, bb + 14], [x - l, y + 4], [x - 2, y + 4]]))
      + line([[x + d.r, m], [x + r, m], [x + r, y + h], [x, y + h]]);
  } };
}

function until(text, body) {
  const d = shape('diamond', text);
  const l = Math.max(d.l, body.l) + 26, r = Math.max(d.r, body.r) + 6, lead = 14;
  const h = lead + body.h + GAP + d.h + 20;
  return { l, r, h, ends: false, draw(x, y) {
    const dy = y + lead + body.h + GAP, m = dy + d.h / 2;
    return line([[x, y], [x, y + lead]]) + body.draw(x, y + lead) + arrow([[x, dy - GAP], [x, dy]]) + d.draw(x, dy)
      + tag('No', x - d.l - 20, m - 7) + tag('Yes', x + 6, dy + d.h + 14)
      + arrow([[x - d.l, m], [x - l, m], [x - l, y + 4], [x - 2, y + 4]]) + line([[x, dy + d.h], [x, y + h]]);
  } };
}

const pretty = s => s.replace(/<>|!=/g, '≠').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/<-/g, '←');
function build(body) {
  return seq(body.map(s => {
    switch (s.k) {
      case 'read': case 'print': return shape('io', s.text);
      case 'set': return shape('proc', pretty(s.text));
      case 'call': return shape('sub', s.text);
      case 'return': return { ...shape('term', s.text), ends: true };
      case 'if': return branch(pretty(s.text) + '?', build(s.then), build(s.else));
      case 'while': return loop(pretty(s.text) + '?', build(s.body));
      case 'repeat': return until(pretty(s.text) + '?', build(s.body));
      default: {
        const down = s.stepText.trim().startsWith('-');
        const inner = build(s.body), inc = shape('proc', `${s.v} = ${s.v} ${down ? '-' : '+'} ${s.stepText.replace('-', '').trim()}`);
        return seq([shape('proc', `${s.v} = ${s.fromText}`), loop(`${s.v} ${down ? '≥' : '≤'} ${s.toText}?`, inner.empty ? inc : inner.ends ? inner : seq([inner, inc]))]);
      }
    }
  }));
}

export const defs = '<defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="tip" d="M0 0L8 4L0 8z"/></marker>'
  + '<marker id="open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path class="wire" d="M1 1L9 5L1 9"/></marker>'
  + '<marker id="hollow" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="14" markerHeight="14" orient="auto"><path class="n" d="M1 1L13 7L1 13z"/></marker>'
  + '<marker id="whole" viewBox="0 0 20 12" refX="1" refY="6" markerWidth="20" markerHeight="12" orient="auto"><path class="n" d="M1 6L10 1L19 6L10 11z"/></marker>'
  + '<marker id="part" viewBox="0 0 20 12" refX="1" refY="6" markerWidth="20" markerHeight="12" orient="auto"><path class="tip" d="M1 6L10 1L19 6L10 11z"/></marker></defs>';

export function flowchart(program) {
  const charts = [];
  const one = (first, body, hasEnd) => {
    const inner = build(body);
    const parts = [shape('term', first)];
    if (!inner.empty) parts.push(inner);
    if (hasEnd && !inner.ends) parts.push(shape('term', 'End'));
    charts.push(seq(parts));
  };
  one('Start', program.main, true);
  for (const f of Object.values(program.functions)) one(`${f.name}(${f.params.join(', ')})`, f.body, true);
  const pad = 14;
  let x = pad, s = '';
  for (const c of charts) { s += c.draw(x + c.l, pad); x += c.l + c.r + 50; }
  const W = Math.ceil(x - 50 + pad), H = Math.ceil(Math.max(...charts.map(c => c.h)) + pad * 2);
  return `<svg class="diagram" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Flowchart of your pseudocode">${defs}${s}</svg>`;
}

export function dfdDiagram(model) {
  const cols = { entity: [], process: [], store: [] };
  for (const n of model.nodes) cols[n.kind].push(n);
  const W = { entity: 150, process: 170, store: 170 }, X = { entity: 14, process: 334, store: 674 };
  const ports = new Map(model.nodes.map(n => [n.id, 0]));
  for (const f of model.flows) { ports.set(f.from, ports.get(f.from) + 1); ports.set(f.to, ports.get(f.to) + 1); }
  const box = new Map();
  let H = 0;
  const heights = {};
  for (const k of Object.keys(cols)) {
    let y = 14;
    for (const n of cols[k]) { const h = Math.max(58, ports.get(n.id) * 20 + 14); box.set(n.id, { n, x: X[k], y, w: W[k], h }); y += h + 28; }
    heights[k] = y - 14; H = Math.max(H, y - 14);
  }
  for (const b of box.values()) b.y += (H - heights[b.n.kind]) / 2;
  // Give each flow end its own slot, ordered by where the other end sits, so lines cross less.
  const slots = new Map();
  for (const b of box.values()) {
    const mine = [];
    model.flows.forEach((f, i) => { if (f.from === b.n.id) mine.push([i, 'a', f.to]); if (f.to === b.n.id) mine.push([i, 'b', f.from]); });
    mine.sort((p, q) => { const u = box.get(p[2]), v = box.get(q[2]); return (u.y + u.h / 2) - (v.y + v.h / 2) || p[0] - q[0]; });
    mine.forEach(([i, end], j) => slots.set(i + end, b.y + b.h * (j + 1) / (mine.length + 1)));
  }
  let s = '';
  for (const { n, x, y, w, h } of box.values()) {
    const ls = wrap(n.label, 18);
    if (n.kind === 'process') s += `<rect class="n" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/>`;
    else if (n.kind === 'entity') s += `<rect class="n term" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    else s += `<rect class="n io" x="${x}" y="${y}" width="${w}" height="${h}" style="stroke:none"/><path class="wire" d="M${x + w} ${y}H${x}V${y + h}H${x + w}"/>`;
    s += label(ls, x + w / 2, y + h / 2);
  }
  const badges = [];
  model.flows.forEach((f, i) => {
    const a = box.get(f.from), b = box.get(f.to), y1 = slots.get(i + 'a'), y2 = slots.get(i + 'b');
    let x1, x2, d, mx, my;
    if (a.x === b.x) {
      x1 = a.x + a.w; x2 = b.x + b.w;
      const bow = 40 + (i % 4) * 12;
      d = `M${x1} ${y1}C${x1 + bow} ${y1} ${x2 + bow} ${y2} ${x2} ${y2}`; mx = x1 + bow * 0.75; my = (y1 + y2) / 2;
    } else {
      const right = b.x > a.x;
      x1 = right ? a.x + a.w : a.x; x2 = right ? b.x : b.x + b.w;
      const c = (x1 + x2) / 2;
      d = `M${x1} ${y1}C${c} ${y1} ${c} ${y2} ${x2} ${y2}`;
      const t = 0.28 + (i % 3) * 0.2, u = 1 - t;
      mx = u ** 3 * x1 + 3 * u * u * t * c + 3 * u * t * t * c + t ** 3 * x2;
      my = u ** 3 * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y2;
    }
    s += `<path class="wire" marker-end="url(#tip)" d="${d}"/>`;
    badges.push(`<circle class="badge" cx="${mx}" cy="${my}" r="10"/><text class="badge-t" x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`);
  });
  return `<svg class="diagram" viewBox="0 0 860 ${H + 14}" width="860" height="${H + 14}" role="img" aria-label="Your data flow diagram">${defs}${s}${badges.join('')}</svg>`;
}
