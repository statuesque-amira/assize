// Marks trace tables and bug hunts. The learner's page never receives the answers, only what view() returns.
import { testsFor } from '../content/problems.js';
import { inquests } from '../content/inquests.js';
import { WEB, judge } from './judge.js';

export const inquestById = Object.fromEntries(inquests.map(p => [p.id, p]));
export const shown = code => code.split('\n').filter(l => !l.startsWith('//@')).map(l => l.replace(/\s*\/\/!$/, '')).join('\n');
export const faultLines = p => [...p.code.split('\n').flatMap((l, i) => (l.endsWith('//!') ? [i + 1] : [])), ...(p.lines ?? [])];
export const repaired = p => p.fix.reduce((s, [a, b]) => s.replace(a, () => b), shown(p.code));
// The tests compile this version: every hidden //@ line becomes a printf.
export function instrumented(code) {
  let visible = 0;
  return code.split('\n').map(l => { if (!l.startsWith('//@')) { visible++; return l; } const [, f, rest] = l.match(/^\/\/@ "([^"]*)"(.*)$/); return `printf("\\n\\x01${f}\\n"${rest.replace('{line}', visible)});`; }).join('\n');
}
const sorted = list => [...list].sort((a, b) => a.localeCompare(b)); // the first option is the right one, so never send them in order
export function view(p) {
  const { id, kind, topic, title, level, story, task, when, columns, input, output, limits, hints, exegesis, edits } = p;
  return { id, kind, topic, title, level, story, task, when, columns, input, output, limits, hints, exegesis, edits, code: shown(p.code),
    asks: p.asks?.map(a => ({ q: a.q, options: a.options && sorted(a.options) })), why: p.why && sorted(p.why), samples: p.tests && testsFor(p).slice(0, 2) };
}

export const tableOf = p => p.rows.split('\n').map(r => r.split('|'));
const YES = /^(y|yes|true|ya|benar|1)$/, NO = /^(n|no|false|tidak|salah|0)$/;
export function sameCell(got, want) {
  const g = got.trim().toLowerCase(), w = want.toLowerCase();
  if (w === 'yes' || w === 'no') return (w === 'yes' ? YES : NO).test(g);
  return g === w || (g !== '' && /^[-+]?\d+(\.\d+)?$/.test(g) && Number(g) === Number(w));
}
// Lines the learner's rows up with the real ones, so one forgotten row does not spoil all the rows after it.
export function compareTable(rows, want) {
  const mine = rows.map((cells, i) => ({ cells, i })).filter(r => r.cells.some(c => c.trim())), n = mine.length, m = want.length, cols = want[0].length;
  const hits = (a, b) => b.reduce((s, w, c) => s + (sameCell(a.cells[c] ?? '', w) ? 1 : 0), 0);
  const best = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i][j] = Math.max(hits(mine[i], want[j]) + best[i + 1][j + 1], best[i + 1][j], best[i][j + 1]);
  const wrong = {}, extra = [];
  let i = 0, j = 0, paired = 0;
  while (i < n && j < m) {
    if (best[i][j] === hits(mine[i], want[j]) + best[i + 1][j + 1]) { const bad = want[j].flatMap((w, c) => (sameCell(mine[i].cells[c] ?? '', w) ? [] : [c])); if (bad.length) wrong[mine[i].i] = bad; paired++; i++; j++; }
    else if (best[i][j] === best[i + 1][j]) extra.push(mine[i++].i); else j++;
  }
  while (i < n) extra.push(mine[i++].i);
  return { wrong, extra, missing: m - paired, right: best[0][0], percent: Math.floor(100 * best[0][0] / (cols * Math.max(n, m))) };
}
const flat = s => s.trim().replace(/\s+/g, ' ');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function markTrace(p, a) {
  const t = compareTable(a.rows, tableOf(p)), notes = [];
  for (const [r, cs] of Object.entries(t.wrong)) notes.push(`Row ${+r + 1}: look again at ${cs.map(c => `\`${p.columns[c]}\``).join(', ')}.`);
  for (const r of t.extra) notes.push(`Row ${r + 1} never happens at this point.`);
  if (t.missing) notes.push(`${plural(t.missing, 'row')} of the table ${t.missing === 1 ? 'is' : 'are'} missing.`);
  const asks = p.asks.map((q, i) => flat(a.asks[i] ?? '') === flat(q.options ? q.options[0] : q.answer));
  asks.forEach((ok, i) => { if (!ok) notes.push(`${(a.asks[i] ?? '').trim() ? 'Not right' : 'Not answered'}: ${p.asks[i].q}`); });
  const right = asks.filter(Boolean).length, percent = Math.floor(t.percent / 2 + 50 * right / asks.length);
  return { percent, verdict: percent === 100 ? 'AC' : 'WA', summary: `Table ${t.percent}% right, ${right} of ${asks.length} questions right.`, notes, wrong: t.wrong, extra: t.extra, asks };
}

// How many lines were changed, added or removed.
export function changedLines(before, after) {
  const [a, b] = [before, after].map(s => s.split('\n').map(l => l.replace(/\s+/g, '')).filter(Boolean));
  const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  return Math.max(a.length, b.length) - d[0][0];
}
export async function markBug(p, a) {
  const code = shown(p.code), notes = [], changed = changedLines(code, a.code), bad = {};
  const line = faultLines(p).includes(Number(a.line)) && a.line.trim() !== '', why = a.why === p.why[0];
  if (!line) notes.push(a.line.trim() ? `Line ${a.line.trim()} is innocent.` : 'You did not name a line.');
  if (!why) notes.push(a.why ? 'The fault has a different effect.' : 'You did not say what the fault does.');
  if (WEB) { // nothing here can compile the repair, so the two answers carry all the marks
    if (line && why) notes.push('Your repair was not tested. Compare it with the model answer under Exegesis.');
    const percent = (line ? 60 : 0) + (why ? 40 : 0);
    return { percent, verdict: percent === 100 ? 'AC' : 'WA', summary: `Fault ${line ? 'found' : 'not found'}, effect ${why ? 'understood' : 'not understood'}.`, notes };
  }
  let repair = 0, failed;
  if (!changed) notes.push('The program has not been repaired.');
  else {
    const r = await judge(a.code, p, testsFor(p));
    const t = r.results.find(x => x.verdict !== 'AC');
    if (r.verdict === 'AC') { repair = changed <= p.edits ? 50 : 25; if (repair < 50) notes.push(`Your repair works but touches ${changed} lines, and the fault needs ${plural(p.edits, 'line')}. A smaller repair earns full marks.`); }
    else { notes.push(r.verdict === 'CE' ? 'Your repaired program does not compile.' : `Your repaired program still fails ${r.results.filter(x => x.verdict !== 'AC').length} of ${r.results.length} tests.`); if (t) failed = { input: t.stdin, expected: t.expected, actual: t.actual.slice(0, 600), verdict: t.verdict }; else bad.raw = r.raw; }
  }
  const percent = (line ? 30 : 0) + (why ? 20 : 0) + repair;
  return { percent, verdict: percent === 100 ? 'AC' : 'WA', summary: `Fault ${line ? 'found' : 'not found'}, effect ${why ? 'understood' : 'not understood'}, repair ${repair === 50 ? 'complete' : repair ? 'too large' : 'missing or wrong'}.`, notes, failed, ...bad };
}
export const markInquest = (p, a) => (p.kind === 'trace' ? markTrace(p, a) : markBug(p, a));

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
export function cleanInquest(p, v) {
  const list = x => (Array.isArray(x) ? x : []);
  return p.kind === 'trace'
    ? { rows: list(v?.rows).slice(0, 60).map(r => p.columns.map((_, c) => str(list(r)[c], 60))), asks: p.asks.map((_, i) => str(list(v?.asks)[i], 400)) }
    : { line: str(v?.line, 10), why: str(v?.why, 400), code: str(v?.code, 60000) || shown(p.code) };
}
export const blankInquest = (p, a) => (p.kind === 'trace' ? ![...a.rows.flat(), ...a.asks].some(s => s.trim()) : !a.line.trim() && !a.why && !changedLines(shown(p.code), a.code));

export function modelAnswer(p) {
  if (p.kind === 'trace') return { rows: tableOf(p), asks: p.asks.map(q => (q.options ? q.options[0] : q.answer)) };
  return { line: String(faultLines(p)[0]), why: p.why[0], code: repaired(p) };
}
// What the Exegesis tab prints.
export function reference(p) {
  if (p.kind === 'bug') return `Line ${faultLines(p)[0]}. ${p.why[0]}.\n\n${repaired(p)}`;
  const rows = [p.columns, ...tableOf(p)], w = p.columns.map((_, c) => Math.max(...rows.map(r => r[c].length)));
  return [...rows.map(r => r.map((x, c) => x.padEnd(w[c])).join('   ').trimEnd()), ...p.asks.flatMap(q => ['', q.q.replace(/`/g, ''), `→ ${(q.options ? q.options[0] : q.answer).replace(/`/g, '')}`, `  ${q.why.replace(/`/g, '')}`])].join('\n');
}
