import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { promisify } from 'node:util';

const run = promisify(execFile);
const port = Number(process.env.JARVIS_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('JARVIS_PORT must be an integer between 1 and 65535.');
}

const host = `127.0.0.1:${port}`;
const origin = `http://${host}`;
const assets = new Map([
  ['/', ['./public/index.html', 'text/html; charset=utf-8']],
  ['/app.css', ['./public/app.css', 'text/css; charset=utf-8']],
  ['/app.js', ['./public/app.js', 'text/javascript; charset=utf-8']],
  ['/lucide.js', ['./node_modules/lucide/dist/umd/lucide.min.js', 'text/javascript; charset=utf-8']],
]);
for (const [family, weights] of [['space-grotesk', [400, 500, 600, 700]], ['ibm-plex-mono', [400, 500]]]) {
  for (const weight of weights) {
    const file = `${family}-latin-${weight}-normal.woff2`;
    assets.set(`/fonts/${file}`, [`./node_modules/@fontsource/${family}/files/${file}`, 'font/woff2']);
  }
}

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

async function openCode(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return json(response, 405, { message: 'Use POST to launch VS Code.' });
  }
  if (request.headers.origin !== origin) {
    return json(response, 403, { message: 'Open Jarvis at its local address to run this action.' });
  }

  try {
    await run('code', ['--new-window'], { timeout: 10000 });
    json(response, 200, { message: 'VS Code opened.' });
  } catch (error) {
    const missing = error.code === 'ENOENT';
    json(response, missing ? 503 : 500, {
      message: missing
        ? 'Jarvis could not find the code command. Add VS Code to your PATH and restart Jarvis.'
        : 'VS Code could not open. Try launching it from your desktop first.',
    });
  }
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");

  if (request.headers.host !== host) {
    return json(response, 403, { message: `Use ${origin} to open Jarvis.` });
  }

  const path = request.url.split('?', 1)[0];
  if (path === '/api/open-vscode') return openCode(request, response);

  const asset = assets.get(path);
  if (!asset) return json(response, 404, { message: 'Page not found.' });

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    return json(response, 405, { message: 'Method not allowed.' });
  }

  try {
    const [file, type] = asset;
    const data = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    console.error('Unable to read a Jarvis asset:', error.message);
    json(response, 500, { message: 'Could not load this Jarvis asset.' });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Jarvis is running at ${origin}`);
});
