// Bakes every job in render.html to out/<name>.(jpg) and writes out/meta.json
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import http from 'http';
import path from 'path';

const root = path.resolve('.');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(8765);

const only = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let page;
async function fresh() {
  if (page) await page.close();
  page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto('http://localhost:8765/render.html');
  await page.waitForFunction('window.ready === true', { timeout: 60000 });
}
await fresh();
const all = await page.evaluate('window.JOBS');
const jobs = only.length ? all.filter(j => only.some(o => j.startsWith(o))) : all;
const metaPath = 'out/meta.json';
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath)) : {};
let n = 0;
for (const j of jobs) {
  if (++n % 6 === 0) await fresh();
  const t = Date.now();
  const r = await page.evaluate(name => window.runJob(name), j);
  const b64 = r.url.split(',')[1], ext = r.url.startsWith('data:image/png') ? 'png' : 'jpg';
  fs.writeFileSync(`out/${j}.${ext}`, Buffer.from(b64, 'base64'));
  if (r.meta) meta[j] = r.meta;
  const dbg = await page.evaluate(() => window.__dbg); if (dbg && j.startsWith('js_')) console.log(JSON.stringify(dbg));
  console.log(j, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 1));
await browser.close(); server.close();
