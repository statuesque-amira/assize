// Structure charts: an indented text language, its checks, function headings and the drawing.
import { norm } from './design.js';
import { esc, wrap, label, defs } from './flow.js';
import { nounish, grade } from './uml.js';
const hit = (patterns, text) => patterns.some(p => new RegExp(p, 'i').test(text));

export function parseStructure(text) {
  const roots = [], all = [], errors = [], stack = [];
  text.replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const line = i + 1, body = raw.replace(/\/\/.*$/, ''), s = body.trim();
    if (!s) return;
    const indent = body.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    let m = s.match(/^(UP|DOWN)\b\s*(FLAG\b)?\s*(.*)$/);
    if (m) {
      const owner = [...stack].reverse().find(x => x.indent < indent) ?? stack.at(-1);
      const names = m[3].split(',').map(x => x.trim()).filter(Boolean);
      if (!owner) errors.push({ line, text: 'Write a module first. UP and DOWN belong to the module above them.' });
      else if (!names.length) errors.push({ line, text: `${m[1]} needs the name of what travels, such as ${m[1]} order_id.` });
      else owner.couples.push({ up: m[1] === 'UP', flag: !!m[2], names, line });
      return;
    }
    const node = { indent, line, loop: false, cond: false, common: false, couples: [], kids: [], parent: null };
    let name = s;
    while ((m = name.match(/^(MODULE|LOOP|IF|COMMON)\b\s*(.*)$/))) { if (m[1] === 'LOOP') node.loop = true; if (m[1] === 'IF') node.cond = true; if (m[1] === 'COMMON') node.common = true; name = m[2]; }
    if (!name) { errors.push({ line, text: `“${s}” needs a module name after it.` }); return; }
    node.name = name;
    while (stack.length && stack.at(-1).indent >= indent) stack.pop();
    node.parent = stack.at(-1) ?? null;
    const siblings = node.parent ? node.parent.kids : roots;
    if (siblings.length && siblings[0].indent !== indent) errors.push({ line, text: `“${name}” is not lined up with “${siblings[0].name}”. Modules on the same level need the same indentation.` });
    siblings.push(node); stack.push(node); all.push(node);
  });
  return { roots, all, errors };
}

const spaced = s => norm(s.replace(/\(.*\)/, ''));
const ACTION = /^(get|save|check|send|print|calculate|update|read|write|validate|process|store|show|display|create)\b/;
const FLAGLIKE = /^(is|has|can|was)\b|\b(ok|valid|found|success|eligible|available)$/;

