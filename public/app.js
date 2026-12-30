import { call, saveOnExit } from './backend.js';
import { parse, run, PseudoError } from './shared/pseudo.js';
import { flowchart, dfdDiagram } from './shared/flow.js';
import { checkUseCase, checkClass, checkActivity } from './shared/uml.js';
import { drawUseCase, drawClass, drawActivity } from './shared/umldraw.js';
import { checkStructure, drawStructure, headings } from './shared/structure.js';
import { KIND_NAMES, clockText, pacing } from './shared/exam.js';
import { checkVariables, checkIpo, checkDfd } from './shared/design.js';

const view = document.getElementById('view'), gloss = document.getElementById('gloss'), toastBox = document.getElementById('toast');
let D, P; // course data, and the learner's progress

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false));
  return el;
}
let toastTimer;
function toast(t) { toastBox.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastBox.textContent = ''; }, 3200); }
const save = (kind, key, value) => { if (value === null) delete P[kind][key]; else P[kind][key] = value; return call('save', { kind, key, value }).catch(e => toast(e.message)); };
const pending = new Map();
function saveSoon(kind, key, value) {
  P[kind][key] = value;
  clearTimeout(pending.get(kind + key)?.timer);
  pending.set(kind + key, { kind, key, value, timer: setTimeout(() => { pending.delete(kind + key); save(kind, key, value); }, 700) });
}
addEventListener('pagehide', () => { for (const { kind, key, value } of pending.values()) saveOnExit('save', { kind, key, value }); });

