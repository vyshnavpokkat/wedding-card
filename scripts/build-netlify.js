import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve('dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });

const index = path.join(output, 'index.html');
const html = await readFile(index, 'utf8');
const form = '<form id="rsvp-form" method="post">';
if (!html.includes(form)) throw new Error('RSVP form not found in index.html');
await writeFile(index, html.replace(
  form,
  '<form id="rsvp-form" name="rsvp" method="post" data-netlify="true" data-submit-mode="netlify">'
));
console.log('Netlify site generated in dist/');
