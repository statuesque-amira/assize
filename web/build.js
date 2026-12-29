// Builds the web version: node web/build.js [folder]. The result is plain files for any static host.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://github.com/statuesque-amira/assize', SITE = 'https://statuesque-amira.github.io/assize/';
const ABOUT = 'Practise trace tables, bug hunts, pseudocode, flowcharts and UML, and learn advanced English on the way.';

export async function build(out) {
  const copy = (from, to) => fs.cp(path.join(root, from), path.join(out, to), { recursive: true });
  await fs.mkdir(out, { recursive: true });
  await Promise.all([copy('public', '.'), copy('shared', 'shared'), copy('content', 'content'), copy('docs/home.jpg', 'home.jpg'),
    ...['api', 'bare', 'diagnose', 'exam', 'inquest'].map(f => copy(`lib/${f}.js`, `lib/${f}.js`))]);
  await Promise.all([copy('web/backend.js', 'backend.js'), copy('web/judge.js', 'lib/judge.js')]);
  const file = path.join(out, 'index.html');
  const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`index.html should contain this once: ${a}`); return s.replace(a, () => b); };
  let page = await fs.readFile(file, 'utf8');
  page = swap(page, '<title>', `<meta name="description" content="${ABOUT}">
<meta property="og:title" content="Assize">
<meta property="og:description" content="${ABOUT}">
<meta property="og:image" content="${SITE}home.jpg">
<meta property="og:url" content="${SITE}">
<title>`);
  page = swap(page, '<div id="gloss"', `<footer class="foot">
  <span>Web version. Your progress is saved in this browser only.</span>
  <a href="${REPO}">Get the full version, with a C compiler</a>
  <button class="link" id="erase">Erase my progress</button>
</footer>
<div id="gloss"`);
  await fs.writeFile(file, page);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] ?? path.join(root, 'dist'));
  await build(out);
  console.log(`Built in ${out}`);
}