const basic = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
function rich(s) {
  const codes = [];
  const hide = c => { codes.push(c); return `\u0001${codes.length - 1}\u0002`; };
  let t = esc(s).replace(/`([^`]+)`/g, (_, c) => hide(`<code>${c}</code>`)).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  t = t.replace(/\{\{(\w+)\|([\s\S]*?)\}\}/g, (_, d, x) => `<span class="device">${x}</span><button class="dev-tag" data-dev="${d}">${D.devices[d][0].toLowerCase()}</button>`);
  t = t.replace(/\[\[([A-Za-z -]+)(?:\|([a-z-]+))?\]\]/g, (_, shown, lemma) => `<button class="word" data-word="${(lemma ?? shown).toLowerCase()}">${shown}</button>`);
  return t.replace(/\u0001(\d+)\u0002/g, (_, i) => codes[i]);
}
const prose = s => h('div', { class: 'prose', html: rich(s) });
const plain = s => h('div', { class: 'plain' }, h('b', {}, 'In plain words'), h('div', { html: basic(s) }));

// ---------- word and device cards ----------
function say(text) {
  if (!window.speechSynthesis) return toast('This browser cannot speak.');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = .85; speechSynthesis.speak(u);
}
const example = e => h('p', { class: 'prose', style: 'font-size:1rem', html: basic(e) });
// The Indonesian stays hidden until asked for, so that the English definition is understood first.
// The label itself changes: the button must stay in the page, or the word card would close.
const indonesian = x => {
  const b = h('button', { class: 'link', 'aria-pressed': 'false', onclick: () => { const on = b.ariaPressed !== 'true'; b.ariaPressed = String(on); b.textContent = on ? `Indonesian: ${x.indo}` : 'Show Indonesian'; } }, 'Show Indonesian');
  return h('p', {}, b);
};
let glossFrom;
function closeGloss() { if (!gloss.hidden) { gloss.hidden = true; glossFrom?.focus({ preventScroll: true }); } }
function openGloss(anchor, ...kids) {
  gloss.replaceChildren(...kids, h('button', { class: 'link', onclick: closeGloss }, 'Close'));
  gloss.hidden = false; glossFrom = anchor;
  const r = anchor.getBoundingClientRect(), g = gloss.getBoundingClientRect();
  const below = r.bottom + 8 + g.height < innerHeight || r.top < g.height + 8;
  gloss.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - g.width - 12)) + scrollX + 'px';
  gloss.style.top = (below ? r.bottom + 8 : r.top - g.height - 8) + scrollY + 'px';
  gloss.querySelector('button').focus({ preventScroll: true });
}
const keep = w => save('words', w, { box: 0, due: Date.now(), added: Date.now() });
document.addEventListener('click', e => {
  const w = e.target.closest('[data-word]'), d = e.target.closest('[data-dev]');
  if (w) {
    const x = D.lexicon[w.dataset.word], btn = h('button', { class: 'main' });
    const paint = () => { btn.textContent = P.words[x.word] ? 'In your lexicon' : 'Add to lexicon'; btn.disabled = !!P.words[x.word]; };
    btn.onclick = () => { keep(x.word); paint(); toast(`“${x.word}” added.`); };
    paint();
    openGloss(w, h('h3', {}, x.word), h('p', { class: 'soft' }, x.pos), h('p', {}, x.def), example(x.example), h('div', { class: 'row' }, btn, h('button', { onclick: () => say(x.word) }, 'Hear it')), indonesian(x));
  } else if (d) {
    const [name, def, eg] = D.devices[d.dataset.dev];
    openGloss(d, h('h3', {}, name), h('p', {}, def), h('p', { class: 'prose' }, eg));
  } else if (!e.target.closest('#gloss')) gloss.hidden = true;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGloss(); });

// ---------- editor ----------
const C_WORDS = /\b(auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|int|long|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|while|NULL|FILE)\b/;
const P_WORDS = /\b(BEGIN|START|END|STOP|READ|INPUT|PRINT|OUTPUT|DISPLAY|SET|IF|THEN|ELSE|WHILE|DO|FOR|TO|STEP|NEXT|REPEAT|UNTIL|FUNCTION|RETURN|CALL|AND|OR|NOT|MOD|DIV|TRUE|FALSE)\b/;
const D_WORDS = /\b(ENTITY|PROCESS|STORE)\b|->|→/;
const U_WORDS = /\b(SYSTEM|ACTOR|USECASE|USE CASE|INCLUDES?|EXTENDS?|IS AN?|ABSTRACT|CLASS|START|END|STOP|IF|THEN|ELSE|WHILE|DO|REPEAT|UNTIL|FORK|AND|LOOP|COMMON|MODULE|UP|DOWN|FLAG)\b/;
function paintCode(src, lang) {
  const kw = { c: C_WORDS, pseudo: P_WORDS, dfd: D_WORDS, uml: U_WORDS }[lang];
  const re = new RegExp(`(${lang === 'c' ? '\\/\\*[\\s\\S]*?(?:\\*\\/|$)|' : ''}\\/\\/[^\\n]*)|(${lang === 'dfd' || lang === 'uml' ? '(?!)' : `"(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?`})|(${kw.source})|\\b(\\d+(?:\\.\\d+)?)\\b`, lang === 'c' || lang === 'uml' ? 'g' : 'gi');
  let out = '', at = 0;
  for (const m of src.matchAll(re)) {
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n1';
    out += esc(src.slice(at, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(src.slice(at)) + '\n ';
}
const termBar = file => h('div', { class: 'term-bar', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), 'you@assize:~/' + file);
function editor({ value, lang, label, onchange, onsubmit }) {
  const area = h('textarea', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': label + '. Press Escape, then Tab, to leave the editor.' });
  const ink = h('pre', { class: 'ink', 'aria-hidden': 'true' }), nums = h('div', { class: 'nums', 'aria-hidden': 'true' });
  let marked = new Set(), free = false;
  const sync = () => { ink.scrollTop = nums.scrollTop = area.scrollTop; ink.scrollLeft = area.scrollLeft; };
  const paint = () => {
    ink.innerHTML = paintCode(area.value, lang);
    nums.innerHTML = area.value.split('\n').map((_, i) => (marked.has(i + 1) ? `<b>${i + 1}</b>` : i + 1)).join('\n') + '\n ';
    sync();
  };
  const type = t => document.execCommand('insertText', false, t);
  area.addEventListener('input', () => { marked = new Set(); paint(); onchange?.(area.value); });
  area.addEventListener('scroll', sync);
  area.addEventListener('blur', () => { free = false; });
  area.addEventListener('keydown', e => {
    if (e.key === 'Escape') { free = true; return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onsubmit?.(); return; }
    if (e.key === 'Tab' && !free && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const unit = lang === 'c' ? 4 : 2, start = area.value.lastIndexOf('\n', area.selectionStart - 1) + 1;
      if (e.shiftKey) {
        const n = Math.min(unit, area.value.slice(start).match(/^ */)[0].length), caret = area.selectionStart;
        if (n) { area.setSelectionRange(start, start + n); type(''); area.setSelectionRange(Math.max(start, caret - n), Math.max(start, caret - n)); }
      } else type(' '.repeat(unit));
    } else if (e.key === 'Enter' && !e.shiftKey && lang !== 'dfd') {
      e.preventDefault();
      const before = area.value.slice(area.value.lastIndexOf('\n', area.selectionStart - 1) + 1, area.selectionStart);
      const deeper = lang === 'uml' ? (/(\bTHEN|\bDO|^\s*(ELSE|FORK|AND|REPEAT)|^(ABSTRACT )?CLASS\s.*)\s*$/.test(before) ? '  ' : '') : lang === 'c' ? (/\{\s*$/.test(before) ? '    ' : '') : /(\bTHEN|\bDO|^\s*ELSE|^\s*REPEAT)\s*$|^\s*(FOR|WHILE|FUNCTION)\b/i.test(before) ? '  ' : '';
      type('\n' + before.match(/^\s*/)[0] + deeper);
    }
  });
  area.value = value;
  const el = h('div', { class: 'term' }, termBar({ c: 'main.c', pseudo: 'plan.pseudo', dfd: 'flows.dfd' }[lang] ?? 'diagram.uml'), h('div', { class: 'editor' }, nums, h('div', { class: 'pane' }, ink, area)));
  paint();
  return { el, get: () => area.value, set(v) { area.value = v; paint(); onchange?.(v); }, mark(ls) { marked = new Set(ls); paint(); }, focus: () => area.focus() };
}

function tabs(items, name, first = 0) {
  const panel = h('div', { role: 'tabpanel' }), bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': name });
  const open = i => { [...bar.children].forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; }); panel.replaceChildren(items[i][1]()); };
  items.forEach(([t], i) => bar.append(h('button', { role: 'tab', onclick: () => open(i), onkeydown: e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const j = (i + d + items.length) % items.length; open(j); bar.children[j].focus(); } } }, t)));
  open(first);
  return h('div', {}, bar, panel);
}

// ---------- shared pieces ----------
const LEVELS = ['', 'Gentle', 'Moderate', 'Demanding', 'Formidable'];
const status = id => (P.solved[id] ? h('span', { class: 'pill good' }, 'Solved') : P.conceded[id] ? h('span', { class: 'pill warn' }, 'Conceded') : P.drafts[id] || P.attempts[id] ? h('span', { class: 'pill' }, 'In progress') : h('span', { class: 'pill' }, 'Untried'));
const itemRow = (href, p) => h('a', { class: 'item', href }, h('b', {}, p.title), h('span', { class: 'lv lv' + p.level }, LEVELS[p.level]), status(p.id));
const REPO = 'https://github.com/statuesque-amira/assize';
const needsC = text => h('div', { class: 'panel note' }, h('h3', {}, 'No C compiler here'), h('p', {}, text), h('a', { href: REPO }, 'Get the full version, which compiles and tests C'));
const chips = p => h('div', { class: 'chips' }, h('span', { class: 'chip' }, p.topic), h('span', { class: 'chip lv lv' + p.level }, LEVELS[p.level]));
const byTopic = (all, href) => [...new Set(all.map(p => p.topic))].map(t => h('section', { class: 'group topic' }, h('h2', {}, t), h('div', { class: 'items' }, all.filter(p => p.topic === t).map(p => itemRow(href + p.id, p)))));
const meter = (n, of) => h('div', { class: 'meter', role: 'img', 'aria-label': `${n} of ${of}` }, h('i', { style: `width:${100 * n / of}%` }));

function hintsPane(p) {
  let shown = 0;
  const box = h('div'), btn = h('button', { onclick: () => { shown++; draw(); } });
  const draw = () => { box.replaceChildren(...p.hints.slice(0, shown).map((t, i) => h('div', { class: 'finding' }, h('h3', {}, ['A nudge', 'A push', 'A signpost'][i]), h('p', { html: basic(t) })))); btn.textContent = shown ? 'Reveal the next hint' : 'Reveal a hint'; btn.hidden = shown === 3; };
  draw();
  return h('div', {}, h('p', { class: 'soft' }, 'Three hints, each more explicit than the last.'), box, btn);
}
function exegesisPane(p, onconcede) {
  const box = h('div');
  const draw = ref => {
    const open = P.solved[p.id] || P.conceded[p.id];
    if (!open) {
      box.replaceChildren(h('p', { class: 'prose' }, 'The full explanation opens once you solve the task.'), h('p', { class: 'soft' }, 'If you are truly stuck, you may concede. You will see the explanation and a model answer, and you can still solve it afterwards.'),
        h('button', { onclick: async () => { try { const r = await call('concede', { id: p.id }); P.conceded[p.id] = 1; draw(r.ref); onconcede?.(); } catch (e) { toast(e.message); } } }, 'Concede and show the answer'));
    } else {
      const pre = h('pre', {}, ref ?? 'Loading…');
      if (!ref) call('concede', { id: p.id }).then(r => { pre.textContent = r.ref; }, e => { pre.textContent = e.message; });
      box.replaceChildren(prose(p.exegesis.prose), plain(p.exegesis.plain), h('h3', { style: 'margin-top:20px' }, 'A model answer'), pre);
    }
  };
  draw();
  return box;
}
const wide = (...ts) => (ts.some(t => (t ?? '').split('\n').some(l => l.length > 24)) ? 'pair stack' : 'pair');
const samplePair = (t, i) => h('div', {}, h('h3', { style: 'margin-top:14px' }, `Example ${i + 1}`), filesBox(t.files, 'File'), h('div', { class: wide(t.stdin, t.out) }, h('div', {}, h('div', { class: 'cap' }, 'Input'), h('pre', {}, t.stdin?.trim() || '(nothing)')), h('div', {}, h('div', { class: 'cap' }, 'Output'), h('pre', {}, t.out))), filesBox(t.outFiles, 'Afterwards,'));
const filesBox = (files, word) => files && Object.entries(files).map(([n, c]) => (c === null ? h('p', { class: 'soft' }, `${word} ${n} must not exist.`) : h('div', {}, h('div', { class: 'cap' }, `${word} ${n}`), h('pre', {}, c || '(empty)'))));
function specPane(p, samples) {
  const dd = (t, x) => x && [h('dt', {}, t), h('dd', { html: basic(x) })];
  return h('div', {}, prose(p.story), h('h3', { style: 'margin-top:16px' }, 'Your task'), h('p', { html: basic(p.task) }),
    h('dl', { class: 'spec' }, dd('Input', p.input), dd('Output', p.output), dd('Limits', p.limits), p.stipulations && [h('dt', {}, 'Conditions'), p.stipulations.map(s => h('dd', { html: basic(s.text) }))]), samples.map(samplePair));
}
const VERDICT = {
  AC: ['good', 'Acquitted', 'Every test passed.'], WA: ['bad', 'Fallacious', 'Wrong answer: at least one output differs.'], PE: ['warn', 'Dishevelled', 'The content is right, but the spacing is not.'],
  TLE: ['bad', 'Interminable', 'Time limit exceeded.'], RE: ['bad', 'Collapsed', 'The program crashed while running.'], CE: ['bad', 'Unintelligible', 'The code does not compile.'], OLE: ['bad', 'Verbose', 'Far too much output.'], ST: ['warn', 'Disobedient', 'The answers are right, but a condition was broken.'],
};
const verdictBox = (v, extra) => h('div', { class: 'verdict ' + VERDICT[v][0] }, h('h2', {}, VERDICT[v][1]), h('p', {}, extra ?? VERDICT[v][2]));
const findingsBox = fs => fs?.length ? h('section', {}, h('h2', { style: 'margin-top:18px' }, 'Remarks'), fs.map(f => h('div', { class: 'finding' }, h('div', { class: 'row' }, h('h3', {}, f.title), f.line && h('span', { class: 'pill ' + (f.level === 'error' ? 'bad' : 'warn') }, `Line ${f.line}`)), prose(f.prose), h('p', { html: '<b>In plain words:</b> ' + basic(f.plain) })))) : null;

function testimony(results) {
  const detail = h('div'), dots = h('div', { class: 'dots' });
  const show = i => {
    [...dots.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    const r = results[i], long = s => (s.length > 1500 ? s.slice(0, 1500) + '\n…' : s);
    const mark = (text, d) => esc(long(text)).split('\n').map((l, k) => (d && !r.file && k + 1 === d.line ? `<mark>${l || ' '}</mark>` : l)).join('\n');
    detail.replaceChildren(h('div', { class: 'row' }, h('b', {}, VERDICT[r.verdict][2]), r.ms !== undefined && h('span', { class: 'soft' }, `${r.ms} ms`)), h('div', { class: 'cap', style: 'margin-top:8px' }, 'Input'), h('pre', {}, long(r.stdin?.trim() || '(nothing)')), ...(filesBox(r.files, 'File') ?? []),
      h('div', { class: wide(r.expected, r.actual) }, h('div', {}, h('div', { class: 'cap' }, 'Expected'), h('pre', { html: mark(r.expected, r.diff) })), h('div', {}, h('div', { class: 'cap' }, 'Yours'), h('pre', { html: mark(r.actual || '(nothing)', r.diff) }))),
      r.file ? h('p', {}, h('b', {}, `${r.file}, line ${r.diff.line}: `), 'expected ', h('code', {}, r.diff.want ?? '(end of file)'), ', found ', h('code', {}, r.diff.got ?? '(end of file)')) : '');
  };
  results.forEach((r, i) => dots.append(h('button', { class: r.verdict === 'AC' ? 'AC' : 'no', onclick: () => show(i) }, `${i + 1} ${r.verdict === 'AC' ? 'pass' : 'fail'}`)));
  const first = results.findIndex(r => r.verdict !== 'AC');
  show(Math.max(0, first));
  return h('section', {}, h('h2', {}, 'Testimony'), h('p', { class: 'soft' }, `${results.filter(r => r.verdict === 'AC').length} of ${results.length} tests passed`), dots, detail);
}
const next = (all, p, href) => { const i = all.indexOf(p), n = [...all.slice(i + 1), ...all.slice(0, i)].find(q => !P.solved[q.id]); return n && h('a', { class: 'btn', href: href + n.id }, `Next: ${n.title}`); };

// ---------- pages ----------
const pages = {
  home() {
    const s = D.problems.filter(p => P.solved[p.id]).length, t = D.tasks.filter(p => P.solved[p.id]).length, due = dueWords().length;
    const n = D.problems.find(p => !P.solved[p.id]), m = D.tasks.find(p => !P.solved[p.id]);
    const last = P.exams.at(-1), traced = D.inquests.filter(p => P.solved[p.id]).length, trail = D.inquests.find(p => !P.solved[p.id]);
    const cases = D.web ? D.inquests.length : D.problems.length + D.inquests.length, ahead = D.web ? trail && ['#/i/' + trail.id, trail.title] : n && ['#/c/' + n.id, n.title];
    const line = (text, value, cls, rest) => h('div', {}, '> ' + text + ' ', h('span', { class: 'dotline' }, '.'.repeat(26 - text.length) + ' '), h('span', { class: cls }, `[ ${value} ]`), rest ? ' ' + rest : '');
    const card = (level, emoji, name, about, bar, stat, note, link) => h('section', { class: 'panel lv' + level, style: level ? '' : '--c: var(--accent)' }, h('span', { class: 'emoji', 'aria-hidden': 'true' }, emoji), h('h2', {}, name), h('p', { class: 'about' }, about), bar && meter(...bar), h('div', { class: 'stat' }, stat), h('p', {}, note), link);
    return [h('div', { class: 'term' }, termBar(''), h('div', { class: 'screen' }, h('div', { class: 'cmd' }, './assize --status'),
        D.web ? line('loading the web version', 'OK', 'ok', 'saved in this browser') : D.compiler ? line('checking the compiler', 'OK', 'ok', 'gcc') : line('checking the compiler', 'MISSING', 'no'),
        line('words due for review', due, due ? 'ok' : ''), line('last exam score', last ? last.score ?? 'not marked' : 'none', ''),
        ahead ? h('div', {}, '> next case: ', h('a', { href: ahead[0] }, ahead[1])) : h('div', {}, '> next case: none, every one is solved'),
        h('div', { class: 'cmd' }, h('span', { class: 'cursor' })))),
      h('h1', { class: 'hero' }, 'The court is ', h('span', { class: 'hot' }, 'in session')), prose('An *assize* was a court that travelled from town to town. This one stays on your desk. {{antithesis|It is severe towards your code and [[lenient]] towards you.}} Select any dotted word for its meaning.'),
      !D.compiler && !D.web && h('div', { class: 'verdict bad' }, h('h2', {}, 'No compiler found'), h('p', {}, 'Install gcc (MSYS2 ucrt64) and restart Assize. The Atelier and Lexicon still work.')),
      h('div', { class: 'home' },
        card(1, '📜', 'Docket', D.web ? 'Trace tables and bug hunts, and C programs to study.' : 'C programs to write, trace and repair.', [s + traced, cases], `${s + traced} of ${cases}`, D.web ? 'traces and bugs solved' : `${s} programs, ${traced} traces and bugs`, h('a', { class: 'btn main', href: ahead ? ahead[0] : '#/docket' }, ahead ? ahead[1] : 'All solved. Review')),
        card(2, '📐', 'Atelier', 'Pseudocode that runs, live flowcharts, and three case studies.', [t, D.tasks.length], `${t} of ${D.tasks.length}`, 'pseudocode tasks solved', h('a', { class: 'btn', href: m ? '#/p/' + m.id : '#/atelier' }, m ? m.title : 'Open the case studies')),
        card(3, '📖', 'Lexicon', 'Words you keep return for review at widening intervals.', [Object.values(P.words).filter(w => w.box >= 4).length, Object.keys(D.lexicon).length], `${Object.keys(P.words).length} kept`, `${Object.keys(D.lexicon).length} words to learn`, h('a', { class: 'btn', href: due ? '#/quiz' : '#/lexicon' }, due ? `Review ${due} word${due > 1 ? 's' : ''}` : 'Browse words')),
        card(0, '⚖️', 'Tribunal', D.web ? 'A timed mock exam on program design, with a full report.' : 'Timed mock exams in four shapes, each with a full report.', null, P.exams.length, P.exam ? 'an exam is in session' : P.exams.length === 1 ? 'exam sat' : 'exams sat', h('a', { class: 'btn', href: '#/exam' }, P.exam ? 'Return to the exam' : 'Choose a paper')))];
  },
  docket: () => [h('h1', {}, 'Docket'), h('p', { class: 'lede' }, 'A docket is the list of cases awaiting judgement. Yours begins with reading other people’s programs, then moves on to writing your own.'), h('h2', { style: 'margin-bottom:4px' }, 'Inquests'), h('p', { class: 'soft' }, 'An inquest is an official search for the cause of a death. Here you follow a program line by line, or find what is killing it.'), byTopic(D.inquests, '#/i/'), h('h2', { style: 'margin:34px 0 4px' }, 'Programs to write'), h('p', { class: 'soft' }, 'From simple arithmetic to deleting records from a file.' + (D.web ? ' Only the full version can compile and test them. Here you can read each case, write your program, and compare it with a model answer.' : '')), byTopic(D.problems, '#/c/')],
  atelier: () => [h('h1', {}, 'Atelier'), h('p', { class: 'lede' }, 'An atelier is an artist’s workshop. Here you design before you build.'),
    h('section', { class: 'group' }, h('h2', {}, 'Case studies'), h('p', { class: 'soft' }, 'Seven views of each system: variables, IPO charts, a structure chart, a Level 0 DFD and three UML diagrams.'), h('div', { class: 'items' }, D.cases.map(c => { const best = ['variables', 'ipo', 'structure', 'dfd', 'usecase', 'class', 'activity'].map(k => P.studio[`${c.id}:${k}`]?.best).filter(x => x !== undefined); return h('a', { class: 'item', href: '#/case/' + c.id }, h('span', {}, h('b', {}, c.title), h('br'), h('span', { class: 'soft' }, c.source)), h('span', { class: 'lv lv' + c.level }, LEVELS[c.level]), h('span', { class: 'pill' }, best.length ? `${best.length} of 7 checked` : 'Untried')); }))),
    h('section', { class: 'group' }, h('h2', {}, 'The discerning eye'), h('p', { class: 'soft' }, 'A short drill on the symbols and distinctions that are easiest to confuse.'), h('div', { class: 'items' }, h('a', { class: 'item', href: '#/drill' }, h('b', {}, `${D.diagrams.drill.length} questions on structure charts and UML`), h('span', { class: 'lv lv2' }, 'Moderate'), h('span', { class: 'pill' }, P.studio['uml:drill'] ? `Best: ${P.studio['uml:drill'].best} of ${P.studio['uml:drill'].total ?? 16}` : 'Untried')))),
    h('h2', { style: 'margin:30px 0 4px' }, 'Pseudocode and flowcharts'), h('p', { class: 'soft' }, 'Write pseudocode. It becomes a flowchart as you type, and it is tested like real code.'), byTopic(D.tasks, '#/p/'), h('section', { class: 'panel' }, h('h2', {}, 'The dialect'), dialect())],
  c(id) {
    const p = D.problems.find(x => x.id === id); if (!p) return pages.lost();
    const out = h('div', { 'aria-live': 'polite' }), stdin = h('textarea', { class: 'box', rows: 4, id: 'stdin', value: p.samples[0].stdin ?? '' });
    let busy = false;
    const act = async (btn, label, fn) => {
      if (busy) return; busy = true; go.disabled = trial.disabled = true; btn.textContent = label;
      try { await fn(); } catch (e) { out.replaceChildren(h('p', { class: 'verdict bad' }, e.message)); }
      busy = false; go.disabled = trial.disabled = false; go.textContent = 'Submit for judgement'; trial.textContent = 'Run with my input';
    };
    const marks = r => ed.mark((r.findings ?? []).map(f => f.line).filter(Boolean));
    const submit = () => act(go, 'Deliberating…', async () => {
      const r = await call('judge', { id, source: ed.get() });
      P.attempts[id] = (P.attempts[id] ?? 0) + 1; if (r.verdict === 'AC') P.solved[id] ??= 1;
      marks(r);
      out.replaceChildren(verdictBox(r.verdict, r.verdict === 'ST' ? r.breaches.join(' ').replace(/`/g, '') : undefined), ...[r.verdict === 'AC' && h('div', { class: 'row' }, h('span', {}, 'The Exegesis tab is now open.'), next(D.problems, p, '#/c/')), findingsBox(r.findings), r.verdict === 'CE' ? h('details', {}, h('summary', {}, 'The compiler, verbatim'), h('pre', {}, r.raw)) : testimony(r.results)].filter(Boolean));
      if (r.verdict === 'AC') rebuild();
    });
    const tryRun = () => act(trial, 'Running…', async () => {
      const r = await call('run', { id, source: ed.get(), stdin: stdin.value });
      marks(r);
      out.replaceChildren(...(r.verdict === 'CE' ? [verdictBox('CE'), findingsBox(r.findings) ?? '', h('details', {}, h('summary', {}, 'The compiler, verbatim'), h('pre', {}, r.raw))] : [h('h2', {}, 'Output'), r.timedOut ? h('p', {}, 'Stopped after 5 seconds. It may be waiting for more input.') : '', h('pre', {}, r.stdout || '(nothing)'), findingsBox(r.findings) ?? '']));
    });
    const ed = editor({ value: P.drafts[id] ?? p.starter, lang: 'c', label: 'C code', onchange: v => saveSoon('drafts', id, v), onsubmit: D.web ? undefined : submit });
    const go = h('button', { class: 'main', onclick: submit, title: 'Ctrl+Enter' }, 'Submit for judgement'), trial = h('button', { onclick: tryRun }, 'Run with my input');
    const left = h('div', { class: 'panel' });
    const rebuild = () => left.replaceChildren(tabs([['The case', () => specPane(p, p.samples)], ['Hints', () => hintsPane(p)], ['Exegesis', () => exegesisPane(p)]], 'Problem'));
    rebuild();
    return [h('a', { href: '#/docket' }, 'Docket'), h('h1', {}, p.title), chips(p),
      h('div', { class: 'work' }, left, h('div', {}, ed.el, h('div', { class: 'bar row' }, D.web ? h('button', { onclick: () => navigator.clipboard.writeText(ed.get()).then(() => toast('Copied. Paste it into your own compiler.'), () => toast('This browser did not allow copying.')) }, 'Copy my code') : [go, trial], h('span', { class: 'grow' }), h('button', { class: 'link', onclick: () => { if (confirm('Replace your code with the empty starter?')) ed.set(p.starter); } }, 'Start over')),
        D.web ? needsC('Test your program in your own compiler with the examples, then compare it with the model answer under Exegesis.') : [h('details', {}, h('summary', {}, 'My input'), h('label', { for: 'stdin', class: 'soft', style: 'font-weight:400' }, p.files ? 'Used by “Run with my input”. The files from Example 1 are provided.' : 'Used by “Run with my input”.'), stdin), out]))];
  },
  i(id) {
    const p = D.inquests.find(x => x.id === id); if (!p) return pages.lost();
    const out = h('div', { 'aria-live': 'polite' }), left = h('div', { class: 'panel' }), form = sheet(p, P.drafts[id], v => saveSoon('drafts', id, v));
    const rebuild = () => left.replaceChildren(tabs([['The case', () => inquestCase(p)], ['Hints', () => hintsPane(p)], ['Exegesis', () => exegesisPane(p)]], 'Task'));
    const submit = async () => {
      go.disabled = true; go.textContent = 'Deliberating…';
      try {
        const r = await call('inquire', { id, answer: form.get() }), won = r.verdict === 'AC';
        P.attempts[id] = (P.attempts[id] ?? 0) + 1; if (won) P.solved[id] ??= 1;
        form.mark(r);
        out.replaceChildren(...[scoreBox(r.percent, r.summary), won && h('div', { class: 'row' }, h('span', {}, 'The Exegesis tab is now open.'), next(D.inquests, p, '#/i/')), r.notes.length && h('ul', { class: 'notes' }, r.notes.map(t => h('li', { html: basic(t) }))), r.failed && failedBox(r.failed), r.raw && h('pre', {}, r.raw)].filter(Boolean));
        if (won) rebuild();
        out.scrollIntoView({ block: 'nearest' });
      } catch (e) { out.replaceChildren(h('p', { class: 'verdict bad' }, e.message)); }
      go.disabled = false; go.textContent = 'Submit for judgement';
    };
    const go = h('button', { class: 'main', onclick: submit }, 'Submit for judgement');
    rebuild();
    return [h('a', { href: '#/docket' }, 'Docket'), h('h1', {}, p.title), chips(p), h('div', { class: 'work' }, left, h('div', {}, form.el, h('div', { class: 'bar' }, go), out))];
  },
  p(id) {
    const p = D.tasks.find(x => x.id === id); if (!p) return pages.lost();
    const out = h('div', { 'aria-live': 'polite' }), chart = h('div', { class: 'scroll' }), left = h('div', { class: 'panel' });
    const draw = () => {
      try { const prog = parse(ed.get()); chart.innerHTML = flowchart(prog); ed.mark([]); }
      catch (e) { if (!(e instanceof PseudoError)) throw e; chart.replaceChildren(h('p', { style: 'padding:14px' }, h('b', {}, e.line ? `Line ${e.line}. ` : ''), e.message)); }
    };
    const submit = async () => {
      let prog, broken;
      try { prog = parse(ed.get()); } catch (e) { if (!(e instanceof PseudoError)) throw e; broken = e; }
      const err = e => h('p', {}, h('b', {}, e.line ? `Line ${e.line}. ` : ''), e.message);
      if (broken) { ed.mark([broken.line]); out.replaceChildren(h('div', { class: 'verdict bad' }, h('h2', {}, 'Unintelligible'), err(broken))); return; }
      let crash;
      const results = p.tests.map(t => {
        const base = { stdin: t.stdin, expected: t.out, actual: '' };
        try { const actual = run(prog, t.stdin); return { ...base, actual, verdict: actual === t.out ? 'AC' : 'WA', diff: actual === t.out ? null : { line: Math.max(1, t.out.split('\n').findIndex((l, i) => l !== actual.split('\n')[i]) + 1) } }; }
        catch (e) { if (!(e instanceof PseudoError)) throw e; crash ??= e; return { ...base, actual: `Line ${e.line}: ${e.message}`, verdict: 'RE' }; }
      });
      const right = results.every(r => r.verdict === 'AC'), obeys = !p.mustHave || new RegExp(p.mustHave.re, 'im').test(ed.get()), ok = right && obeys;
      if (crash) ed.mark([crash.line]);
      P.attempts[id] = (P.attempts[id] ?? 0) + 1; if (ok) P.solved[id] ??= 1;
      call('solved', { id, ok }).catch(e => toast(e.message));
      out.replaceChildren(verdictBox(ok ? 'AC' : right ? 'ST' : crash ? 'RE' : 'WA', right && !obeys ? p.mustHave.text : undefined), ok ? h('div', { class: 'row' }, h('span', {}, 'The Exegesis tab is now open.'), next(D.tasks, p, '#/p/')) : '', testimony(results));
      if (ok) rebuild();
    };
    const ed = editor({ value: P.drafts[id] ?? p.starter, lang: 'pseudo', label: 'Pseudocode', onchange: v => { saveSoon('drafts', id, v); draw(); }, onsubmit: submit });
    const rebuild = () => left.replaceChildren(tabs([['The case', () => specPane(p, p.tests.slice(0, 2))], ['Hints', () => hintsPane(p)], ['Dialect', dialect], ['Exegesis', () => exegesisPane(p)]], 'Task'));
    rebuild(); draw();
    return [h('a', { href: '#/atelier' }, 'Atelier'), h('h1', {}, p.title), chips(p),
      h('div', { class: 'work' }, left, h('div', {}, ed.el, h('div', { class: 'bar row' }, h('button', { class: 'main', onclick: submit, title: 'Ctrl+Enter' }, 'Submit for judgement'), h('span', { class: 'grow' }), h('button', { class: 'link', onclick: () => { if (confirm('Replace your work with the empty starter?')) ed.set(p.starter); } }, 'Start over')), out, h('h2', { style: 'margin:18px 0 8px' }, 'Your flowchart'), chart))];
  },
  case(id, part) {
    const c = D.cases.find(x => x.id === id); if (!c) return pages.lost();
    return [h('a', { href: '#/atelier' }, 'Atelier'), h('h1', {}, c.title), h('p', { class: 'soft' }, c.source), h('section', { class: 'panel', style: 'margin:14px 0 22px' }, prose(c.story), h('ul', { class: 'brief' }, c.brief.map(b => h('li', {}, b)))),
      tabs([['1. Variables', () => variablesPane(c)], ['2. Functions and IPO', () => ipoPane(c)], ['3. Structure chart', () => diagramPane(c, 'structure')], ['4. Level 0 DFD', () => dfdPane(c)], ['5. Use case', () => diagramPane(c, 'usecase')], ['6. Class', () => diagramPane(c, 'class')], ['7. Activity', () => diagramPane(c, 'activity')]], 'Design steps', Math.max(0, ['variables', 'ipo', 'structure', 'dfd', 'usecase', 'class', 'activity'].indexOf(part)))];
  },
  lexicon() {
    const box = h('div', { class: 'items' }), due = dueWords().length;
    const search = h('input', { type: 'search', placeholder: 'Search in English or Indonesian', 'aria-label': 'Search words', style: 'max-width:340px' }), only = h('input', { type: 'checkbox', style: 'width:auto' });
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      const ws = Object.values(D.lexicon).filter(w => (!only.checked || P.words[w.word]) && (!q || (w.word + ' ' + w.indo + ' ' + w.def).toLowerCase().includes(q)));
      box.replaceChildren(...(ws.length ? ws.map(w => { const k = P.words[w.word]; return h('div', { class: 'lex' }, h('span', {}, h('button', { class: 'word', 'data-word': w.word, style: 'font:700 1.05rem var(--ui)' }, w.word)), h('span', {}, w.def), h('span', { class: 'soft', html: basic(w.example) }), k ? h('span', { class: 'pill ' + (k.box >= 4 ? 'good' : '') }, k.box >= 4 ? 'Mastered' : `Stage ${k.box + 1} of 5`) : h('button', { onclick: () => { keep(w.word); draw(); } }, 'Keep')); }) : [h('p', { style: 'padding:18px;margin:0' }, only.checked ? 'You have not kept any matching words yet. Select a dotted word anywhere and add it.' : 'No word matches.')]));
    };
    search.oninput = only.onchange = draw; draw();
    return [h('h1', {}, 'Lexicon'), h('p', { class: 'lede' }, 'A lexicon is the stock of words a person commands. Every word here appears somewhere in the app. Read the definition and the example first; select a word if you still want its Indonesian.'), h('div', { class: 'row', style: 'margin-bottom:18px' }, due ? h('a', { class: 'btn main', href: '#/quiz' }, `Review ${due} due`) : h('button', { onclick: async () => { const pick = shuffle(Object.keys(D.lexicon).filter(w => !P.words[w])).slice(0, 5); if (!pick.length) return toast('You have kept every word. Come back when some are due.'); await Promise.all(pick.map(keep)); location.hash = '#/quiz'; } }, 'Learn five new words'), search, h('label', { class: 'row', style: 'font-weight:400' }, only, 'Only my words')), box];
  },
  quiz() {
    const box = h('div', { class: 'panel quiz' }), queue = shuffle(dueWords()).slice(0, 15), total = queue.length;
    let right = 0;
    const ask = () => {
      const word = queue.shift();
      if (!word) { box.replaceChildren(h('h2', {}, total ? 'Adjourned' : 'Nothing is due'), h('p', {}, total ? `${right} of ${total} correct. Missed words return tomorrow at the latest; the rest wait longer.` : 'Keep some words first, or return when they are due.'), h('a', { class: 'btn', href: '#/lexicon' }, 'Back to the Lexicon')); return; }
      const w = D.lexicon[word], k = P.words[word], cloze = k.box % 2 === 1 || k.box === 0;
      const same = Object.values(D.lexicon).filter(x => x.word !== word && x.pos === w.pos);
      const options = shuffle([w, ...shuffle(same.length >= 3 ? same : Object.values(D.lexicon).filter(x => x.word !== word)).slice(0, 3)]);
      const foot = h('div', { 'aria-live': 'polite' }), choices = h('div', { class: 'choices' });
      options.forEach(o => choices.append(h('button', { onclick: e => {
        const ok = o === w; if (ok) right++;
        [...choices.children].forEach((b, i) => { b.disabled = true; if (options[i] === w) b.className = 'right'; }); if (!ok) e.target.className = 'wrong';
        const nb = ok ? Math.min(5, k.box + 1) : 0;
        save('words', word, { ...k, box: nb, due: Date.now() + [1, 1, 3, 7, 16, 35][nb] * 864e5 });
        const go = h('button', { class: 'main', onclick: ask }, queue.length ? 'Next word' : 'Finish');
        foot.replaceChildren(h('p', { style: 'margin-top:16px' }, h('b', {}, w.word), `: ${w.def}`), example(w.example), indonesian(w), h('div', { class: 'row' }, go, h('button', { onclick: () => say(w.word) }, 'Hear it'))); go.focus();
      } }, cloze ? o.word : o.def)));
      box.replaceChildren(h('p', { class: 'soft' }, `${total - queue.length} of ${total}`), h('p', {}, cloze ? 'Which word completes the sentence?' : 'What does this word mean?'), h('p', { class: 'q' }, cloze ? w.example.replace(/\*[^*]+\*/, '_______') : w.word), choices, foot);
    };
    ask();
    return [h('h1', {}, 'Review'), box];
  },
  drill() {
    const box = h('div', { class: 'panel quiz' }), queue = shuffle(D.diagrams.drill), total = queue.length;
    let right = 0;
    const ask = () => {
      const x = queue.shift();
      if (!x) {
        const old = P.studio['uml:drill'], best = Math.max(right, old?.total === total ? old.best : 0);
        save('studio', 'uml:drill', { best, total });
        box.replaceChildren(h('h2', {}, `${right} of ${total}`), h('p', {}, right === total ? 'Flawless.' : 'Try again when the explanations have settled.'), h('div', { class: 'row' }, h('button', { class: 'main', onclick: route }, 'Once more'), h('a', { class: 'btn', href: '#/atelier' }, 'Back to the Atelier')));
        return;
      }
      const opts = shuffle(x.options), foot = h('div', { 'aria-live': 'polite' }), ch = h('div', { class: 'choices' });
      opts.forEach(o => ch.append(h('button', { onclick: e => {
        const ok = o === x.options[0]; if (ok) right++;
        [...ch.children].forEach((b, i) => { b.disabled = true; if (opts[i] === x.options[0]) b.className = 'right'; }); if (!ok) e.target.className = 'wrong';
        const go = h('button', { class: 'main', onclick: ask }, queue.length ? 'Next question' : 'Finish');
        foot.replaceChildren(h('div', { style: 'margin-top:16px' }, prose(x.why), h('p', { html: '<b>In plain words:</b> ' + basic(x.plain) }), go)); go.focus({ preventScroll: true });
      } }, o)));
      box.replaceChildren(h('p', { class: 'soft' }, `${total - queue.length} of ${total}`), h('p', { class: 'q' }, x.question), ch, foot);
    };
    ask();
    return [h('a', { href: '#/atelier' }, 'Atelier'), h('h1', {}, 'The Discerning Eye'), h('p', { class: 'lede' }, 'To discern is to see a difference that others miss.'), box];
  },
  rhetoric() {
    const found = [];
    const collect = (t, from) => { for (const m of t.matchAll(/\{\{(\w+)\|([\s\S]*?)\}\}/g)) found.push({ d: m[1], text: m[2].replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, '$1'), from }); };
    for (const p of [...D.problems, ...D.tasks, ...D.inquests]) for (const t of [p.story, p.exegesis.prose]) collect(t, p.title);
    for (const x of D.diagrams.drill) collect(x.why, 'The Discerning Eye');
    const quiz = h('div', { class: 'panel quiz' });
    const ask = () => {
      const q = found[Math.floor(Math.random() * found.length)], opts = shuffle([q.d, ...shuffle(Object.keys(D.devices).filter(d => d !== q.d)).slice(0, 3)]), foot = h('div', { 'aria-live': 'polite' }), ch = h('div', { class: 'choices' });
      opts.forEach(o => ch.append(h('button', { onclick: e => { [...ch.children].forEach((b, i) => { b.disabled = true; if (opts[i] === q.d) b.className = 'right'; }); if (o !== q.d) e.target.className = 'wrong'; foot.replaceChildren(h('p', { style: 'margin-top:14px' }, h('b', {}, D.devices[q.d][0] + '. '), D.devices[q.d][1], h('span', { class: 'soft' }, ` From “${q.from}”.`)), h('button', { class: 'main', onclick: ask }, 'Another')); } }, D.devices[o][0])));
      quiz.replaceChildren(h('h2', {}, 'Name the device'), h('p', { class: 'q', html: basic(q.text) }), ch, foot);
    };
    ask();
    return [h('h1', {}, 'Rhetoric'), h('p', { class: 'lede' }, 'Rhetoric is the craft of persuasive language. The shaded phrases across the app each use one of these devices.'), h('div', { class: 'work' }, quiz, h('div', { class: 'panel' }, h('dl', { class: 'spec', style: 'margin:0' }, Object.values(D.devices).map(([n, d, e]) => [h('dt', {}, n), h('dd', {}, d, ' ', h('span', { class: 'soft' }, e))]))))];
  },
  exam: id => (id ? examReport(id) : P.exam ? examRoom() : examLobby()),
  lost: () => [h('h1', {}, 'No such page'), h('a', { class: 'btn', href: '#/' }, 'Return to the start')],
};
const dueWords = () => Object.keys(P.words).filter(w => D.lexicon[w] && P.words[w].due <= Date.now());
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dialect = () => h('div', {}, h('p', {}, 'Keywords may be upper or lower case. Every block needs its closing line.'), h('pre', {}, `READ a, b                // INPUT also works
PRINT "Sum: ", a + b     // OUTPUT, DISPLAY
SET x = 5                // or x ← 5, x <- 5

IF x > 3 AND x <> 4 THEN
  ...
ELSE IF x = 3 THEN
  ...
ELSE
  ...
END IF

WHILE x > 0 DO ... END WHILE   // one per line
FOR i = 1 TO n [STEP 2] ... END FOR
REPEAT ... UNTIL x = 0

FUNCTION area(w, h)
  RETURN w * h
END FUNCTION

7 DIV 2 is 3,  7 MOD 2 is 1,  7 / 2 is 3.5
LENGTH(s), s[0] is the first character, list[i] = 9
ROUND(x, 2), FLOOR, SQRT, ABS, UPPER, LOWER`));

