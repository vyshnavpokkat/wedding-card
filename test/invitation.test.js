import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { countdownText, weddingTime } from '../public/countdown.js';

test('countdown uses the wedding time and handles past dates', () => {
  const duration = (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000;
  assert.equal(countdownText(weddingTime - duration), '2 days 3 hours 4 min 5 sec');
  assert.equal(countdownText(weddingTime), 'January 19, 2027 · 5:00 PM');
  assert.equal(countdownText(weddingTime + 1000), 'January 19, 2027 · 5:00 PM');
});

test('server validates and privately saves submissions', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'invitation-test-'));
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: directory },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const address = await new Promise((resolve, reject) => {
      let output = '';
      server.stdout.on('data', chunk => {
        output += chunk;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) resolve(match[0]);
      });
      server.on('error', reject);
      server.on('exit', code => reject(new Error(`Server exited: ${code}`)));
    });
    const post = (route, data) => fetch(address + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    assert.equal((await fetch(address)).status, 200);
    assert.equal((await post('/api/rsvp', { name: 'Test' })).status, 400);
    assert.equal((await post('/api/rsvp', { name: ' Test ', attendance: 'yes' })).status, 200);
    const rsvp = JSON.parse(await readFile(path.join(directory, 'rsvp.jsonl'), 'utf8'));
    assert.equal(rsvp.name, 'Test');
    assert.equal(rsvp.attendance, 'yes');
    assert.equal((await fetch(address + '/.data/rsvp.jsonl')).status, 404);
  } finally {
    server.kill();
    await rm(directory, { recursive: true, force: true });
  }
});
