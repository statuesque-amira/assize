// Compiles a C submission once, then runs it against each test in its own temp folder.
import { spawn } from 'node:child_process';
import { promises as fs, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const WIN = process.platform === 'win32';
const OUTPUT_CAP = 256 * 1024;
const PARALLEL = 4;

function findGcc() {
  const exe = WIN ? 'gcc.exe' : 'gcc';
  const dirs = (process.env.PATH || '').split(path.delimiter);
  if (WIN) dirs.push('C:\\msys64\\ucrt64\\bin', 'C:\\msys64\\mingw64\\bin', 'C:\\MinGW\\bin');
  const dir = dirs.find(d => d && existsSync(path.join(d, exe)));
  return dir ? { gcc: path.join(dir, exe), dir } : null;
}
const found = findGcc();
export const compilerPath = found?.gcc ?? null;
// gcc needs its own folder on PATH to find its DLLs.
const env = { ...process.env, PATH: (found ? found.dir + path.delimiter : '') + (process.env.PATH || ''), LC_ALL: 'C' };

function exec(cmd, args, { cwd, input = '', timeout }) {
  return new Promise(resolve => {
    const started = performance.now();
    const child = spawn(cmd, args, { cwd, env, windowsHide: true });
    const out = [], err = [];
    let size = 0, timedOut = false, flooded = false;
    const take = bucket => chunk => {
      if (size >= OUTPUT_CAP) { flooded = true; child.kill('SIGKILL'); return; }
      size += chunk.length;
      bucket.push(chunk);
    };
    child.stdout.on('data', take(out));
    child.stderr.on('data', take(err));
    child.stdin.on('error', () => {}); // the program may exit without reading its input
    child.stdin.end(input);
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeout);
    let settled = false;
    const finish = (code, signal, spawnError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        code, signal, timedOut, flooded, spawnError,
        stdout: Buffer.concat(out).toString('utf8').replace(/\r\n/g, '\n'),
        stderr: Buffer.concat(err).toString('utf8').replace(/\r\n/g, '\n'),
        ms: Math.round(performance.now() - started),
      });
    };
    child.on('error', e => finish(null, null, e.message));
    child.on('close', (code, signal) => finish(code, signal, null));
  });
}

export async function compile(source) {
  if (!found) return { ok: false, messages: [], raw: 'gcc was not found. Install MSYS2 and its ucrt64 gcc package, then restart Assize.' };
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'assize-'));
  await fs.writeFile(path.join(dir, 'main.c'), source);
  const exe = path.join(dir, WIN ? 'main.exe' : 'main');
  const r = await exec(found.gcc, ['-std=gnu17', '-O1', '-Wall', '-Wextra', '-fdiagnostics-color=never', 'main.c', '-o', exe, '-lm'], { cwd: dir, timeout: 20000 });
  const messages = [];
  for (const line of r.stderr.split('\n')) {
    const m = line.match(/^main\.c:(\d+):(\d+): (?:fatal )?(error|warning): (.*)$/);
    if (m) messages.push({ line: +m[1], col: +m[2], kind: m[3], text: m[4] });
  }
  const ok = r.code === 0 && existsSync(exe);
  return { ok, dir, exe, messages, raw: r.timedOut ? 'The compiler took too long.' : r.spawnError || r.stderr.slice(0, 8000) };
}

export const cleanup = async dir => {
  if (dir) await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
};

const crashNames = {
  0xC0000005: 'segfault', 0xC00000FD: 'stack', 0xC0000094: 'divzero', 0xC0000374: 'heap', 0xC0000409: 'smash',
};
function crashKind(r) {
  if (r.signal === 'SIGSEGV') return 'segfault';
  if (r.signal === 'SIGFPE') return 'divzero';
  if (r.signal) return 'crash';
  if (r.code === null) return 'crash';
  return crashNames[r.code >>> 0] ?? ((r.code >>> 0) >= 0xC0000000 ? 'crash' : null);
}