export function checkStructure(text, spec) {
  const m = parseStructure(text), faults = m.errors.map(e => ({ ...e, rule: 'Syntax' })), advice = [];
  const add = (rule, line, t) => faults.push({ rule, line, text: t });
  m.roots.slice(1).forEach(r => add('Two masters', r.line, `“${r.name}” stands beside “${m.roots[0].name}” at the top. A chart has one top module, so indent the others beneath it.`));
  for (const n of m.all) {
    const words = spaced(n.name);
    if (/\?$/.test(n.name) || /^(if|is|are|does|whether|while|for each|repeat|loop)\b/.test(words)) add('Question as module', n.line, `“${n.name}” is a decision or a loop, not a task. Name the task, and mark it with IF or LOOP.`);
    else if (nounish(words)) add('Noun for a name', n.line, `“${n.name}” names a thing. A module does something, so begin with a verb.`);
    if (/\band\b/.test(words)) add('Double duty', n.line, `“${n.name}” promises two tasks. A module manages one task only, so split it.`);
    if (!n.parent) { if (n.couples.length) add('Couple above the top', n.couples[0].line, `Nothing calls ${n.name}, so no data can pass between it and a module above.`); }
    else if (!n.couples.length) add('Silent module', n.line, `${n.name} exchanges nothing with ${n.parent.name}. What does it need (DOWN), or what does it give back (UP)?`);
    if (n.kids.length === 1) {
      if (n.kids[0].kids.length === 1) add('Chain', n.kids[0].line, `${n.name} → ${n.kids[0].name} → ${n.kids[0].kids[0].name} reads like steps in time. A line means “calls”, so place successive steps side by side under one parent.`);
      else advice.push({ line: n.line, text: `${n.name} has a single module beneath it. Splitting a task into one part rarely helps.` });
    }
    if (n.kids.length > 7) advice.push({ line: n.line, text: `${n.name} calls ${n.kids.length} modules directly. Consider grouping some of them.` });
    if (!n.common && m.all.some(o => o !== n && !o.common && o.line < n.line && spaced(o.name) === words)) add('Unmarked repetition', n.line, `“${n.name}” appears more than once. Mark every appearance with COMMON.`);
    if (n.common && m.all.filter(o => spaced(o.name) === words).length === 1) advice.push({ line: n.line, text: `${n.name} is marked COMMON but appears once. Does another module call it too?` });
    const near = n.parent ? [n.parent, ...n.parent.kids.filter(k => k !== n)] : [];
    for (const c of n.couples) for (const x of c.names) {
      const w = norm(x);
      if (ACTION.test(w)) add('Verb on a couple', c.line, `“${x}” is an action. A couple carries data or a flag, so use a noun or a status.`);
      else if (!c.flag && FLAGLIKE.test(w)) add('Flag in disguise', c.line, `“${x}” answers yes or no, so it is a control couple. Write ${c.up ? 'UP' : 'DOWN'} FLAG ${x}.`);
      if (!c.up && n.parent && !near.some(o => o.couples.some(k => k.up === (o !== n.parent) && k.names.some(y => norm(y) === w)))) advice.push({ line: c.line, text: `Where does ${n.parent.name} obtain ${x}? No neighbour sends it UP, unless it is part of a larger record.` });
    }
  }
  const missing = [], found = new Map();
  let have = 0, total = 0;
  for (const s of spec.modules) { found.set(s.name, m.all.filter(n => (s.top ? !n.parent : n.parent) && hit(s.match, spaced(n.name)))); }
  for (const s of spec.modules) {
    total++;
    const mine = found.get(s.name);
    if (mine.length) have++; else missing.push({ kind: s.top ? 'top module' : 'module', clue: s.clue, answer: s.name });
    if (s.under) {
      total++;
      const above = n => { for (let p = n.parent; p; p = p.parent) if (found.get(s.under).includes(p)) return true; return false; };
      if (mine.some(above)) have++; else if (mine.length && found.get(s.under).length) missing.push({ kind: 'level', clue: `Which module should call ${mine[0].name}?`, answer: `under ${s.under}` });
    }
    for (const [mark, why] of Object.entries(s.marks ?? {})) {
      total++;
      if (mine.some(n => n[mark])) have++; else if (mine.length) missing.push({ kind: { loop: 'LOOP', cond: 'IF', common: 'COMMON' }[mark], clue: why, answer: s.name });
    }
    for (const c of s.couples ?? []) {
      total++;
      if (!mine.length) continue;
      const same = mine.flatMap(n => n.couples).filter(k => k.names.some(x => hit(c.match, norm(x))));
      if (same.some(k => k.up === c.up && k.flag === !!c.flag)) have++;
      else if (same.length) { const turned = !same.some(k => k.up === c.up); have += turned ? 0.25 : 0.5; missing.push({ kind: turned ? 'direction' : 'kind of couple', clue: turned ? `Does ${mine[0].name} receive ${same[0].names.join(', ')}, or give it back?` : `Is ${same[0].names.join(', ')} data, or only a signal?`, answer: c.name }); }
      else missing.push({ kind: c.flag ? 'control couple' : 'data couple', clue: `${mine[0].name}: ${c.clue}`, answer: `${c.up ? 'UP' : 'DOWN'} ${c.flag ? 'FLAG ' : ''}${c.name}` });
    }
  }
  return { model: m, faults, advice, missing, score: m.all.length ? grade(have, total, faults.length) : 0 };
}

// Couples become parameters: DOWN is passed by value, a single UP is returned, several UPs are passed by reference.
export function headings(m) {
  const seen = new Set(), out = [];
  for (const n of m.all) {
    const w = spaced(n.name).split(' ').filter(Boolean), name = w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x)).join('');
    if (seen.has(name)) continue;
    seen.add(name);
    const of = up => [...new Set(n.couples.filter(c => c.up === up).flatMap(c => c.names))], ins = of(false), outs = of(true);
    out.push(outs.length === 1 && !ins.includes(outs[0]) ? `${name}(${ins.join(', ')}) returns ${outs[0]}` : `${name}(${[...ins.filter(x => !outs.includes(x)), ...outs.map(x => 'Ref ' + x)].join(', ')})`);
  }
  return out;
}