// ---------- case study panes ----------
const scoreBox = (n, text) => h('div', { class: 'verdict ' + (n >= 85 ? 'good' : n >= 50 ? 'warn' : 'bad') }, h('h2', {}, `${n}%`), h('p', {}, text));
const guide = (k, notes = D.studioNotes) => h('details', { style: 'margin-bottom:16px' }, h('summary', {}, 'How to approach this'), h('div', { style: 'margin-top:10px' }, prose(notes[k].prose), plain(notes[k].plain)));
const caveat = () => h('p', { class: 'soft' }, 'Assize recognises answers by their names, in English. Treat the score as a guide, not as your lecturer’s mark.');
// In an exam, room supplies the data and the checks, guides and model answers disappear.
function studio(c, kind, start, room) {
  if (room) return { data: room.data ?? start, save: room.save };
  const key = `${c.id}:${kind}`, s = P.studio[key] ?? { data: start };
  return { data: s.data, save: d => saveSoon('studio', key, { ...P.studio[key], data: d }), scored: n => saveSoon('studio', key, { ...P.studio[key], data: P.studio[key]?.data ?? s.data, best: Math.max(n, P.studio[key]?.best ?? 0) }) };
}
function reveal(label, build) { const box = h('div'); return h('div', { style: 'margin-top:16px' }, h('button', { onclick: e => { e.target.hidden = true; box.replaceChildren(build()); } }, label), box); }