const lines = s => s.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').replace(/\n+$/, '');
const squash = s => s.replace(/\s+/g, '');

export function compare(actual, expected) {
  const a = lines(actual), e = lines(expected);
  if (a === e) return { same: true };
  const al = a.split('\n'), el = e.split('\n');
  let i = 0;
  while (i < al.length && i < el.length && al[i] === el[i]) i++;
  return { same: false, layoutOnly: squash(a) === squash(e), line: i + 1, got: al[i] ?? null, want: el[i] ?? null };
}

export async function runOnce(build, test, timeout = 2000) {
  const cwd = await fs.mkdtemp(path.join(build.dir, 'run-'));
  for (const [name, text] of Object.entries(test.files ?? {})) await fs.writeFile(path.join(cwd, name), text);
  const r = await exec(build.exe, [], { cwd, input: test.stdin ?? '', timeout });
  return { ...r, cwd };
}

async function tryTest(build, test, timeout) {
  const r = await runOnce(build, test, timeout);
  const base = { stdin: test.stdin, files: test.files, sample: !!test.sample, expected: test.out, expectedFiles: test.outFiles, actual: r.stdout.slice(0, 4000), ms: r.ms };
  if (r.timedOut) return { ...base, verdict: 'TLE' };
  if (r.flooded) return { ...base, verdict: 'OLE' };
  const crash = crashKind(r);
  if (crash || r.spawnError) return { ...base, verdict: 'RE', crash: crash ?? 'crash' };
  const diff = compare(r.stdout, test.out);
  if (!diff.same) return { ...base, verdict: diff.layoutOnly ? 'PE' : 'WA', diff };
  for (const [name, want] of Object.entries(test.outFiles ?? {})) {
    let got = null;
    try { got = await fs.readFile(path.join(r.cwd, name), 'utf8'); } catch { /* reported as missing */ }
    if (want === null) {
      if (got !== null) return { ...base, verdict: 'WA', file: name, diff: { same: false, line: 1, got: '(the file exists)', want: '(the file should not exist)' } };
      continue;
    }
    const d = got === null ? { same: false, line: 1, got: '(the file does not exist)', want: want.split('\n')[0] } : compare(got, want);
    if (!d.same) return { ...base, verdict: d.layoutOnly ? 'PE' : 'WA', file: name, diff: d };
  }
  return { ...base, verdict: 'AC' };
}

// Remove comments and literals so stipulations look only at real code.
export const bareCode = src => src
  .replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => (m[0] === '/' ? ' ' : '""'));

export async function judge(source, problem, tests, { stopEarly = false } = {}) {
  const build = await compile(source);
  try {
    if (!build.ok) return { verdict: 'CE', messages: build.messages, raw: build.raw, results: [] };
    const code = bareCode(source);
    const breaches = (problem.stipulations ?? []).filter(s => (s.must ? !new RegExp(s.must).test(code) : new RegExp(s.never).test(code))).map(s => s.text);
    const results = new Array(tests.length);
    const limit = problem.timeout ?? 2000;
    // The first launch of a new program can be delayed by an antivirus scan. Run one test alone,
    // and if it times out, hear it again now that the scan is over.
    results[0] = await tryTest(build, tests[0], limit);
    if (results[0].verdict === 'TLE') results[0] = await tryTest(build, tests[0], limit);
    let next = stopEarly && results[0].verdict !== 'AC' ? tests.length : 1;
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      while (next < tests.length) {
        const i = next++;
        results[i] = await tryTest(build, tests[i], limit);
        if (stopEarly && results[i].verdict !== 'AC') next = tests.length;
      }
    }));
    const bad = results.find(r => r && r.verdict !== 'AC');
    return { verdict: bad ? bad.verdict : breaches.length ? 'ST' : 'AC', breaches, messages: build.messages, results };
  } finally {
    await cleanup(build.dir);
  }
}
