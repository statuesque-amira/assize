// Text languages and checks for three UML diagrams: use case, class and activity.
import { norm } from './design.js';
const hit = (patterns, text) => patterns.some(p => new RegExp(p, 'i').test(text));
const rowsOf = text => text.replace(/\r/g, '').split('\n').map((s, i) => ({ s: s.replace(/\/\/.*$/, '').trim(), n: i + 1 })).filter(r => r.s);
const VERBS = /^(mention|bring|implement|supplement|document|sing|ring|comment|question|experiment|list|book|position|fragment)$/i;
export const nounish = s => { const w = s.trim().split(/\s+/)[0]; return !VERBS.test(w) && /(tion|sion|ment|ing|ness|ity|data|history|menu|status)$/i.test(w); };
// Coverage earns the marks and broken rules cost some, but never more than half.
export const grade = (have, total, faults) => Math.max(0, Math.round(100 * have / total - Math.min(50, faults * 6)));

// ---------- use case ----------
export function parseUseCase(text) {
  const nodes = [], links = [], errors = [];
  let system = 'System';
  const find = s => nodes.find(n => norm(n.name) === norm(s));
  const rows = rowsOf(text), rest = [];
  for (const r of rows) {
    const m = r.s.match(/^(SYSTEM|ACTOR|USE\s*CASE)\s+(.+)$/);
    if (!m) { rest.push(r); continue; }
    if (m[1] === 'SYSTEM') { system = m[2]; continue; }
    const names = m[2].split(',').map(x => x.trim()).filter(Boolean);
    for (const name of names) {
      if (find(name)) errors.push({ line: r.n, text: `“${name}” is declared twice.` });
      else nodes.push({ name, kind: m[1] === 'ACTOR' ? 'actor' : 'case', line: r.n });
    }
  }
  for (const { s, n } of rest) {
    const m = s.match(/^(.+?)\s*(--|->|\bINCLUDES?\b|\bEXTENDS?\b|\bIS AN?\b)\s*(.+)$/);
    if (!m) { errors.push({ line: n, text: `I cannot read “${s}”. Declare a part, or join two parts with --, INCLUDES, EXTENDS or IS A.` }); continue; }
    const kind = /^-/.test(m[2]) ? 'link' : /^I.*S A/.test(m[2]) ? 'isa' : m[2].startsWith('INC') ? 'include' : 'extend';
    const a = find(m[1]);
    if (!a) { errors.push({ line: n, text: `“${m[1]}” was never declared. Add an ACTOR or USECASE line for it.` }); continue; }
    for (const name of m[3].split(',').map(x => x.trim()).filter(Boolean)) {
      const b = find(name);
      if (!b) errors.push({ line: n, text: `“${name}” was never declared. Add an ACTOR or USECASE line for it.` });
      else links.push({ a, b, kind, line: n });
    }
  }
  return { system, nodes, links, errors };
}

function hasCycle(edges) {
  const state = new Map();
  const go = v => { if (state.get(v) === 1) return true; if (state.get(v) === 2) return false; state.set(v, 1); const c = edges.filter(e => e.a === v).some(e => go(e.b)); state.set(v, 2); return c; };
  return edges.some(e => go(e.a));
}