function variablesPane(c, room) {
  const st = studio(c, 'variables', Array.from({ length: 5 }, () => ({ name: '', type: '', kind: 'input' })), room), rows = structuredClone(st.data), out = h('div', { 'aria-live': 'polite' }), body = h('tbody');
  const field = (r, k, label) => h('input', { value: r[k], 'aria-label': label, list: k === 'type' ? 'types' : undefined, spellcheck: 'false', oninput: e => { r[k] = e.target.value; st.save(rows); } });
  const row = r => { const tr = h('tr', {}, h('td', {}, field(r, 'name', 'Variable name')), h('td', {}, field(r, 'type', 'Data type')), h('td', {}, h('select', { 'aria-label': 'Origin', onchange: e => { r.kind = e.target.value; st.save(rows); } }, ['input', 'derived', 'constant'].map(k => h('option', { value: k, selected: r.kind === k }, k)))), h('td', {}, h('button', { class: 'link', 'aria-label': 'Remove row', onclick: () => { rows.splice(rows.indexOf(r), 1); tr.remove(); st.save(rows); } }, 'Remove'))); return tr; };
  rows.forEach(r => body.append(row(r)));
  const check = () => {
    const r = checkVariables(rows, c.variables); st.scored(r.score);
    [...body.children].forEach((tr, i) => tr.classList.toggle('flag', r.notes.some(n => n.row === i)));
    out.replaceChildren(scoreBox(r.score, `${r.found} of ${r.total} expected variables found.`), ...[r.notes.length && h('ul', { class: 'notes' }, r.notes.map(n => h('li', {}, n.text))), r.missing.length && h('div', {}, h('h3', {}, 'Questions your table does not answer yet'), h('ul', { class: 'notes' }, r.missing.slice(0, 8).map(m => h('li', {}, `${m.clue} (${m.kind})`))), r.missing.length > 8 && h('p', { class: 'soft' }, `And ${r.missing.length - 8} more.`)), r.extra.length && h('p', { class: 'soft' }, `Not on my list, which does not make them wrong: ${r.extra.join(', ')}.`), caveat()].filter(Boolean));
  };
  return h('div', { class: 'panel' }, !room && guide('variables'), h('p', {}, 'List the variables and constants. Origin: ', h('b', {}, 'input'), ' is typed or chosen by a user, ', h('b', {}, 'derived'), ' is calculated, generated or stored by the system, ', h('b', {}, 'constant'), ' never changes.'),
    h('datalist', { id: 'types' }, ['int', 'float', 'char', 'char[50]', 'char[11]', 'string', 'date', 'bool'].map(t => h('option', { value: t }))),
    h('table', { class: 'vars' }, h('thead', {}, h('tr', {}, ['Name', 'Data type', 'Origin', ''].map(t => h('th', {}, t)))), body),
    h('div', { class: 'bar row' }, !room && h('button', { class: 'main', onclick: check }, 'Check my table'), h('button', { onclick: () => { const r = { name: '', type: '', kind: 'input' }; rows.push(r); const tr = row(r); body.append(tr); tr.querySelector('input').focus(); st.save(rows); } }, 'Add a row')), out,
    !room && reveal('Show a model table', () => h('div', { style: 'overflow:auto' }, h('table', { class: 'answer' }, h('tr', {}, ['Name', 'Data type', 'Origin', 'Why'].map(t => h('th', {}, t))), c.variables.map(v => h('tr', {}, h('td', {}, h('code', {}, v.name)), h('td', {}, v.typeHint), h('td', {}, v.kind), h('td', {}, v.why)))))));
}

