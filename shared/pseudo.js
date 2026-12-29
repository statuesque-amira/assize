// A small pseudocode language: parser and interpreter. Runs in the browser and in Node.
export class PseudoError extends Error {
  constructor(msg, line) { super(msg); this.line = line; }
}

const WORD_OPS = new Set(['AND', 'OR', 'NOT', 'MOD', 'DIV', 'TRUE', 'FALSE']);

function lex(text, line) {
  const out = [];
  const re = /\s+|(\d+(?:\.\d+)?)|"([^"]*)"|'([^']*)'|([A-Za-z_]\w*)|(<=|>=|<>|!=|==|&&|\|\||[-+*\/%=<>()\[\],!≤≥≠])/gy;
  let pos = 0;
  while (pos < text.length) {
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) throw new PseudoError(`I cannot read “${text.slice(pos, pos + 12)}”. Check for a missing quote or a stray symbol.`, line);
    pos = re.lastIndex;
    if (m[1] !== undefined) out.push({ t: 'num', v: +m[1] });
    else if (m[2] !== undefined || m[3] !== undefined) out.push({ t: 'str', v: m[2] ?? m[3] });
    else if (m[4] !== undefined) {
      const up = m[4].toUpperCase();
      out.push(WORD_OPS.has(up) ? { t: 'op', v: up } : { t: 'id', v: m[4] });
    } else if (m[5] !== undefined) {
      const alias = { '==': '=', '!=': '<>', '≠': '<>', '≤': '<=', '≥': '>=', '&&': 'AND', '||': 'OR', '!': 'NOT', '%': 'MOD' };
      out.push({ t: 'op', v: alias[m[5]] ?? m[5] });
    }
  }
  return out;
}

const PREC = { OR: 1, AND: 2, '=': 4, '<>': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, MOD: 6, DIV: 6 };

function exprParser(text, line) {
  const toks = lex(text, line);
  let i = 0;
  const peek = () => toks[i];
  const isOp = v => toks[i]?.t === 'op' && toks[i].v === v;
  const need = v => { if (!isOp(v)) throw new PseudoError(`I expected “${v}” in “${text.trim()}”.`, line); i++; };
  function list(close) {
    const items = [];
    if (!isOp(close)) { do { items.push(binary(1)); } while (isOp(',') && ++i); }
    need(close);
    return items;
  }
  function primary() {
    const k = toks[i++];
    if (!k) throw new PseudoError(`The expression “${text.trim()}” is incomplete.`, line);
    let node;
    if (k.t === 'num' || k.t === 'str') node = { k: 'lit', v: k.v };
    else if (k.v === 'TRUE' || k.v === 'FALSE') node = { k: 'lit', v: k.v === 'TRUE' };
    else if (k.v === 'NOT') return { k: 'un', op: 'NOT', a: binary(4) };
    else if (k.v === '-') return { k: 'un', op: '-', a: primary() };
    else if (k.v === '(') { node = binary(1); need(')'); }
    else if (k.t === 'id') {
      if (isOp('(')) { i++; node = { k: 'call', name: k.v, args: list(')') }; }
      else node = { k: 'var', name: k.v };
    } else throw new PseudoError(`I did not expect “${k.v}” in “${text.trim()}”.`, line);
    while (isOp('[')) { i++; const idx = binary(1); need(']'); node = { k: 'idx', a: node, i: idx }; }
    return node;
  }
  function binary(min) {
    let left = primary();
    while (peek()?.t === 'op' && PREC[peek().v] >= min) {
      const op = toks[i++].v;
      left = { k: 'bin', op, a: left, b: binary(PREC[op] + 1) };
    }
    return left;
  }
  return { one() { const e = binary(1); if (i < toks.length) throw new PseudoError(`I did not expect “${toks[i].v}” in “${text.trim()}”.`, line); return e; },
    many() { const items = [binary(1)]; while (isOp(',')) { i++; items.push(binary(1)); } if (i < toks.length) throw new PseudoError(`I did not expect “${toks[i].v}” in “${text.trim()}”. Separate items with commas.`, line); return items; } };
}
const expr = (t, line) => exprParser(t, line).one();
const exprs = (t, line) => exprParser(t, line).many();

function target(text, line) {
  const e = expr(text, line);
  if (e.k === 'var' || e.k === 'idx') return e;
  throw new PseudoError(`“${text.trim()}” is not something I can store a value in.`, line);
}

