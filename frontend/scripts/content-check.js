/**
 * npm run content:check
 *
 * Compares each page in src/content/pages.js with the git history of its
 * source file and prints what needs a human look:
 *   - the file changed after the page's recorded contentUpdatedAt — check
 *     whether its wording changed and, if so, bump the date;
 *   - the page has no contentUpdatedAt yet;
 *   - the page has open issues awaiting a decision.
 *
 * It never edits anything and never fails the build: a changed file often
 * means layout or code, not copy. Uncommitted edits count as "changed today".
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT_PAGES } from '../src/content/pages.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

const today = new Date().toISOString().slice(0, 10);
const lastChanged = (file) => {
  if (git('status', '--porcelain', '--', file)) return today;
  return git('log', '-1', '--format=%as', '--', file) || null;
};

const rows = CONTENT_PAGES.map((page) => {
  const changed = lastChanged(page.file);
  const notes = [];
  if (!page.contentUpdatedAt) notes.push('no contentUpdatedAt recorded');
  else if (changed && changed > page.contentUpdatedAt) notes.push(`file changed ${changed}, after recorded copy date — check the wording`);
  if (page.openIssues.length) notes.push(`${page.openIssues.length} open issue(s)`);
  return { path: page.path, type: page.type, recorded: page.contentUpdatedAt || '—', fileChanged: changed || '—', notes };
});

const pad = (s, n) => String(s).padEnd(n);
console.log('\nCONTENT CHECK — hand-written pages (src/content/pages.js)\n');
console.log(`${pad('Page', 20)}${pad('Type', 11)}${pad('Copy date', 12)}${pad('File changed', 14)}Notes`);
console.log('-'.repeat(100));
for (const r of rows) {
  console.log(`${pad(r.path, 20)}${pad(r.type, 11)}${pad(r.recorded, 12)}${pad(r.fileChanged, 14)}${r.notes.join('; ') || 'ok'}`);
}

const issues = CONTENT_PAGES.filter((p) => p.openIssues.length);
if (issues.length) {
  console.log('\nOpen issues awaiting a decision:');
  for (const p of issues) {
    for (const issue of p.openIssues) console.log(`  ${p.path}: ${issue}`);
  }
}
console.log('\nReview outcomes are recorded by admins at /admin/content.\n');