function ipoPane(c, room) {
  const st = studio(c, 'ipo', Array.from({ length: 5 }, () => ({ name: '', input: '', process: '', output: '' })), room), rows = structuredClone(st.data), out = h('div', { 'aria-live': 'polite' });
  const cell = (r, k, label, ph) => { const id = `f${rows.indexOf(r)}${k}`; return h('div', {}, h('label', { for: id }, label), k === 'name' ? h('input', { id, value: r[k], placeholder: ph, spellcheck: 'false', style: 'max-width:340px', oninput: e => { r[k] = e.target.value; st.save(rows); } }) : h('textarea', { id, class: 'box', rows: 5, value: r[k], placeholder: ph, spellcheck: 'false', oninput: e => { r[k] = e.target.value; st.save(rows); } })); };
  const check = () => {
    const r = checkIpo(rows, c.ipo); st.scored(r.score);
    out.replaceChildren(scoreBox(r.score, `${r.results.filter(x => x.fn).length} of ${r.results.length} expected functions found.`), ...r.results.map(x => h('div', { class: 'finding' }, h('div', { class: 'row' }, h('h3', {}, x.fn ?? 'A function is absent'), h('span', { class: 'pill ' + (x.score === 100 ? 'good' : x.fn ? 'warn' : 'bad') }, x.fn ? `${x.score}%` : 'Missing')), x.fn ? x.notes.length ? h('ul', { class: 'notes' }, x.notes.map(n => h('li', {}, n))) : h('p', {}, 'Complete.') : h('p', {}, x.clue))), caveat());
  };
  return h('div', { class: 'panel' }, !room && guide('ipo'), h('p', {}, 'Describe five main functions. Use variable names for input and output, and write one process step per line.'), rows.map((r, i) => h('div', { class: 'fn' }, cell(r, 'name', `Function ${i + 1}`, 'e.g. verbNoun'), h('div', { class: 'three' }, cell(r, 'input', 'Input', ''), cell(r, 'process', 'Process', '1. Check …\n2. Save …'), cell(r, 'output', 'Output', '')))),
    !room && h('div', { class: 'bar' }, h('button', { class: 'main', onclick: check }, 'Check my charts')), out,
    !room && reveal('Show model charts', () => h('div', { style: 'overflow:auto' }, h('table', { class: 'answer' }, h('tr', {}, ['Function', 'Input', 'Process', 'Output'].map(t => h('th', {}, t))), c.ipo.map(f => h('tr', {}, h('td', {}, h('code', {}, f.name)), f.model.map(t => h('td', {}, t))))))));
}