export function drawStructure(m) {
  if (!m.roots.length) return '';
  const TW = 6.7, ROW = 44, GAP = 18, box = n => { const ls = wrap(n.name, 15); return { ls, w: Math.max(112, Math.max(...ls.map(l => l.length)) * 7.5 + (n.common ? 42 : 24)), h: ls.length * 17 + 20 }; };
  const levels = [];
  function measure(n, d) {
    n.b = box(n);
    n.tags = n.couples.map(c => ({ ...c, ls: wrap(c.names.join(', '), 14) }));
    const side = up => Math.max(0, ...n.tags.filter(c => c.up === up).map(c => Math.max(...c.ls.map(l => l.length)) * TW + 32));
    const lv = levels[d] ??= { rows: 0, h: 0, marks: false };
    lv.rows = Math.max(lv.rows, ...[true, false].map(up => n.tags.filter(c => c.up === up).length)); lv.h = Math.max(lv.h, n.b.h);
    if (n.loop || n.cond) lv.marks = true;
    n.kids.forEach(k => measure(k, d + 1));
    // Pack children level by level, so a module without children may sit above its neighbour's. The parent is centred over the first and last stems.
    const at = [], edge = [];
    for (const k of n.kids) {
      const X = at.length ? Math.max(...k.span.map(([l], i) => (edge[i] === undefined ? -Infinity : edge[i] + GAP - l))) : 0;
      at.push(X); k.span.forEach(([, r], i) => { edge[i] = Math.max(edge[i] ?? -Infinity, X + r); });
    }
    const mid = at.length ? (at[0] + at.at(-1)) / 2 : 0;
    n.off = at.map(a => a - mid);
    // span[i] is the leftmost and rightmost reach, i levels down, measured from this stem.
    n.span = [[-Math.max(n.b.w / 2, side(true)), Math.max(n.b.w / 2, side(false))]];
    n.kids.forEach((k, i) => k.span.forEach(([l, r], j) => { const o = n.span[j + 1] ??= [Infinity, -Infinity]; o[0] = Math.min(o[0], n.off[i] + l); o[1] = Math.max(o[1], n.off[i] + r); }));
    n.L = -Math.min(...n.span.map(q => q[0])); n.R = Math.max(...n.span.map(q => q[1]));
  }
  m.roots.forEach(r => measure(r, 0));
  const top = []; let y = 14;
  levels.forEach((l, d) => { l.stem = d ? 26 + (l.marks ? 30 : 8) + l.rows * ROW : 0; y += l.stem; top[d] = y; y += l.h; });
  let s = '';
  function draw(n, x, d) {
    const { w, h, ls } = n.b, T = top[d], bus = T + levels[d].h + 26;
    if (n.kids.length) {
      const xs = n.off.map(o => x + o), kt = top[d + 1];
      s += `<path class="wire" d="M${x} ${T + h}V${bus}M${xs[0]} ${bus}H${xs.at(-1)}"/>`;
      n.kids.forEach((k, i) => {
        const X = xs[i];
        s += `<path class="wire" d="M${X} ${bus}V${kt}"/>`;
        if (k.cond) { const c = bus + (k.loop ? 32 : 13); s += `<polygon class="n dec" points="${X},${c - 11} ${X + 15},${c} ${X},${c + 11} ${X - 15},${c}"/>`; }
        for (const up of [true, false]) k.tags.filter(c => c.up === up).forEach((c, j) => {
          const cx = X + (up ? -13 : 13), a = kt - 8 - j * ROW, b = a - 30, from = up ? a : b, to = up ? b : a;
          s += `<path class="wire" marker-end="url(#tip)" d="M${cx} ${from}V${to}"/><circle class="${c.flag ? 'tip' : 'n'}" cx="${cx}" cy="${from}" r="4.5" ${c.flag ? '' : 'stroke-width="1.4"'}/>`;
          c.ls.forEach((t, q) => { s += `<text class="couple" x="${cx + (up ? -9 : 9)}" y="${(a + b) / 2 + (q - (c.ls.length - 1) / 2) * 14}" text-anchor="${up ? 'end' : 'start'}" dominant-baseline="central">${esc(t)}</text>`; });
        });
      });
      // Neighbouring LOOP modules repeat together, under one curved arrow.
      for (let i = 0; i < n.kids.length; i++) if (n.kids[i].loop) { let j = i; while (n.kids[j + 1]?.loop) j++; const a = xs[i] - 28, b = xs[j] + 28; s += `<path class="wire" marker-end="url(#tip)" d="M${b} ${bus - 5}C${b} ${bus + 24} ${a} ${bus + 24} ${a} ${bus - 5}"/>`; i = j; }
      n.kids.forEach((k, i) => draw(k, xs[i], d + 1));
    }
    s += `<rect class="n term" x="${x - w / 2}" y="${T}" width="${w}" height="${h}"/>` + (n.common ? `<path class="wire" d="M${x - w / 2 + 9} ${T}v${h}M${x + w / 2 - 9} ${T}v${h}"/>` : '') + label(ls, x, T + h / 2);
  }
  let x = 14;
  for (const r of m.roots) { draw(r, x + r.L, 0); x += r.L + r.R + 40; }
  const W = Math.ceil(x - 26), H = Math.ceil(y + 14);
  return `<svg class="diagram" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:max(100%,${Math.round(W * 0.67)}px);height:auto" role="img" aria-label="Your structure chart">${defs}${s}</svg>`;
}