const stripComment = s => {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    if (q) { if (s[i] === q) q = null; }
    else if (s[i] === '"' || s[i] === "'") q = s[i];
    else if (s.startsWith('//', i)) return s.slice(0, i);
  }
  return s;
};

export function parse(source) {
  const rows = source.replace(/\r/g, '').split('\n').map((raw, i) => ({ s: stripComment(raw).trim(), n: i + 1 })).filter(r => r.s);
  let p = 0;
  const functions = {};
  const closerNames = { IF: 'END IF', WHILE: 'END WHILE', FOR: 'END FOR', REPEAT: 'UNTIL', FUNCTION: 'END FUNCTION' };
  const closers = /^(END\s*IF|ELSE\b.*|END\s*WHILE|END\s*FOR|NEXT\b.*|UNTIL\b.*|END\s*FUNCTION)$/i;

  function block(owner, line, ...ends) {
    const body = [];
    for (;;) {
      if (p >= rows.length) throw new PseudoError(`This ${owner} is never closed. Add ${closerNames[owner]}.`, line);
      if (ends.some(e => e.test(rows[p].s))) return body;
      if (closers.test(rows[p].s) || /^END$/i.test(rows[p].s)) throw new PseudoError(`I met “${rows[p].s}” while the ${owner} from line ${line} was still open. Add ${closerNames[owner]} first.`, rows[p].n);
      statement(body);
    }
  }

  function ifTail(n, cond) {
    const node = { k: 'if', n, cond: expr(cond, n), text: cond.trim(), then: block('IF', n, /^ELSE\b/i, /^END\s*IF$/i), else: [] };
    const r = rows[p];
    let m;
    if ((m = r.s.match(/^ELSE\s*IF\b(.*?)(?:\bTHEN)?$/i))) { p++; node.else = [ifTail(r.n, m[1])]; return node; }
    if (/^ELSE$/i.test(r.s)) { p++; node.else = block('IF', n, /^END\s*IF$/i); }
    else if (/^ELSE\b/i.test(r.s)) throw new PseudoError('ELSE must stand alone on its line. For another condition, write ELSE IF … THEN.', r.n);
    p++;
    return node;
  }

  function statement(out) {
    const { s, n } = rows[p++];
    let m;
    if ((m = s.match(/^(?:READ|INPUT)\b(.+)$/i))) out.push({ k: 'read', n, text: s, targets: exprs(m[1], n).map(e => { if (e.k !== 'var' && e.k !== 'idx') throw new PseudoError('READ needs variable names.', n); return e; }) });
    else if ((m = s.match(/^(?:PRINT|OUTPUT|DISPLAY|WRITE)\b(.*)$/i))) out.push({ k: 'print', n, text: s, args: m[1].trim() ? exprs(m[1], n) : [] });
    else if ((m = s.match(/^IF\b(.*?)(\bTHEN)?$/i))) {
      if (!m[2]) throw new PseudoError('An IF line must end with THEN, with its statements on the lines below.', n);
      out.push(ifTail(n, m[1]));
    } else if ((m = s.match(/^WHILE\b(.*?)(?:\bDO)?$/i))) {
      const body = block('WHILE', n, /^END\s*WHILE$/i); p++;
      out.push({ k: 'while', n, cond: expr(m[1], n), text: m[1].trim(), body });
    } else if ((m = s.match(/^FOR\s+([A-Za-z_]\w*)\s*(?:=|←|<-|FROM)\s*(.+?)\s+TO\s+(.+?)(?:\s+STEP\s+(.+?))?(?:\s+DO)?$/i))) {
      const body = block('FOR', n, /^END\s*FOR$/i, /^NEXT\b/i); p++;
      out.push({ k: 'for', n, v: m[1], from: expr(m[2], n), to: expr(m[3], n), step: m[4] ? expr(m[4], n) : { k: 'lit', v: 1 }, fromText: m[2], toText: m[3], stepText: m[4] ?? '1', body });
    } else if (/^FOR\b/i.test(s)) throw new PseudoError('Write a counted loop as: FOR i = 1 TO n', n);
    else if (/^REPEAT$/i.test(s)) {
      const body = block('REPEAT', n, /^UNTIL\b/i);
      const u = rows[p++], c = u.s.replace(/^UNTIL\b/i, '');
      out.push({ k: 'repeat', n, cond: expr(c, u.n), text: c.trim(), body });
    } else if ((m = s.match(/^RETURN\b(.*)$/i))) out.push({ k: 'return', n, text: s, e: m[1].trim() ? expr(m[1], n) : null });
    else if ((m = s.match(/^CALL\b(.+)$/i))) out.push({ k: 'call', n, text: m[1].trim(), e: expr(m[1], n) });
    else if ((m = s.match(/^(?:SET\s+)?([A-Za-z_]\w*(?:\s*\[.+?\])*)\s*(?:←|<-|:=|=(?!=))\s*(.+)$/i))) out.push({ k: 'set', n, text: s.replace(/^SET\s+/i, ''), to: target(m[1], n), e: expr(m[2], n) });
    else if (closers.test(s)) throw new PseudoError(`“${s}” closes nothing: no matching block is open here.`, n);
    else if (/^[A-Za-z_]\w*\s*\(.*\)$/.test(s)) out.push({ k: 'call', n, text: s, e: expr(s, n) });
    else throw new PseudoError(`I do not recognise “${s}”. Begin a line with a keyword such as SET, READ, PRINT, IF, WHILE or FOR.`, n);
  }

  const main = [];
  let ended = false;
  while (p < rows.length) {
    const { s, n } = rows[p];
    let m;
    if ((m = s.match(/^FUNCTION\s+([A-Za-z_]\w*)\s*\(([^)]*)\)$/i))) {
      p++;
      const body = block('FUNCTION', n, /^END\s*FUNCTION$/i); p++;
      functions[m[1].toLowerCase()] = { name: m[1], params: m[2].split(',').map(x => x.trim()).filter(Boolean), body, n };
    } else if (/^(BEGIN|START)$/i.test(s)) { p++; }
    else if (/^(END|STOP)$/i.test(s)) { p++; ended = true; }
    else {
      if (ended) throw new PseudoError('There are statements after END.', n);
      statement(main);
    }
  }
  return { main, functions };
}