function dfdPane(c, room) {
  const st = studio(c, 'dfd', '// Declare the parts, then the flows between them.\nENTITY \nPROCESS 1 \nSTORE D1 \n\n// From -> To: data that travels\n', room), chart = h('div', { class: 'scroll' }), legend = h('ol', { class: 'notes' }), out = h('div', { 'aria-live': 'polite' });
  const show = (text, box, list) => { const { model } = checkDfd(text, c.dfd); if (!model.nodes.length) { box.replaceChildren(h('p', { style: 'padding:14px;margin:0' }, 'Your diagram will appear here as you declare its parts.')); list.replaceChildren(); return; } box.innerHTML = dfdDiagram(model); list.replaceChildren(...model.flows.map(f => h('li', {}, h('b', {}, `${f.a.name} → ${f.b.name}: `), f.label || '(no label)'))); };
  const check = () => {
    const r = checkDfd(ed.get(), c.dfd); st.scored(r.score); ed.mark(r.faults.map(f => f.line));
    out.replaceChildren(scoreBox(r.score, r.faults.length ? `${r.faults.length} broken rule${r.faults.length > 1 ? 's' : ''}.` : 'No rule is broken.'), h('ul', { class: 'notes' }, r.faults.map(f => h('li', {}, h('b', {}, `${f.rule}, line ${f.line}: `), f.text))), r.missing.length ? h('div', {}, h('h3', {}, 'Parts still absent'), h('ul', { class: 'notes' }, r.missing.map(m => h('li', {}, `${m.clue} (${m.kind})`)))) : '', caveat());
  };
  const ed = editor({ value: st.data, lang: 'dfd', label: 'Data flow diagram description', onchange: v => { st.save(v); show(v, chart, legend); }, onsubmit: room ? undefined : check });
  show(st.data, chart, legend);
  return h('div', { class: 'panel' }, !room && guide('dfd'), h('div', {}, h('div', {}, ed.el, h('p', { class: 'soft', style: 'margin-top:8px' }, 'In a flow you may use a number or a name: ', h('code', {}, 'Customer -> 1: login data')), !room && h('div', { class: 'bar' }, h('button', { class: 'main', onclick: check }, 'Check my diagram')), out),
    h('div', {}, chart, h('p', { class: 'soft', style: 'margin-top:8px' }, 'Numbers keep this drawing readable. In an exam, write each label on its arrow.'), legend)),
    !room && reveal('Show a model diagram', () => { const b = h('div', { class: 'scroll' }), l = h('ol', { class: 'notes' }); show(c.dfd.model, b, l); return h('div', { style: 'margin-top:12px' }, b, l, h('h3', {}, 'As text'), h('pre', { style: 'max-height:none' }, c.dfd.model)); }));
}

const KINDS = { structure: [checkStructure, drawStructure, 'Structure chart'], usecase: [checkUseCase, drawUseCase, 'Use case diagram'], class: [checkClass, drawClass, 'Class diagram'], activity: [checkActivity, drawActivity, 'Activity diagram'] };
function diagramPane(c, kind, room) {
  const spec = D.diagrams.cases[c.id][kind], [examine, sketch, name] = KINDS[kind];
  const st = studio(c, kind, D.diagrams.starters[kind], room), chart = h('div', { class: 'scroll' }), heads = h('div', { style: 'margin-top:12px' }), out = h('div', { 'aria-live': 'polite' });
  const show = (text, box) => {
    const { model } = examine(text, spec), empty = kind === 'structure' ? !model.all.length : kind === 'usecase' ? !model.nodes.length : kind === 'class' ? !model.classes.length : !model.lanes.length;
    if (empty) box.replaceChildren(h('p', { style: 'padding:14px;margin:0' }, 'Your diagram will appear here as you write.')); else box.innerHTML = sketch(model);
    if (box === chart && kind === 'structure') heads.replaceChildren(...(empty ? [] : [h('details', {}, h('summary', {}, 'The function headings this chart implies'), h('p', { class: 'soft', style: 'margin:8px 0' }, 'What goes DOWN becomes a parameter. One UP is returned, and several are passed by reference (Ref).'), h('pre', {}, headings(model).join('\n')))]));
  };
  const check = () => {
    const r = examine(ed.get(), spec); st.scored(r.score); ed.mark(r.faults.map(f => f.line).filter(Boolean));
    const list = (title, items) => items.length ? h('div', {}, h('h3', {}, title), h('ul', { class: 'notes' }, items)) : '';
    out.replaceChildren(scoreBox(r.score, r.faults.length ? `${r.faults.length} broken rule${r.faults.length > 1 ? 's' : ''}.` : 'No rule is broken.'),
      list('Broken rules', r.faults.map(f => h('li', {}, h('b', {}, `${f.rule}${f.line ? `, line ${f.line}` : ''}: `), f.text))),
      list('Questions your diagram does not answer yet', r.missing.map(m => h('li', {}, `${m.clue} (${m.kind})`))),
      list('Advice, without penalty', r.advice.map(a => h('li', {}, a.text))), caveat());
  };
  const ed = editor({ value: st.data, lang: 'uml', label: name + ' description', onchange: v => { st.save(v); show(v, chart); }, onsubmit: room ? undefined : check });
  show(st.data, chart);
  const example = h('div', { class: 'scroll' });
  return h('div', { class: 'panel' }, !room && guide(kind, D.diagrams.notes), h('p', {}, spec.brief),
    h('details', { style: 'margin-bottom:16px', ontoggle: e => { if (e.target.open && !example.firstChild) show(D.diagrams.dialect[kind], example); } }, h('summary', {}, 'How to write it, with an example'), h('p', { class: 'soft', style: 'margin:8px 0' }, 'Keywords are in capitals. Lines beginning with // are comments.'), h('pre', { style: 'max-height:none' }, D.diagrams.dialect[kind]), example),
    ed.el, !room && h('div', { class: 'bar' }, h('button', { class: 'main', onclick: check, title: 'Ctrl+Enter' }, 'Check my diagram')), out, h('div', { style: 'margin-top:12px' }, chart), heads,
    !room && reveal('Show a model diagram', () => { const b = h('div', { class: 'scroll', 'data-model': kind }); show(spec.model, b); return h('div', {}, b, h('p', { class: 'soft', style: 'margin-top:8px' }, 'One good answer among several.'), h('pre', { style: 'max-height:none' }, spec.model)); }));
}

// ---------- trace tables and bug hunts ----------
const listing = code => { const n = code.split('\n').length; return h('div', { class: 'listing term' }, termBar('program.c'), h('div', {}, h('pre', { class: 'nums', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => i + 1).join('\n')), h('pre', { html: paintCode(code, 'c') }))); };
const choice = (name, options, value, set) => h('div', { class: 'radios' }, options.map(o => h('label', {}, h('input', { type: 'radio', name, value: o, checked: o === value, onchange: () => set(o) }), h('span', { html: basic(o) }))));
// The answer sheet. It is used by the practice page and by the exam.
function sheet(p, value, onchange) {
  const a = structuredClone(value ?? (p.kind === 'trace' ? { rows: Array.from({ length: 3 }, () => p.columns.map(() => '')), asks: p.asks.map(() => '') } : { line: '', why: '', code: p.code }));
  const changed = () => onchange(structuredClone(a));
  if (p.kind === 'trace') {
    const body = h('tbody'), cell = (r, c) => body.children[r]?.children[c + 1]?.firstChild;
    const draw = () => body.replaceChildren(...a.rows.map((row, r) => h('tr', {}, h('td', { class: 'soft' }, r + 1), row.map((v, c) => h('td', {}, h('input', { value: v, 'aria-label': `${p.columns[c]}, row ${r + 1}`, autocomplete: 'off', spellcheck: 'false',
      oninput: e => { a.rows[r][c] = e.target.value; e.target.classList.remove('off'); changed(); },
      onkeydown: e => { const d = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); if (e.key === 'Enter' && r === a.rows.length - 1) add(); cell(r + d, e.key === 'Enter' && r === a.rows.length - 2 && !a.rows[r + 1].some(Boolean) ? 0 : c)?.focus(); } }))), h('td', {}, h('button', { class: 'link', 'aria-label': `Remove row ${r + 1}`, onclick: () => { a.rows.splice(r, 1); draw(); changed(); } }, 'Remove')))));
    const add = () => { if (a.rows.length < 60) { a.rows.push(p.columns.map(() => '')); draw(); changed(); } };
    draw();
    const asks = p.asks.map((q, i) => h('div', { class: 'ask' }, h('p', { html: basic(q.q) }), q.options ? choice(`${p.id}-${i}`, q.options, a.asks[i], v => { a.asks[i] = v; changed(); }) : h('input', { value: a.asks[i], 'aria-label': 'Your answer', class: 'mono', style: 'max-width:340px', autocomplete: 'off', spellcheck: 'false', oninput: e => { a.asks[i] = e.target.value; changed(); } })));
    return { get: () => a, el: h('div', {}, h('div', { class: 'panel' }, h('h3', {}, 'The table'), h('p', { html: basic(p.when) }), h('div', { style: 'overflow:auto' }, h('table', { class: 'trace' }, h('thead', {}, h('tr', {}, h('th', {}, 'Row'), p.columns.map(c => h('th', {}, h('code', {}, c))), h('th'))), body)), h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { onclick: () => { add(); cell(a.rows.length - 1, 0)?.focus(); } }, 'Add a row'), h('span', { class: 'soft' }, 'Enter moves down and adds rows.'))), h('div', { class: 'panel', style: 'margin-top:14px' }, h('h3', {}, 'The questions'), asks)),
      mark: r => { body.querySelectorAll('input').forEach(i => i.classList.remove('off')); for (const [row, cs] of Object.entries(r.wrong)) cs.forEach(c => cell(+row, c)?.classList.add('off')); r.extra.forEach(row => p.columns.forEach((_, c) => cell(row, c)?.classList.add('off'))); } };
  }
  const ed = editor({ value: a.code, lang: 'c', label: 'Repaired C code', onchange: v => { a.code = v; changed(); }, onsubmit: D.web ? undefined : () => trial() });
  const stdin = h('textarea', { class: 'box', rows: 3, id: 'stdin', value: p.samples[0].stdin }), out = h('div', { 'aria-live': 'polite' }), btn = h('button', { onclick: () => trial() }, 'Run with my input');
  const trial = async () => {
    btn.disabled = true; btn.textContent = 'Running…';
    try { const r = await call('run', { source: a.code, stdin: stdin.value }); out.replaceChildren(h('h3', {}, r.verdict === 'CE' ? 'The compiler refused it' : 'Output'), r.verdict === 'CE' ? '' : h('pre', {}, r.stdout || '(nothing)'), r.timedOut ? h('p', {}, 'Stopped after 5 seconds.') : '', r.raw ? h('pre', {}, r.raw) : ''); } catch (e) { out.replaceChildren(h('p', { class: 'verdict bad' }, e.message)); }
    btn.disabled = false; btn.textContent = 'Run with my input';
  };
  return { get: () => a, mark() {}, el: h('div', {}, h('div', { class: 'panel' }, h('h3', {}, '1. Which line is at fault?'), h('label', { class: 'row', style: 'margin:8px 0 18px' }, 'Line ', h('input', { value: a.line, inputmode: 'numeric', style: 'width:80px', autocomplete: 'off', oninput: e => { a.line = e.target.value; changed(); } })), h('h3', {}, '2. What does the fault do?'), choice(p.id + '-why', p.why, a.why, v => { a.why = v; changed(); })),
    h('h3', { style: 'margin:18px 0 4px' }, '3. Repair it'), h('p', { class: 'soft' }, `Change at most ${p.edits} line${p.edits > 1 ? 's' : ''}. ${D.web ? 'The web version cannot test your repair, so this part carries no marks.' : 'A larger rewrite earns half the marks for this part.'}`), ed.el, h('div', { class: 'bar row' }, !D.web && btn, h('button', { class: 'link', onclick: () => ed.set(p.code) }, 'Restore the original')), !D.web && [h('label', { for: 'stdin' }, 'My input'), stdin, h('div', { style: 'margin-top:12px' }, out)]) };
}
const inquestCase = p => h('div', {}, specPane(p, p.samples ?? []), h('h3', { style: 'margin-top:16px' }, 'The program'), listing(p.code));
const failedBox = f => h('details', { style: 'margin-top:8px' }, h('summary', {}, 'The first test it failed'), h('div', { class: 'cap', style: 'margin-top:8px' }, 'Input'), h('pre', {}, f.input.trim() || '(nothing)'), h('div', { class: wide(f.expected, f.actual) }, h('div', {}, h('div', { class: 'cap' }, 'Expected'), h('pre', {}, f.expected || '(nothing)')), h('div', {}, h('div', { class: 'cap' }, 'Yours'), h('pre', {}, f.actual || '(nothing)'))), h('p', { class: 'soft' }, f.file ? `The printed text may be right: the fault is in ${f.file}.` : VERDICT[f.verdict][2]));