export function checkUseCase(text, spec) {
  const m = parseUseCase(text), faults = m.errors.map(e => ({ ...e, rule: 'Syntax' }));
  const add = (rule, line, t) => faults.push({ rule, line, text: t });
  for (const n of m.nodes) {
    if (n.kind === 'actor') {
      if (/^actor\s*\d*$/i.test(n.name)) add('Nameless actor', n.line, 'Every actor needs the name of a role, such as Customer. “Actor” tells the reader nothing.');
      if (/^(the )?(system|database|app|application|website|server)$/i.test(n.name) || norm(n.name) === norm(m.system)) add('System as actor', n.line, `${n.name} is the thing being described, so it cannot stand outside itself as an actor.`);
    } else if (nounish(n.name)) add('Noun for a name', n.line, `“${n.name}” names a thing. A use case is a goal, so begin with a verb, such as “Make Payment”.`);
  }
  for (const l of m.links) {
    const kinds = l.a.kind + l.b.kind;
    if (l.kind === 'link' && kinds === 'actoractor') add('Actor to actor', l.line, 'Actors do not converse in this diagram. If one is a special kind of the other, use IS A.');
    if (l.kind === 'link' && kinds === 'casecase') add('Plain line between use cases', l.line, `Join ${l.a.name} and ${l.b.name} with INCLUDES (always happens) or EXTENDS (sometimes happens).`);
    if ((l.kind === 'include' || l.kind === 'extend') && kinds !== 'casecase') add('Misplaced relation', l.line, `${l.kind === 'include' ? 'Include' : 'Extend'} joins two use cases. Between an actor and a use case, write a plain line with --.`);
    if (l.kind === 'isa' && l.a.kind !== l.b.kind) add('Misplaced relation', l.line, 'IS A joins two actors or two use cases, never a mixture.');
  }
  if (hasCycle(m.links.filter(l => l.kind === 'include'))) add('Circular include', null, 'These use cases include one another in a circle, so none of them could ever finish.');
  const reach = new Set(m.nodes.filter(n => n.kind === 'actor'));
  for (let grew = true; grew;) { grew = false; for (const l of m.links) if (reach.has(l.a) !== reach.has(l.b)) { reach.add(l.a); reach.add(l.b); grew = true; } }
  for (const n of m.nodes) {
    if (!m.links.some(l => l.a === n || l.b === n)) add('Orphan', n.line, `${n.name} is connected to nothing.`);
    else if (!reach.has(n)) add('Unreachable', n.line, `No actor can reach ${n.name}, not even through another use case.`);
  }
  const missing = [];
  let have = 0, total = 0;
  const match = (c, kind) => m.nodes.filter(n => n.kind === kind && hit(c.match, norm(n.name)));
  for (const [kind, key] of [['actor', 'actors'], ['case', 'cases']]) for (const c of spec[key]) { total++; if (match(c, kind).length) have++; else missing.push({ kind: kind === 'case' ? 'use case' : 'actor', clue: c.clue, answer: c.name }); }
  const by = name => { const a = spec.actors.find(x => x.name === name); return a ? match(a, 'actor') : match(spec.cases.find(x => x.name === name), 'case'); };
  // A specialised actor inherits the links of the general one.
  const family = x => { const s = new Set([x]); for (let g = true; g;) { g = false; for (const l of m.links) if (l.kind === 'isa' && s.has(l.a) && !s.has(l.b)) { s.add(l.b); g = true; } } return s; };
  for (const r of spec.relations) {
    total++;
    const A = by(r.a), B = by(r.b);
    if (!A.length || !B.length) continue; // the absent part is already reported
    const joined = (P, Q) => m.links.find(l => l.kind !== 'isa' && P.some(p => family(p).has(l.a)) && Q.some(q => l.b === q));
    const fwd = joined(A, B), back = joined(B, A);
    if (r.kind === 'link' ? (fwd ?? back)?.kind === 'link' : fwd?.kind === r.kind) { have++; continue; }
    if (r.kind === 'link') missing.push({ kind: 'line', clue: `Who takes part in ${B[0].name}? (${r.why})`, answer: `${r.a} -- ${r.b}` });
    else if (back?.kind === r.kind) faults.push({ rule: 'Reversed arrow', line: back.line, text: r.kind === 'include' ? `The arrow should run from ${A[0].name} to ${B[0].name}: the whole points to the part it always needs.` : `The arrow should run from ${A[0].name} to ${B[0].name}: the optional extra points to the use case it adds to.` });
    else missing.push({ kind: r.kind, clue: `How do ${A[0].name} and ${B[0].name} relate? (${r.why})`, answer: `${r.a} ${r.kind === 'include' ? 'INCLUDES' : 'EXTENDS'} ${r.b}` });
  }
  return { model: m, faults, advice: [], missing, score: m.nodes.length ? grade(have, total, faults.length) : 0 };
}

