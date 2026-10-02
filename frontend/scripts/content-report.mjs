#!/usr/bin/env node
/**
 * Content refresh report for the hand-written public pages listed in
 * src/content/content-registry.json.
 *
 *   npm run content:report            table + details
 *   npm run content:report -- --json  machine-readable
 *   npm run content:report -- --today=2027-01-15   (simulate a later date)
 *
 * Status:
 *   Needs update  a recorded issue says the content conflicts with the app, or
 *                 the source contains a definite defect (old brand name,
 *                 placeholder text, localhost URL, hard-coded "Last updated").
 *   Needs review  a recorded open question, the review interval for the page
 *                 type has passed, or a source file changed after the last
 *                 review. Age alone never makes content "needs update".
 *   Fresh         none of the above.
 *
 * Database-driven content (shops, products, services, categories) is covered by
 * the admin Content Health page (GET /api/v1/admin/content/health).
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'src/content/content-registry.json'), 'utf8'));
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? true];
}));
const today = args.today ? new Date(`${args.today}T00:00:00Z`) : new Date();
const DAY = 24 * 60 * 60 * 1000;

const git = (...gitArgs) => {
  try {
    return execFileSync('git', gitArgs, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

// Definite defects in hand-written content.
const SMELLS = [
  { re: /Last updated:\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}/i, text: 'hard-coded "Last updated" date (use <LastUpdated path=… />)' },
  { re: /\bShopNear\b/, text: 'old brand name "ShopNear"' },
  { re: /lorem ipsum|coming soon|\bTBD\b|\bTODO\b|example\.com|98765\s?43210/i, text: 'placeholder text' },
  { re: /https?:\/\/(localhost|127\.0\.0\.1)/i, text: 'localhost URL' },
];

const scanFile = (rel, currentYear) => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return [`missing source file ${rel}`];
  const text = fs.readFileSync(full, 'utf8');
  // Lines that configure the API address (env fallbacks) are code, not content.
  const contentText = text.split(/\r?\n/).filter((line) => !/API_BASE|API_URL|process\.env/.test(line)).join('\n');
  const found = SMELLS.filter((s) => s.re.test(contentText)).map((s) => `${rel}: ${s.text}`);
  // Years older than last year in visible strings deserve a look (not an error).
  const years = [...text.matchAll(/(?<![\d.#/-])(20[1-9]\d)(?![\d.-])/g)].map((m) => Number(m[1]))
    .filter((y) => y < currentYear - 1);
  return { defects: found, oldYears: [...new Set(years)] };
};

const reviewed = (page) => new Date(`${page.lastReviewed}T00:00:00Z`);

const rows = registry.pages.map((page) => {
  const rule = registry.reviewRules[page.type] || { reviewEveryDays: 180 };
  const defects = [];
  const reviewReasons = [];

  for (const issue of page.issues || []) {
    (issue.severity === 'needs-update' ? defects : reviewReasons).push(issue.text);
  }

  for (const rel of page.files) {
    const scan = scanFile(rel, today.getUTCFullYear());
    if (Array.isArray(scan)) { defects.push(...scan); continue; }
    defects.push(...scan.defects);
    if (scan.oldYears.length) reviewReasons.push(`${rel}: mentions ${scan.oldYears.join(', ')} — check it is still accurate`);

    const lastCommit = git('log', '-1', '--format=%cI', '--', rel);
    if (lastCommit && new Date(lastCommit) > new Date(reviewed(page).getTime() + DAY)) {
      reviewReasons.push(`${rel} changed on ${lastCommit.slice(0, 10)}, after the last review`);
    }
  }

  const daysSinceReview = Math.floor((today - reviewed(page)) / DAY);
  const nextReview = new Date(reviewed(page).getTime() + rule.reviewEveryDays * DAY).toISOString().slice(0, 10);
  if (daysSinceReview > rule.reviewEveryDays) {
    reviewReasons.push(`last reviewed ${daysSinceReview} days ago (${page.type}: every ${rule.reviewEveryDays} days) — check it, then update lastReviewed`);
  }

  const status = defects.length ? 'Needs update' : reviewReasons.length ? 'Needs review' : 'Fresh';
  return { path: page.path, title: page.title, type: page.type, lastUpdated: page.lastUpdated, lastReviewed: page.lastReviewed, nextReview, status, defects, reviewReasons };
});

// Duplicate meta descriptions across the static pages.
const configText = fs.readFileSync(path.join(root, 'src/seo/config.js'), 'utf8');
const descriptions = [...configText.matchAll(/'(\/[a-z-]*)':\s*{\s*title:[^}]*?description:\s*(?:'([^']+)'|DEFAULT_DESCRIPTION)/g)]
  .map((m) => ({ path: m[1], description: m[2] || 'DEFAULT_DESCRIPTION' }));
const seen = new Map();
const duplicateDescriptions = [];
for (const d of descriptions) {
  const key = d.description.toLowerCase().trim();
  if (seen.has(key)) duplicateDescriptions.push(`${seen.get(key)} and ${d.path} share a meta description`);
  else seen.set(key, d.path);
}

if (args.json) {
  console.log(JSON.stringify({ generatedAt: today.toISOString(), pages: rows, duplicateDescriptions }, null, 2));
} else {
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`\nCONTENT REFRESH REPORT  (${today.toISOString().slice(0, 10)})\n`);
  console.log(`${pad('Page', 38)}${pad('Type', 12)}${pad('Updated', 12)}${pad('Reviewed', 12)}${pad('Next review', 13)}Status`);
  console.log('-'.repeat(100));
  for (const r of rows) {
    console.log(`${pad(r.path, 38)}${pad(r.type, 12)}${pad(r.lastUpdated, 12)}${pad(r.lastReviewed, 12)}${pad(r.nextReview, 13)}${r.status}`);
  }
  for (const r of rows.filter((x) => x.status !== 'Fresh')) {
    console.log(`\n${r.path} — ${r.status}`);
    r.defects.forEach((t) => console.log(`  ✗ ${t}`));
    r.reviewReasons.forEach((t) => console.log(`  ? ${t}`));
  }
  console.log(`\nMeta descriptions checked: ${descriptions.length}; duplicates: ${duplicateDescriptions.length ? duplicateDescriptions.join('; ') : 'none'}`);
  const count = (s) => rows.filter((r) => r.status === s).length;
  console.log(`\n${rows.length} pages — ${count('Fresh')} fresh, ${count('Needs review')} need review, ${count('Needs update')} need update.\n`);
}

if (args.strict && rows.some((r) => r.status === 'Needs update')) process.exitCode = 1;