// ---------- exam ----------
const inquestOf = q => D.inquests.find(p => p.id === q.id);
const starterOf = q => (q.type === 'c' ? D.problems : D.tasks).find(p => p.id === q.id)?.starter;
const answered = i => { const q = P.exam.questions[i], a = P.exam.answers[i]; if (a && inquestOf(q)) return q.type === 'trace' ? [...a.rows.flat(), ...a.asks].some(s => s.trim()) : !!a.line.trim() || !!a.why || a.code.trim() !== inquestOf(q).code.trim(); return a !== undefined && (Array.isArray(a) ? a.some(r => r.name.trim()) : !!a.trim() && a.trim() !== starterOf(q)?.trim()); };
const sat = q => ({ c: 'C program', trace: 'Trace table', bug: 'Find the bug', pseudo: 'Pseudocode', case: KIND_NAMES[q.kind] }[q.type]);
const timeLeft = () => P.exam.deadline - Date.now();
const exam = { at: 0, dirty: new Set(), timer: 0, warned: Infinity, beat: 0, handing: false, retry: 0, paint: null };
const examData = () => ({ id: P.exam.id, answers: Object.fromEntries([...exam.dirty].map(i => [i, P.exam.answers[i]])), spent: P.exam.spent });
const saveState = t => { const el = document.getElementById('saved'); if (el) el.textContent = t; };
async function flushExam() {
  clearTimeout(exam.timer); exam.timer = 0;
  const sent = [...exam.dirty], data = examData();
  exam.dirty.clear();
  try { await call('exam/save', data); if (!exam.dirty.size) saveState('Saved'); return true; }
  catch (e) { sent.forEach(i => exam.dirty.add(i)); exam.retry = Date.now() + 5000; saveState('Not saved: ' + e.message); return false; }
}
function answer(i, value) {
  P.exam.answers[i] = value; exam.dirty.add(i); saveState('Saving…');
  clearTimeout(exam.timer); exam.timer = setTimeout(flushExam, 700); exam.paint?.();
}
addEventListener('pagehide', () => { if (P?.exam && !exam.handing) saveOnExit('exam/save', examData()); });

async function handIn() {
  if (exam.handing) return;
  exam.handing = true;
  const { id } = P.exam;
  view.replaceChildren(h('h1', {}, 'The jury has withdrawn'), h('p', { class: 'lede' }, 'Your programs are being compiled and tested, one after another. This takes a few seconds.'));
  try {
    if (exam.dirty.size && !await flushExam() && timeLeft() > 0) throw new Error('Your last changes could not be saved, so nothing was handed in. Check that Assize is still running.');
    if (!exam.dirty.size) await call('exam/save', examData()).catch(() => {}); // the time spent on each question
    const report = await call('exam/finish', { id });
    P.exam = null; P.exams = [...P.exams.filter(e => e.id !== id), report]; exam.dirty.clear();
    for (const q of report.questions) if (q.verdict) { P.attempts[q.id] = (P.attempts[q.id] ?? 0) + 1; if (q.verdict === 'AC') P.solved[q.id] ??= 1; }
    exam.handing = false; tick();
    if (location.hash === '#/exam/' + id) route(); else location.hash = '#/exam/' + id;
  } catch (e) { exam.handing = false; exam.retry = Date.now() + 10000; toast(e.message); route(); }
}
// One clock for the whole app: it shows the time in the header, counts time per question and rings the bell.
const clock = document.getElementById('clock');
function tick() {
  const e = P.exam;
  const inRoom = document.getElementById('room-clock');
  clock.hidden = !e || !!inRoom;
  if (!e) return;
  const left = timeLeft(), now = Date.now(), here = inRoom && document.visibilityState === 'visible';
  for (const c of [clock, inRoom]) if (c) { c.textContent = clockText(left); c.classList.toggle('low', left < 3e5); }
  clock.setAttribute('aria-label', `Exam in session, ${clockText(left)} left. Return to it.`);
  if (here && exam.beat) e.spent[exam.at] = (e.spent[exam.at] ?? 0) + Math.min(5, (now - exam.beat) / 1000);
  exam.beat = here ? now : 0;
  for (const m of [10, 5, 1]) if (left <= m * 6e4 && left > (m - .5) * 6e4 && exam.warned > m) { exam.warned = m; toast(`${m} minute${m > 1 ? 's' : ''} left.`); }
  if (exam.handing || now < exam.retry) return;
  if (left <= 0) handIn();
  else if (exam.dirty.size && !exam.timer) flushExam();
}

