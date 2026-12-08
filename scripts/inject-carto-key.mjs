#!/usr/bin/env node
// Replaces the __CARTO_API_KEY__ placeholder in js/data.js with CARTO_API_KEY
// from the environment. Runs as the Cloudflare Pages build command so the raw
// key never lands in git history. Local dev (npm start) serves the
// placeholder as-is; tiles are referer-restricted to biopreparednessmap.org
// anyway, so localhost never got real tiles either way.
import { readFileSync, writeFileSync } from 'node:fs';

const PLACEHOLDER = '__CARTO_API_KEY__';
const TARGET = new URL('../js/data.js', import.meta.url);
const IS_CF_PAGES = process.env.CF_PAGES === '1';

const key = process.env.CARTO_API_KEY;
if (!key) {
  if (IS_CF_PAGES) {
    console.error('ERROR: CARTO_API_KEY is required in Cloudflare Pages builds.');
    process.exit(1);
  }
  console.log('CARTO_API_KEY not set; leaving placeholder in js/data.js.');
  process.exit(0);
}

const before = readFileSync(TARGET, 'utf8');
if (!before.includes(PLACEHOLDER)) {
  if (IS_CF_PAGES) {
    console.error('ERROR: __CARTO_API_KEY__ placeholder not found in js/data.js.');
    process.exit(1);
  }
  console.log('No CARTO_API_KEY placeholder found in js/data.js; nothing to inject.');
  process.exit(0);
}

writeFileSync(TARGET, before.split(PLACEHOLDER).join(key));
console.log('Injected CARTO_API_KEY into js/data.js.');
