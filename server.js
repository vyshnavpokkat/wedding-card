import http from 'node:http';
import { createReadStream } from 'node:fs';
import { appendFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.join(root, 'public');
const dataRoot = process.env.DATA_DIR || path.join(root, '.data');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg'
};

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 12000) throw new Error('Request too large');
  }
  return JSON.parse(body);
}

async function submitRsvp(request, response) {
  let values;
  try {
    values = await readBody(request);
  } catch {
    return json(response, 400, { error: 'Invalid submission.' });
  }
  if (!values || typeof values !== 'object') return json(response, 400, { error: 'Invalid submission.' });
  if (values.website) return json(response, 200, { ok: true });
  const name = typeof values.name === 'string' ? values.name.trim() : '';
  if (!name || name.length > 100) return json(response, 400, { error: 'Enter a name.' });
  if (!['yes', 'no'].includes(values.attendance)) return json(response, 400, { error: 'Choose attendance.' });
  const entry = { name, submittedAt: new Date().toISOString(), attendance: values.attendance };
  try {
    await mkdir(dataRoot, { recursive: true });
    await appendFile(path.join(dataRoot, 'rsvp.jsonl'), JSON.stringify(entry) + '\n', { mode: 0o600 });
    return json(response, 200, { ok: true });
  } catch {
    return json(response, 500, { error: 'Unable to save submission.' });
  }
}

const server = http.createServer(async (request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  if (request.method === 'POST' && pathname === '/api/rsvp') {
    await submitRsvp(request, response);
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405).end();
    return;
  }
  const file = path.resolve(publicRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(publicRoot + path.sep)) {
    response.writeHead(404).end();
    return;
  }
  let info;
  try {
    info = await stat(file);
    if (!info.isFile()) throw new Error('Not a file');
  } catch {
    response.writeHead(404).end();
    return;
  }
  const headers = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
  let start = 0;
  let end = info.size - 1;
  let status = 200;
  if (range) {
    start = Number(range[1]);
    end = range[2] ? Math.min(Number(range[2]), end) : end;
    if (start > end || start >= info.size) {
      response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }).end();
      return;
    }
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
  }
  headers['Content-Length'] = end - start + 1;
  response.writeHead(status, headers);
  if (request.method === 'HEAD' || info.size === 0) response.end();
  else createReadStream(file, { start, end }).pipe(response);
});

server.listen(Number(process.env.PORT || 4173), process.env.HOST || '127.0.0.1', () => {
  const address = server.address();
  console.log(`Invitation running at http://${address.address}:${address.port}`);
});
