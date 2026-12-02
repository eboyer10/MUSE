import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const worlds = ['flow', 'eden', 'cosmos', 'aura'];
const routes = new Set(['/', ...worlds.map(world => '/' + world)]);
const files = new Set([
  'index.html',
  ...['app.js', 'audio.js', 'flow.js', 'flow-2d.js', 'world.js', 'world-brushes.js', 'world-compositions.js', 'style.css'].map(name => 'src/' + name),
  ...['wordmark-reference-extracted.png', 'wordmark-ivory.png', 'hero-left.webp', 'hero-right.webp'].map(name => 'assets/' + name),
  ...worlds.map(world => 'assets/' + world + '.webp'),
  ...['home', 'flow-light', 'flow-dark', 'eden', 'cosmos', 'aura'].map(scene => 'assets/scene-' + scene + '.webp')
]);
const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  png: 'image/png',
  webp: 'image/webp'
};

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, {Allow: 'GET, HEAD'}).end();
    return;
  }
  let route;
  try {
    route = new URL(request.url, 'http://localhost').pathname;
  } catch {
    response.writeHead(400).end();
    return;
  }
  const page = route === '/' ? route : route.replace(/\/$/, '');
  const file = routes.has(page) ? 'index.html' : route.slice(1);
  if (file === 'favicon.ico') { response.writeHead(204).end(); return; }
  if (!files.has(file)) { response.writeHead(404).end(); return; }
  try {
    const bytes = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, {
      'Content-Type': mime[file.split('.').pop()],
      'Content-Length': bytes.length
    }).end(request.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(Number(process.env.PORT || 3000), '0.0.0.0');
