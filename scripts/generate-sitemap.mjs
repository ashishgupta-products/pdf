import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteUrl = 'https://simpletoolss.vercel.app';

const catalogSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'catalog.ts'), 'utf8');
const routerSrc = fs.readFileSync(path.join(rootDir, 'src', 'utils', 'router.ts'), 'utf8');
const blogSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'blogPosts.ts'), 'utf8');

// Extract canonical slug overrides from router.ts
const canonicalSlugs = {};
const canonicalBlockMatch = /const CANONICAL_SLUGS[^=]*=\s*\{([\s\S]*?)\};/.exec(routerSrc);
if (canonicalBlockMatch) {
  for (const m of canonicalBlockMatch[1].matchAll(/'([^']+)':\s*'([^']+)'/g)) {
    canonicalSlugs[m[1]] = m[2];
  }
}

// Extract category IDs from CATEGORIES array
const categoriesBlockMatch = /export const CATEGORIES[^=]*=\s*\[([\s\S]*?)\];/.exec(catalogSrc);
const categoryIds = [];
if (categoriesBlockMatch) {
  for (const m of categoriesBlockMatch[1].matchAll(/id:\s*'([^']+)'/g)) {
    categoryIds.push(m[1]);
  }
}

// Extract implemented tool IDs from TOOLS array
const toolsBlockMatch = /export const TOOLS[^=]*=\s*\[([\s\S]*?)\];/.exec(catalogSrc);
const toolIds = [];
if (toolsBlockMatch) {
  for (const m of toolsBlockMatch[1].matchAll(/id:\s*'([^']+)'[\s\S]{0,400}?implemented:\s*true/g)) {
    toolIds.push(m[1]);
  }
}

// Extract blog slugs from BLOG_POSTS array
const blogSlugs = [];
for (const m of blogSrc.matchAll(/slug:\s*'([^']+)'/g)) {
  blogSlugs.push(m[1]);
}

const today = new Date().toISOString().slice(0, 10);

const urlEntries = [
  { loc: `${siteUrl}/`, priority: '1.0', changefreq: 'weekly' },
  { loc: `${siteUrl}/blog/`, priority: '0.7', changefreq: 'weekly' },
  { loc: `${siteUrl}/privacy/`, priority: '0.5', changefreq: 'monthly' },
  { loc: `${siteUrl}/contact/`, priority: '0.5', changefreq: 'monthly' },
  ...categoryIds.map((id) => ({
    loc: `${siteUrl}/${id}/`,
    priority: '0.8',
    changefreq: 'weekly',
  })),
  ...toolIds.map((id) => ({
    loc: `${siteUrl}/tools/${canonicalSlugs[id] ?? id}/`,
    priority: '0.7',
    changefreq: 'monthly',
  })),
  ...blogSlugs.map((slug) => ({
    loc: `${siteUrl}/blog/${slug}/`,
    priority: '0.6',
    changefreq: 'monthly',
  })),
];

// Deduplicate preserving first entry
const seen = new Set();
const uniqueEntries = urlEntries.filter((entry) => {
  if (seen.has(entry.loc)) return false;
  seen.add(entry.loc);
  return true;
});

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...uniqueEntries.map(
    (e) =>
      `  <url><loc>${e.loc}</loc><lastmod>${today}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`
  ),
  '</urlset>',
  '',
].join('\n');

fs.mkdirSync(path.join(rootDir, 'public'), { recursive: true });
fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), xml, 'utf8');
console.log(`Generated public/sitemap.xml with ${uniqueEntries.length} canonical URLs.`);
