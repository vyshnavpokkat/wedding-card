import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve('dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });

console.log('Netlify site generated in dist/');