function examQuestion(q, i) {
  const value = P.exam.answers[i], keepIt = v => answer(i, v);
  if (q.type === 'case') {
    const c = D.cases.find(x => x.id === q.id), room = { data: value, save: v => keepIt(structuredClone(v)) };
    const pane = { variables: variablesPane, ipo: ipoPane, dfd: dfdPane }[q.kind];
    return [h('section', { class: 'panel', style: 'margin-bottom:18px' }, h('h2', {}, `${c.title}: ${KIND_NAMES[q.kind]}`), prose(c.story), h('ul', { class: 'brief' }, c.brief.map(b => h('li', {}, b)))), pane ? pane(c, room) : diagramPane(c, q.kind, room)];
  }
  if (inquestOf(q)) { const p = inquestOf(q); return h('div', { class: 'work', style: 'margin-top:0' }, h('div', { class: 'panel' }, h('h2', {}, p.title), inquestCase(p)), sheet(p, value, keepIt).el); }
  const isC = q.type === 'c', p = (isC ? D.problems : D.tasks).find(x => x.id === q.id), samples = isC ? p.samples : p.tests.slice(0, 2);
  const out = h('div', { 'aria-live': 'polite' }), chart = h('div', { class: 'scroll' }), stdin = h('textarea', { class: 'box', rows: 4, id: 'stdin', value: samples[0].stdin ?? '' });
  const draw = () => { if (isC) return; try { chart.innerHTML = flowchart(parse(ed.get())); } catch (e) { if (!(e instanceof PseudoError)) throw e; chart.replaceChildren(h('p', { style: 'padding:14px;margin:0' }, h('b', {}, e.line ? `Line ${e.line}. ` : ''), e.message)); } };
  const trial = async () => {
    btn.disabled = true; btn.textContent = 'Running…';
    try {
      if (isC) {
        const r = await call('run', { id: q.id, source: ed.get(), stdin: stdin.value });
        out.replaceChildren(h('h3', {}, r.verdict === 'CE' ? 'The compiler refused it' : 'Output'), r.verdict === 'CE' ? '' : h('pre', {}, r.stdout || '(nothing)'), r.timedOut ? h('p', {}, 'Stopped after 5 seconds. It may be waiting for more input.') : '', r.verdict !== 'CE' && !r.timedOut && r.code ? h('p', { class: 'soft' }, `It ended with code ${r.code}.`) : '', r.raw ? h('pre', {}, r.raw) : '');
      } else out.replaceChildren(h('h3', {}, 'Output'), h('pre', {}, run(parse(ed.get()), stdin.value) || '(nothing)'));
    } catch (e) { out.replaceChildren(h('p', { class: 'verdict bad' }, (e.line ? `Line ${e.line}. ` : '') + e.message)); }
    btn.disabled = false; btn.textContent = 'Run with my input';
  };
  const ed = editor({ value: value ?? p.starter, lang: isC ? 'c' : 'pseudo', label: isC ? 'C code' : 'Pseudocode', onchange: v => { keepIt(v); draw(); }, onsubmit: trial });
  const btn = h('button', { onclick: trial, title: 'Ctrl+Enter' }, 'Run with my input');
  draw();
  return h('div', { class: 'work', style: 'margin-top:0' }, h('div', { class: 'panel' }, h('h2', {}, p.title), specPane(p, samples), !isC && h('details', { style: 'margin-top:14px' }, h('summary', {}, 'The dialect'), dialect())),
    h('div', {}, ed.el, h('div', { class: 'bar row' }, btn, h('span', { class: 'soft' }, 'Running is a trial. It does not hand anything in.')), h('label', { for: 'stdin' }, 'My input'), stdin, h('div', { style: 'margin-top:12px' }, out), !isC && h('div', {}, h('h3', { style: 'margin:12px 0 6px' }, 'Your flowchart'), chart)));
}
function examRoom() {
  const e = P.exam, paper = D.exam.papers[e.paper], body = h('div'), bar = h('div', { class: 'steps' });
  exam.at = Math.min(exam.at, e.questions.length - 1);
  exam.paint = () => bar.replaceChildren(...e.questions.map((q, i) => h('button', { class: 'step' + (i === exam.at ? ' on' : ''), 'aria-current': i === exam.at ? 'step' : null, onclick: () => go(i) }, h('b', {}, `${i + 1}. ${sat(q)}`), h('small', {}, `${q.points} points, ${answered(i) ? 'answered' : 'not answered'}`))));
  const open = i => {
    tick(); exam.at = i; gloss.hidden = true; exam.paint();
    const q = e.questions[i], n = e.questions.length;
    body.replaceChildren(h('p', { class: 'soft' }, `Question ${i + 1} of ${n}. ${q.points} points, about ${q.minutes} minutes.`), ...[examQuestion(q, i)].flat(), h('div', { class: 'row', style: 'margin-top:22px' }, i > 0 && h('button', { onclick: () => go(i - 1) }, 'Previous question'), i < n - 1 && h('button', { onclick: () => go(i + 1) }, 'Next question')));
  };
  const go = i => { open(i); scrollTo(0, 0); bar.children[i].focus({ preventScroll: true }); };
  const hand = () => {
    const blank = e.questions.filter((_, i) => !answered(i)).length;
    if (confirm(`${blank ? `${blank} of ${e.questions.length} questions ${blank === 1 ? 'is' : 'are'} not answered. ` : ''}Hand in now with ${clockText(timeLeft())} left? You cannot return to this paper.`)) handIn();
  };
  const leave = async () => { if (!confirm('Abandon this exam? Your answers are deleted and no score is recorded.')) return; try { clearTimeout(exam.timer); await call('exam/abandon', { id: e.id }); P.exam = null; exam.dirty.clear(); tick(); route(); } catch (x) { toast(x.message); } };
  open(exam.at);
  return [h('h1', {}, paper.title), h('div', { class: 'exam-bar' }, bar, h('span', { class: 'grow' }), h('span', { class: 'soft', id: 'saved', role: 'status' }), h('span', { class: 'clock', id: 'room-clock', role: 'timer', 'aria-label': 'Time left' }, clockText(timeLeft())), h('button', { class: 'main', onclick: hand }, 'Hand in')), body, h('p', { style: 'margin-top:40px' }, h('button', { class: 'link', onclick: leave }, 'Abandon this exam'))];
}
const day = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const tone = n => (n >= 85 ? 'good' : n >= 50 ? 'warn' : 'bad');
function examLobby() {
  const begin = async (id, btn) => { btn.disabled = true; try { P.exam = await call('exam/start', { paper: id }); Object.assign(exam, { at: 0, warned: Infinity, beat: 0, retry: 0 }); exam.dirty.clear(); tick(); route(); } catch (e) { toast(e.message); btn.disabled = false; } };
  const n = D.exam.notes;
  return [h('h1', {}, 'Tribunal'), h('div', { style: 'margin:8px 0 24px' }, prose(n.prose), h('p', { style: 'max-width:68ch;margin-top:10px' }, h('b', {}, 'In plain words: '), n.plain)),
    h('div', { class: 'home' }, Object.entries(D.exam.papers).filter(([, p]) => !D.web || !p.slots.some(s => s.type === 'c' || s.type === 'bug')).map(([id, p]) => {
      const past = P.exams.filter(e => e.paper === id && e.score !== null), dead = !D.compiler && p.slots.some(s => s.type === 'c' || s.type === 'bug');
      return h('section', { class: 'panel' }, h('h2', {}, p.title), h('p', {}, p.about), h('ul', { class: 'notes' }, p.slots.map(s => h('li', {}, `${s.type !== 'case' ? sat(s) : s.kinds.includes('ipo') ? 'Variables or IPO charts' : 'A design task'}: ${s.points} points`))), h('p', { class: 'soft' }, past.length ? `Best score: ${Math.max(...past.map(e => e.score))}` : 'Never sat'),
        h('button', { class: 'main', disabled: dead, onclick: e => begin(id, e.target) }, `Start ${p.minutes} minutes now`), dead && h('p', { class: 'soft', style: 'margin-top:8px' }, 'This paper needs gcc, which was not found.'));
    }), D.web && needsC('Three more papers include C programs.')),
    P.exams.length ? h('section', { class: 'group', style: 'margin-top:28px' }, h('h2', {}, 'Past exams'), h('div', { class: 'items' }, [...P.exams].reverse().map(e => h('a', { class: 'item', href: '#/exam/' + e.id }, h('b', {}, D.exam.papers[e.paper]?.title ?? 'Exam'), h('span', { class: 'soft' }, day(e.started)), h('span', { class: 'pill ' + tone(e.score) }, e.score === null ? 'Not marked' : `${e.score} of 100`))))) : null];
}
function examReport(id) {
  const e = P.exams.find(x => x.id === id); if (!e) return pages.lost();
  const band = D.exam.bands.find(b => (e.score ?? 0) >= b.min), used = Math.max(1, Math.round((e.ended - e.started) / 6e4));
  const link = q => ({ c: '#/c/', trace: '#/i/', bug: '#/i/', pseudo: '#/p/', case: '#/case/' }[q.type] + q.id + (q.kind ? '/' + q.kind : ''));
  const weak = e.questions.filter(q => !q.fault && q.percent < 70).sort((a, b) => (100 - b.percent) * b.points - (100 - a.percent) * a.points);
  const mine = q => (q.blank ? null : h('details', { style: 'margin-top:8px' }, h('summary', {}, 'What you handed in'), q.type === 'trace' ? h('div', { style: 'overflow:auto' }, h('table', { class: 'answer' }, h('tr', {}, (inquestOf(q)?.columns ?? []).map(c => h('th', {}, c))), q.answer.rows.filter(r => r.some(c => c.trim())).map(r => h('tr', {}, r.map(c => h('td', {}, c))))), h('ol', { class: 'notes' }, q.answer.asks.map(t => h('li', { html: basic(t || '(not answered)') })))) : q.type === 'bug' ? h('div', {}, h('p', {}, `Line ${q.answer.line || '(none)'}. ${q.answer.why}`), h('pre', {}, q.answer.code)) : Array.isArray(q.answer) ? h('div', { style: 'overflow:auto' }, h('table', { class: 'answer' }, q.answer.filter(r => r.name.trim()).map(r => h('tr', {}, Object.values(r).map(v => h('td', {}, v)))))) : h('pre', {}, q.answer)));
  return [h('a', { href: '#/exam' }, 'Tribunal'), h('h1', {}, 'The verdict'), h('p', { class: 'soft' }, `${D.exam.papers[e.paper]?.title ?? 'Exam'}, ${day(e.started)}`),
    h('div', { class: 'verdict ' + tone(e.score) }, h('p', { class: 'score' }, `${e.score ?? '–'}`, h('small', {}, ' of 100')), h('h2', {}, band.title), h('p', {}, e.expired ? `Time ran out after ${used} minutes.` : `Handed in after ${used} of ${Math.round((e.deadline - e.started) / 6e4)} minutes.`)),
    h('div', { style: 'margin:18px 0 26px' }, prose(band.prose), plain(band.plain)),
    h('div', { class: 'panel', style: 'overflow:auto' }, h('table', { class: 'answer sheet' }, h('tr', {}, ['Question', 'Points', 'Time', 'Its share'].map(t => h('th', {}, t))), e.questions.map((q, i) => h('tr', {}, h('td', {}, `${i + 1}. ${q.title}`), h('td', {}, q.fault ? 'Not marked' : `${+q.earned.toFixed(1)} of ${q.points}`), h('td', {}, clockText(q.spent * 1000)), h('td', {}, clockText(q.minutes * 6e4)))))),
    h('h2', { style: 'margin-top:26px' }, 'Your use of time'), h('ul', { class: 'notes' }, pacing(e).map(t => h('li', {}, t))),
    weak.length ? h('div', {}, h('h2', { style: 'margin-top:22px' }, 'Practise next'), h('p', { class: 'soft' }, 'In order of marks lost.'), h('div', { class: 'items' }, weak.map(q => h('a', { class: 'item', href: link(q) }, h('b', {}, q.title), h('span', { class: 'soft' }, sat(q)), h('span', { class: 'pill ' + tone(q.percent) }, `${q.percent}%`))))) : null,
    h('h2', { style: 'margin-top:26px' }, 'Question by question'),
    e.questions.map((q, i) => h('div', { class: 'finding' }, h('div', { class: 'row' }, h('h3', {}, `${i + 1}. ${q.title}`), h('span', { class: 'pill ' + (q.fault ? '' : tone(q.percent)) }, q.fault ? 'Not marked' : `${q.percent}%`)), h('p', { style: 'margin:6px 0' }, q.summary),
      q.notes.length ? h('ul', { class: 'notes' }, q.notes.slice(0, 10).map(t => h('li', { html: basic(t) })), q.notes.length > 10 && h('li', { class: 'soft' }, `And ${q.notes.length - 10} more. Check it in the practice room to see them.`)) : null,
      q.failed ? failedBox(q.failed) : null, mine(q))),
    e.questions.some(q => q.type === 'case') ? caveat() : null, h('a', { class: 'btn', href: '#/exam', style: 'margin-top:14px' }, 'Back to the Tribunal')];
}
// Practice pages stay shut for tasks on the open paper.
const barred = id => P.exam?.questions.some(q => q.id === id) && [h('h1', {}, 'Under seal'), h('p', { class: 'lede' }, 'This task is on your exam paper, so its practice page is closed until you hand in.'), h('a', { class: 'btn main', href: '#/exam' }, 'Return to the exam')];

// ---------- start ----------
// Page furniture shared by every page: a comment line above the title, and the title's last word in green.
const EYEBROW = { docket: 'programs to read, repair and write', atelier: 'design before you build', lexicon: 'every word earns its place', quiz: 'spaced repetition', rhetoric: 'the craft of persuasion', exam: 'timed, sealed and marked' };
function dress(name) {
  const h1 = view.querySelector('h1');
  if (!h1) return;
  if (EYEBROW[name] && view.firstElementChild === h1) h1.before(h('p', { class: 'eyebrow' }, EYEBROW[name]));
  const cut = h1.textContent.lastIndexOf(' ');
  if (!h1.children.length && cut > 0) h1.replaceChildren(h1.textContent.slice(0, cut + 1), h('span', { class: 'hot' }, h1.textContent.slice(cut + 1)));
}
function route() {
  gloss.hidden = true; exam.paint = null;
  const [name = '', id, part] = location.hash.replace(/^#\/?/, '').split('/');
  const page = Object.hasOwn(pages, name || 'home') ? pages[name || 'home'] : pages.lost;
  view.replaceChildren(...[(['c', 'p', 'i', 'case'].includes(name) && barred(id)) || page(id, part)].flat(9).filter(Boolean));
  dress(name);
  const section = { c: 'docket', i: 'docket', p: 'atelier', case: 'atelier', quiz: 'lexicon', drill: 'atelier' }[name] ?? name;
  document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === section; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = (view.querySelector('h1')?.textContent ?? 'Assize') + ' | Assize';
  scrollTo(0, 0); view.focus({ preventScroll: true });
  tick();
}
try { D = await call('all'); P = D.progress; addEventListener('hashchange', () => { if (!exam.handing) route(); }); route(); setInterval(tick, 1000); }
catch (e) { view.replaceChildren(h('h1', {}, 'The court could not assemble'), h('p', {}, e.message)); }