// ---------- class ----------
const MULT = '(?:"\\s*)?(?:\\d+\\.\\.(?:\\d+|\\*)|\\d+|\\*(?!-))(?:\\s*")?';
const REL = new RegExp(`^([A-Za-z_]\\w*)\\s*(${MULT})?\\s*(\\*--|o--|--)\\s*(${MULT})?\\s*([A-Za-z_]\\w*)\\s*(?::\\s*(.*))?$`);
const cleanMult = s => { const t = s?.replace(/["\s]/g, ''); return t === '*' ? '0..*' : t === '1..1' ? '1' : t || null; };

export function parseClass(text) {
  const classes = [], relations = [], errors = [], pending = [];
  let cur = null;
  const find = s => classes.find(c => c.name.toLowerCase() === s.toLowerCase());
  for (const { s, n } of rowsOf(text)) {
    let m;
    if ((m = s.match(/^(ABSTRACT\s+)?CLASS\s+(.+?)\s*\{?$/i))) {
      if (find(m[2])) errors.push({ line: n, text: `“${m[2]}” is declared twice.` });
      cur = { name: m[2], abstract: !!m[1], attrs: [], methods: [], line: n };
      classes.push(cur);
    } else if (/^(END\s*CLASS|\})$/i.test(s)) cur = null;
    else if ((m = s.match(/^([A-Za-z_]\w*)\s+EXTENDS\s+([A-Za-z_]\w*)$/i))) { cur = null; pending.push({ a: m[1], b: m[2], kind: 'isa', line: n }); }
    else if ((m = s.match(REL))) { cur = null; pending.push({ a: m[1], b: m[5], ma: cleanMult(m[2]), mb: cleanMult(m[4]), kind: { '--': 'assoc', 'o--': 'aggregate', '*--': 'compose' }[m[3]], label: (m[6] ?? '').trim(), line: n }); }
    else if (cur && (m = s.match(/^([-+#~])?\s*([A-Za-z_]\w*)\s*(\([^)]*\))?\s*(?::\s*(.+))?$/))) {
      const item = { vis: m[1] ?? null, name: m[2], type: m[4]?.trim() ?? null, args: m[3], line: n, owner: cur };
      (m[3] ? cur.methods : cur.attrs).push(item);
    } else errors.push({ line: n, text: cur ? `I cannot read “${s}” inside ${cur.name}. Write a member as: - price: float or + pay(): bool` : `I cannot read “${s}”. Begin with CLASS, or join two classes as: Customer 1 -- 0..* Order : places` });
  }
  for (const r of pending) {
    const a = find(r.a), b = find(r.b);
    if (!a || !b) errors.push({ line: r.line, text: `“${!a ? r.a : r.b}” was never declared. Add a CLASS line for it.` });
    else relations.push({ ...r, a, b });
  }
  return { classes, relations, errors };
}

export function checkClass(text, spec) {
  const m = parseClass(text), faults = m.errors.map(e => ({ ...e, rule: 'Syntax' })), advice = [];
  const add = (rule, line, t) => faults.push({ rule, line, text: t });
  for (const c of m.classes) {
    if (/\s/.test(c.name) || !/^[A-Z][A-Za-z0-9]*$/.test(c.name)) add('Class name', c.line, `Write “${c.name}” as one capitalised noun, such as MedicalRecord.`);
    else if (/[^s]s$/.test(c.name) && !/(us|is|ss|News|Series)$/.test(c.name)) add('Plural name', c.line, `“${c.name}” is plural. A class describes a single specimen, so drop the s.`);
    if (/^Data[A-Z]/.test(c.name)) add('Store as class', c.line, `“${c.name}” is the name of a data store in a DFD. The class is the thing itself: ${c.name.slice(4)}.`);
    if (!m.relations.some(r => r.a === c || r.b === c)) add('Orphan', c.line, `${c.name} is related to nothing.`);
    if (!c.attrs.length && !m.relations.some(r => r.kind === 'isa' && r.a === c)) add('Empty class', c.line, `${c.name} has no attributes. What does it know?`);
    if (c.attrs.length && !c.methods.length) advice.push({ line: c.line, text: `${c.name} has no operations. What can it do?` });
    for (const x of [...c.attrs, ...c.methods]) if (!x.vis) add('No visibility', x.line, `Put - (private) or + (public) before ${x.name}.`);
    for (const x of c.attrs) {
      if (!x.type) add('No type', x.line, `Give ${x.name} a type, such as ${x.name}: int.`);
      if (x.vis === '+') add('Exposed attribute', x.line, `${c.name}.${x.name} is public. Attributes are normally private (-), and operations are public (+).`);
      const other = m.relations.map(r => (r.a === c ? r.b : r.b === c ? r.a : null)).find(o => o && o !== c && norm(x.name).replace(/ /g, '') === o.name.toLowerCase() + 'id');
      if (other) advice.push({ line: x.line, text: `${x.name} repeats what the line to ${other.name} already says. Foreign keys belong in an ERD, though some lecturers accept them here.` });
    }
  }
  for (const r of m.relations) {
    if (r.kind === 'isa') continue;
    if (!r.ma || !r.mb) add('No multiplicity', r.line, `Write how many at both ends, such as ${r.a.name} 1 -- 0..* ${r.b.name}.`);
    if (r.kind === 'compose' && r.ma && !/^(0\.\.)?1$/.test(r.ma)) add('Shared part', r.line, `With composition a part has one owner only, so the ${r.a.name} end must be 1.`);
    if (!r.label && r.kind === 'assoc') advice.push({ line: r.line, text: `Name the line between ${r.a.name} and ${r.b.name} with a verb, such as “: places”.` });
  }
  if (hasCycle(m.relations.filter(r => r.kind === 'isa'))) add('Circular inheritance', null, 'A class cannot be its own ancestor.');
  const missing = [];
  let have = 0, total = 0;
  const pick = new Map(), taken = new Set();
  for (const pass of [0, 1]) for (const c of spec.classes) {
    if (pick.has(c.name)) continue;
    const f = m.classes.find(x => !taken.has(x) && (pass ? hit(c.match, norm(x.name)) : norm(x.name) === norm(c.name)));
    if (f) { pick.set(c.name, f); taken.add(f); }
  }
  const parents = c => { const out = [c]; for (const x of out) for (const r of m.relations) if (r.kind === 'isa' && r.a === x && !out.includes(r.b)) out.push(r.b); return out; };
  for (const c of spec.classes) {
    const f = pick.get(c.name);
    total += 2;
    if (!f) { missing.push({ kind: 'class', clue: c.clue, answer: c.name }); continue; }
    have++;
    const own = parents(f).flatMap(x => x.attrs), lacks = c.attrs.filter(a => !own.some(x => hit(a.match, norm(x.name))));
    have += 1 - lacks.length / c.attrs.length;
    if (lacks.length) missing.push({ kind: `attribute of ${f.name}`, clue: lacks.map(a => a.clue).join(' '), answer: lacks.map(a => a.name).join(', ') });
  }
  for (const r of spec.relations) {
    total++;
    const a = pick.get(r.a), b = pick.get(r.b);
    if (!a || !b) continue;
    const A = parents(a), B = parents(b);
    const f = m.relations.find(x => x.kind !== 'isa' && ((A.includes(x.a) && B.includes(x.b)) || (A.includes(x.b) && B.includes(x.a))));
    if (!f) { missing.push({ kind: 'relation', clue: `How do ${a.name} and ${b.name} relate? (${r.why})`, answer: `${r.a} ${r.ma[0]} -- ${r.mb[0]} ${r.b}` }); continue; }
    have += 0.5;
    const straight = A.includes(f.a), ma = straight ? f.ma : f.mb, mb = straight ? f.mb : f.ma;
    if (r.ma.includes(ma) && r.mb.includes(mb)) have += 0.5;
    else if (ma && mb) missing.push({ kind: 'multiplicity', clue: `Reconsider the numbers between ${a.name} and ${b.name}. (${r.why})`, answer: `${r.a} ${r.ma[0]} -- ${r.mb[0]} ${r.b}` });
  }
  return { model: m, faults, advice, missing, score: m.classes.length ? grade(have, total, faults.length) : 0 };
}

// ---------- activity ----------
export function parseActivity(text) {
  const rows = rowsOf(text), errors = [], lanes = [];
  let p = 0, lane = null, last = null;
  const useLane = s => { const f = lanes.find(l => norm(l) === norm(s)); if (f) return f; lanes.push(s.trim()); return s.trim(); };
  const CLOSE = /^(ELSE|END\s*IF|END\s*WHILE|UNTIL\b.*|AND|END\s*FORK)$/;
  const bare = s => { const m = s.match(/^([^:]+):\s*((?:IF|WHILE|UNTIL)\b.*)$/); return m ? { lane: m[1], s: m[2] } : { s }; };
  const need = (body, re, what, n) => { if (p < rows.length && re.test(bare(rows[p].s).s)) return rows[p++]; errors.push({ line: n, text: `This block is never closed. Add ${what}.` }); return null; };
  function block() {
    const out = [];
    while (p < rows.length && !CLOSE.test(bare(rows[p].s).s)) {
      const { n } = rows[p], b = bare(rows[p].s), s = b.s;
      if (b.lane) lane = useLane(b.lane);
      p++;
      let m;
      if (/^START$/.test(s)) out.push({ k: 'start', n });
      else if (/^(END|STOP)$/.test(s)) out.push({ k: 'end', n, lane });
      else if ((m = s.match(/^IF\s+(.+?)(?:\s+THEN)?$/))) {
        const node = { k: 'if', n, text: m[1], lane };
        node.then = block(); node.else = [];
        if (p < rows.length && rows[p].s === 'ELSE') { p++; node.else = block(); }
        need(node, /^END\s*IF$/, 'END IF', n); out.push(node);
      } else if ((m = s.match(/^WHILE\s+(.+?)(?:\s+DO)?$/))) { const node = { k: 'while', n, text: m[1], lane }; node.body = block(); need(node, /^END\s*WHILE$/, 'END WHILE', n); out.push(node); }
      else if (/^REPEAT$/.test(s)) { const node = { k: 'repeat', n }; node.body = block(); const u = need(node, /^UNTIL\b/, 'UNTIL with a condition', n); if (u) { const v = bare(u.s); if (v.lane) lane = useLane(v.lane); node.text = v.s.replace(/^UNTIL\s*/, ''); } else node.text = '?'; node.lane = lane; out.push(node); }
      else if (/^FORK$/.test(s)) { const node = { k: 'fork', n, lane, parts: [block()] }; while (p < rows.length && rows[p].s === 'AND') { p++; node.parts.push(block()); } need(node, /^END\s*FORK$/, 'END FORK', n); out.push(node); }
      else if ((m = s.match(/^([^:]+):\s*(.+)$/))) { lane = useLane(m[1]); last = { k: 'act', n, lane, text: m[2] }; out.push(last); }
      else errors.push({ line: n, text: `I cannot read “${s}”. Write an action as: Who: does something` });
    }
    return out;
  }
  const body = block();
  while (p < rows.length) { errors.push({ line: rows[p].n, text: `“${rows[p].s}” closes nothing: no matching block is open here.` }); p++; body.push(...block()); }
  return { lanes, body, errors };
}

// Flatten the structure into nodes (top to bottom) and arrows.
export function activityGraph(model) {
  const nodes = [], edges = [], loose = [], dead = [];
  const firstLane = (function f(b) { for (const s of b) { if (s.lane) return s.lane; const x = s.body && f(s.body); if (x) return x; } return null; })(model.body) ?? model.lanes[0];
  const put = (kind, lane, text, n, ins) => { const v = { kind, lane: lane ?? firstLane, text, n, row: nodes.length }; nodes.push(v); for (const i of ins) edges.push({ a: i.v, b: v, label: i.label }); return v; };
  const merge = (ins, lane) => (ins.length > 1 ? [{ v: put('merge', lane, '', null, ins) }] : ins);
  function walk(body, ins) {
    for (const s of body) {
      if (s.k !== 'start' && nodes.length && !ins.length) { dead.push(s.n); return []; }
      if (s.k === 'start') ins = [{ v: put('start', firstLane, '', s.n, ins) }];
      else if (s.k === 'end') { put('end', s.lane, '', s.n, ins); ins = []; }
      else if (s.k === 'act') ins = [{ v: put('act', s.lane, s.text, s.n, ins) }];
      else if (s.k === 'if') { const d = put('dec', s.lane, s.text, s.n, ins); ins = merge([...walk(s.then, [{ v: d, label: 'Yes' }]), ...walk(s.else, [{ v: d, label: 'No' }])], s.lane); }
      else if (s.k === 'while') { const m = put('merge', s.lane, '', null, ins), d = put('dec', s.lane, s.text, s.n, [{ v: m }]); for (const o of walk(s.body, [{ v: d, label: 'Yes' }])) edges.push({ a: o.v, b: m, label: o.label }); ins = [{ v: d, label: 'No' }]; }
      else if (s.k === 'repeat') { const m = put('merge', firstOf(s.body) ?? s.lane, '', null, ins), o = walk(s.body, [{ v: m }]); if (!o.length) { ins = []; continue; } const d = put('dec', s.lane, s.text, s.n, o); edges.push({ a: d, b: m, label: 'No' }); ins = [{ v: d, label: 'Yes' }]; }
      else if (s.k === 'fork') { const f = put('bar', s.lane, '', s.n, ins), outs = s.parts.flatMap(b => walk(b, [{ v: f }])); ins = outs.length ? [{ v: put('bar', s.lane, '', null, outs) }] : []; }
    }
    return ins;
  }
  const firstOf = b => b.find(s => s.lane)?.lane;
  loose.push(...walk(model.body, []));
  return { nodes, edges, loose, dead };
}

export function checkActivity(text, spec) {
  const m = parseActivity(text), g = activityGraph(m), faults = m.errors.map(e => ({ ...e, rule: 'Syntax' }));
  const add = (rule, line, t) => faults.push({ rule, line, text: t });
  const all = (b, f) => b.forEach(s => { f(s); for (const x of [s.then, s.else, s.body, ...(s.parts ?? [])]) if (x) all(x, f); });
  if (m.body.length) {
    if (!g.nodes.some(n => n.kind === 'start')) add('No start', null, 'Begin with START, the filled circle. Without it the reader does not know where to enter.');
    else if (g.nodes[0].kind !== 'start') add('Late start', g.nodes.find(n => n.kind === 'start').n, 'START must come before every action.');
    if (!g.nodes.some(n => n.kind === 'end')) add('No end', null, 'Finish with END, the ringed circle.');
    else if (g.loose.length) add('Loose end', g.loose[0].v.n, `One path stops at “${g.loose[0].v.text || 'a branch'}” without reaching END.`);
    if (m.lanes.length < 2 && spec.lanes > 1) add('Single lane', null, 'Everything happens in one lane. Show who does what: give each party its own.');
  }
  for (const n of g.dead) add('Unreachable', n, 'Nothing can reach this line, because every path above it has ended.');
  all(m.body, s => {
    if (s.k === 'act' && nounish(s.text)) add('Noun for an action', s.n, `“${s.text}” names a thing. Begin an action with a verb.`);
    if (s.k === 'if' && !s.then.length && !s.else.length) add('Idle decision', s.n, 'Both answers lead to the same place, so the question is pointless.');
    if (s.k === 'fork' && (s.parts.length < 2 || s.parts.some(b => !b.length))) add('Lonely fork', s.n, 'A fork splits work into at least two simultaneous paths. Separate them with AND.');
  });
  const missing = [];
  let have = 0;
  const acts = g.nodes.filter(n => n.kind === 'act'), decs = g.nodes.filter(n => n.kind === 'dec');
  for (const s of spec.steps) {
    const f = acts.filter(n => hit(s.match, norm(n.text)));
    if (!f.length) missing.push({ kind: 'action', clue: s.clue, answer: `${s.who}: ${s.name}` });
    else if (f.some(n => hit(s.lane, norm(n.lane)))) have++;
    else { have += 0.5; missing.push({ kind: 'lane', clue: `Who really performs “${f[0].text}”?`, answer: s.who }); }
  }
  for (const d of spec.decisions) { if (decs.some(n => hit(d.match, norm(n.text)))) have++; else missing.push({ kind: 'decision', clue: d.clue, answer: d.name }); }
  return { model: m, faults, advice: [], missing, score: m.body.length ? grade(have, spec.steps.length + spec.decisions.length, faults.length) : 0 };
}