const show = v => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' && !Number.isInteger(v) ? String(+v.toFixed(10)) : String(v));
class Return { constructor(v) { this.v = v; } }

export function run(program, input = '', { maxSteps = 200000 } = {}) {
  const words = input.split(/\s+/).filter(Boolean);
  let w = 0, steps = 0, depth = 0;
  const out = [];
  const num = (v, n) => { if (typeof v !== 'number') throw new PseudoError(`I need a number here, but found ${v === undefined ? 'nothing' : `“${show(v)}”`}.`, n); return v; };
  const bool = (v, n) => { if (typeof v !== 'boolean') throw new PseudoError('A condition must be true or false; write a comparison such as x > 0.', n); return v; };
  const builtins = {
    length: ([s]) => (Array.isArray(s) ? s.filter(x => x !== undefined).length : String(s).length),
    sqrt: ([x], n) => Math.sqrt(num(x, n)), abs: ([x], n) => Math.abs(num(x, n)),
    floor: ([x], n) => Math.floor(num(x, n)), ceil: ([x], n) => Math.ceil(num(x, n)),
    round: ([x, d = 0], n) => { const f = 10 ** d; return Math.round(num(x, n) * f) / f; },
    upper: ([s]) => String(s).toUpperCase(), lower: ([s]) => String(s).toLowerCase(),
  };
  function ev(e, env, n) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'var': {
        const key = e.name.toLowerCase();
        if (!env.has(key)) throw new PseudoError(`“${e.name}” is used before it has a value.`, n);
        return env.get(key);
      }
      case 'idx': {
        const a = ev(e.a, env, n), i = num(ev(e.i, env, n), n);
        const v = a?.[i];
        if (v === undefined) throw new PseudoError(`Position ${show(i)} holds nothing.`, n);
        return v;
      }
      case 'un': return e.op === 'NOT' ? !bool(ev(e.a, env, n), n) : -num(ev(e.a, env, n), n);
      case 'call': {
        const f = program.functions[e.name.toLowerCase()], b = builtins[e.name.toLowerCase()];
        if (!f && !b) throw new PseudoError(`No function is named “${e.name}”.`, n);
        const args = e.args.map(a => ev(a, env, n));
        if (!f) return b(args, n);
        if (args.length !== f.params.length) throw new PseudoError(`${f.name} expects ${f.params.length} value(s), but received ${args.length}.`, n);
        if (++depth > 1000) throw new PseudoError(`${f.name} keeps calling itself. Its base case is never reached.`, n);
        const local = new Map(f.params.map((q, i) => [q.toLowerCase(), args[i]]));
        const r = block(f.body, local);
        depth--;
        return r instanceof Return ? r.v : undefined;
      }
      default: {
        if (e.op === 'AND') return bool(ev(e.a, env, n), n) && bool(ev(e.b, env, n), n);
        if (e.op === 'OR') return bool(ev(e.a, env, n), n) || bool(ev(e.b, env, n), n);
        const a = ev(e.a, env, n), b = ev(e.b, env, n);
        if (e.op === '=') return a === b;
        if (e.op === '<>') return a !== b;
        if (e.op === '+' && (typeof a === 'string' || typeof b === 'string')) return show(a) + show(b);
        num(a, n); num(b, n);
        if (['/', 'MOD', 'DIV'].includes(e.op) && b === 0) throw new PseudoError('Division by zero.', n);
        switch (e.op) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b;
          case 'MOD': return a % b; case 'DIV': return Math.trunc(a / b);
          case '<': return a < b; case '>': return a > b; case '<=': return a <= b; default: return a >= b;
        }
      }
    }
  }
  function assign(t, v, env, n) {
    if (v === undefined) throw new PseudoError('That function returned no value.', n);
    if (t.k === 'var') { env.set(t.name.toLowerCase(), v); return; }
    const i = num(ev(t.i, env, n), n);
    if (!Number.isInteger(i) || i < 0 || i > 100000) throw new PseudoError(`${show(i)} is not a usable array position.`, n);
    let holder;
    if (t.a.k === 'var') {
      const key = t.a.name.toLowerCase();
      if (!Array.isArray(env.get(key))) env.set(key, []);
      holder = env.get(key);
    } else {
      const outer = t.a.a.k === 'var' ? t.a.a.name.toLowerCase() : null;
      if (!outer) throw new PseudoError('Arrays may have at most two dimensions.', n);
      if (!Array.isArray(env.get(outer))) env.set(outer, []);
      const r = num(ev(t.a.i, env, n), n);
      holder = env.get(outer)[r] ??= [];
    }
    holder[i] = v;
  }
  const tick = n => { if (++steps > maxSteps) throw new PseudoError('This runs without end. Check that something inside the loop changes its condition.', n); };
  function block(body, env) {
    for (const s of body) {
      tick(s.n);
      let r;
      switch (s.k) {
        case 'read': for (const t of s.targets) {
          if (w >= words.length) throw new PseudoError('READ found no more input.', s.n);
          const x = words[w++];
          assign(t, /^-?\d+(\.\d+)?$/.test(x) ? +x : x, env, s.n);
        } break;
        case 'print': out.push(s.args.map(a => show(ev(a, env, s.n))).join('')); break;
        case 'set': assign(s.to, ev(s.e, env, s.n), env, s.n); break;
        case 'call': ev(s.e, env, s.n); break;
        case 'return': return new Return(s.e ? ev(s.e, env, s.n) : undefined);
        case 'if': r = block(bool(ev(s.cond, env, s.n), s.n) ? s.then : s.else, env); break;
        case 'while': while (!r && bool(ev(s.cond, env, s.n), s.n)) { tick(s.n); r = block(s.body, env); } break;
        case 'repeat': do { tick(s.n); r = block(s.body, env); } while (!r && !bool(ev(s.cond, env, s.n), s.n)); break;
        case 'for': {
          const from = num(ev(s.from, env, s.n), s.n), to = num(ev(s.to, env, s.n), s.n), step = num(ev(s.step, env, s.n), s.n);
          if (!step) throw new PseudoError('STEP cannot be zero.', s.n);
          const key = s.v.toLowerCase();
          env.set(key, from);
          while (!r && (step > 0 ? env.get(key) <= to : env.get(key) >= to)) { tick(s.n); r = block(s.body, env); env.set(key, env.get(key) + step); }
        }
      }
      if (r) return r;
    }
    return null;
  }
  block(program.main, new Map());
  return out.join('\n');
}
