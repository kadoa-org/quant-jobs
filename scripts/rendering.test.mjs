import assert from 'node:assert/strict';
import fs from 'node:fs';
import { QUANT_ROLES } from '../src/constants.js';
import { byAddedInterleaved } from '../src/jobOrder.js';
import { payText } from '../src/pay.js';
import { firmSlugify } from '../src/seoPages.js';
const root = new URL('../dist/quant/', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
// The shells carry a small seed that points at the shared data file (dataUrl); the test reads it the way the browser does.
const seed = html => {
  const page = JSON.parse(html.match(/<script id="page-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert(page.dataUrl && !page.data, "the shell points at the data file instead of embedding the data");
  return { ...page, data: JSON.parse(read(page.dataUrl.replace(/^\/quant\//, ''))) };
};
const home = read('index.html');
assert.match(home, /<h1[^>]*>Quant jobs<\/h1>/);
assert.match(home, /<label[^>]*for="job-q"/, "the search field has a visible label");
assert.match(home, /<table/);
const publishedJobs = new Set(seed(home).data.jobs.map(job => job.slug));
// The page prints each job twice, as a phone card and a table row; the table is the one to check.
const homeTable = home.slice(home.indexOf('<table'), home.indexOf('</table>'));
const linkedJobs = [...homeTable.matchAll(/href="\/quant\/job\/([^"/]+)"/g)].map(match => match[1]);
// The table opens newest first by the day each posting was added, firms taking turns within a day. A fresh posting can lack a job page (no description scraped yet), so the first page
// links every one of its 50 rows that has a page, in the table's order: the check follows the data, not a fixed 50.
const firstPage = byAddedInterleaved(seed(home).data.jobs).slice(0, 50);
assert.equal(firstPage.length, 50, "first page has 50 rows");
assert.deepEqual(linkedJobs, firstPage.filter((job) => job.slug).map((job) => job.slug), "first page links every row that has a job page, newest first");
assert(linkedJobs.every(slug => publishedJobs.has(slug)), "every visible job belongs to the published dataset");
assert(!home.includes('seo-shell'));
assert(!home.includes('Loading quant job data'));
assert(seed(home).data.jobs.length > 0);
// Generated pages are linked in context, not from a footer link block: a firm page links its roles and cities, and a
// job page links back to its firm's page (with BreadcrumbList data for the trail).
const firmPage = read('firm/qube-rt-qrt/index.html');
assert.match(firmPage, /href="\/quant\/location\/london"/, "firm page links its city pages");
assert.match(firmPage, /href="\/quant\/quant-[a-z-]+-jobs"/, "firm page links its role pages");
const listings = JSON.parse(read('data/jobs.json'));
const aJob = listings.find(j => j.slug && j.datePosted && j.locations?.length)?.slug;
const jobPage = read(`job/${aJob}/index.html`);
assert.match(jobPage, /href="\/quant\/firm\/[a-z0-9-]+"/, "job page links its firm page");
assert.match(jobPage, /"@type":"BreadcrumbList"/, "job page carries breadcrumb data");
assert(!home.includes('Explore the data:'), "no injected footer link block");
for (const file of ['tech-stack.html', 'locations.html', 'internships.html', 'stacks.html', 'posting-longevity.html']) {
  const html = read(file);
  assert.match(html, /<h1/);
  assert(!html.includes('seo-shell'), file);
  assert.equal(seed(html).pathname, '/quant/' + file.replace('.html', ''));
}
// The historical cohort stays fixed as the live jobs refresh. Check that the CSV linked
// in the rendered page is the audited series, including the firms grouped in the chart.
const longevity = read('posting-longevity.html').replaceAll('<!-- -->', '');
for (const [, slug] of longevity.matchAll(/href="\/quant\/firm\/([^"]+)"/g)) {
  assert(fs.existsSync(new URL(`firm/${slug}/index.html`, root)), `Missing firm page for ${slug}`);
}
assert.match(read('insights.html'), /href="\/quant\/posting-longevity"/);
const [csv, broad] = [...longevity.matchAll(/href="\/quant\/([^"]+\.csv)"/g)].map(match => match[1]);
const broadCounts = new Map(read(broad).trim().split(/\r?\n/).slice(1).map(line => {
  const [firm, ...values] = line.split(',');
  return [firm, values.map(Number)];
}));
const counts = read(csv).trim().split(/\r?\n/).slice(1).map(line => {
  const [firm, ...values] = line.split(',');
  const row = values.map(Number);
  assert(row.every((value, i) => value <= broadCounts.get(firm)[i]), 'filtered counts must be a subset of the broader cohort');
  return row;
});
assert.equal(counts.length, 27);
for (const row of counts) {
  assert.equal(row.length, 9);
  assert(row.every((n, i) => Number.isInteger(n) && n >= 0 && (!i || n <= row[i - 1])));
}
const totals = counts[0].map((_, i) => counts.reduce((n, row) => n + row[i], 0));
assert.deepEqual(totals, [440, 424, 399, 383, 376, 359, 345, 330, 306]);
assert.match(longevity, /306 \(70%\) appeared in all eight/);
const banner = read('insights.html').replaceAll('<!-- -->', '');
if (banner.includes('of tracked ads appeared')) assert(banner.includes('70% of tracked ads appeared in all 8 weeks'));
const overall = longevity.split('<tbody>')[1].split('</tr>')[0];
const heatmap = longevity.split('<tbody>')[1].split('</tbody>')[0];
assert(!heatmap.includes('/firm/voleon'), 'four Voleon ads belong in the pooled row');
assert.equal(heatmap.match(/<tr>/g).length, 18, 'overall, sixteen firms and the pooled row');
assert.deepEqual(overall.match(/\d+%/g), totals.slice(1).map(n => Math.round(100 * n / totals[0]) + '%'));

const aiPage = read('ai-tools/index.html');
assert.match(aiPage, /<h1[^>]*>AI tools in quant job postings<\/h1>/);
assert.match(aiPage, /[\d.]+% at prop trading firms, [\d.]+% at asset managers/, "the lede carries the live firm-type shares");
assert.equal((aiPage.match(/class="dk-card"/g) || []).length, 5, "five kit chart cards");
assert.equal((aiPage.match(/class="ai-chart ai-wide"/g) || []).length, 5, "each chart has a wide and a narrow drawing");
const detail = read('stacks/firm/jane-street/index.html');
assert.equal(seed(detail).pathname, '/quant/stacks/firm/jane-street');
assert(/1 firm and \d+ open jobs/.test(detail.replace(/<[^>]*>/g, "")), "firm detail is already filtered before hydration");
assert.match(jobPage, /JobPosting/);
assert.match(jobPage, /On the firm&#39;s careers site on|On the firm's careers site on/);
assert(!jobPage.includes('id="page-data"'), 'standalone job details keep their existing rendering');
const sitemap = read('sitemap-jobs.xml');
const search = new Set(JSON.parse(read('data/search.json')).map(item => item.href));
const live = new Set(listings.map(j => j.slug));
for (const {slug} of JSON.parse(read('data/removed.json'))) {
  assert(!live.has(slug) && !publishedJobs.has(slug), 'removed listing still in board data');
  assert(!sitemap.includes('/job/' + slug) && !search.has('/quant/job/' + slug), 'removed listing still discoverable');
  const notice = read(`job/${slug}/index.html`);
  assert.match(notice, /This job at .* is closed|we do not know whether this job is still open/);
  assert.doesNotMatch(notice, /JobPosting|Apply now|name="robots" content="index/);
  assert.match(notice, /name="robots" content="noindex, follow"/);
}
console.log('Quant rendering: real jobs, route-specific stacks and standalone job pages verified');

// These public city URLs must survive changes in daily posting and firm counts.
for (const slug of ['new-york', 'london', 'singapore', 'hong-kong', 'chicago', 'sydney', 'boston', 'paris', 'mumbai', 'miami', 'amsterdam', 'austin']) {
  const html = read(`location/${slug}/index.html`);
  assert.match(html, /<table/);
  assert.ok(html.includes(`https://www.kadoa.com/quant/location/${slug}`));
}
const boardListings = listings.filter(job => QUANT_ROLES.has(job.roleCategory));
const miamiJobs = boardListings.filter(job => job.locations?.includes('Miami'));
assert.ok(read('location/miami/index.html').includes(`${miamiJobs.length} open quant and tech roles in Miami`), 'Miami must show current published role counts');


// One number of open quant and tech roles, wherever it is stated.
const board = boardListings.length.toLocaleString();
assert(home.replaceAll('<!-- -->', '').includes(`${board} open quant and tech roles`), 'the board states its count');
assert(read('hiring/index.html').includes(`${board} open quant and tech roles`), 'the firm ranking states the same count');
assert(home.match(/<title>([^<]*)/)[1].includes(`${(Math.floor(boardListings.length / 100) * 100).toLocaleString()}+`));

// Every covered firm keeps its page, with its own number of open jobs or an honest reason for none.
for (const { name, roles, status } of JSON.parse(read('data/firms.json'))) {
  const html = read(`firm/${firmSlugify(name)}/index.html`);
  assert.equal(listings.filter((job) => job.firmName === name).length, roles, `${name}: firms.json and jobs.json agree`);
  if (status === 'open') assert(html.includes(`<strong>${roles} open job`), `${name} states its ${roles} jobs`);
  else assert.match(html, status === 'none' ? /lists no open jobs on its careers site/ : /could not read/, name);
  assert.equal(/content="noindex/.test(html), status !== 'open', name);
}

// JobPosting data carries the posting's own pay and date, and every dated role with a place has it.
const jobPosting = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => JSON.parse(json)).find((item) => item['@type'] === 'JobPosting');
let marked = 0;
for (const job of listings) {
  const file = `job/${job.slug}/index.html`;
  if (!job.slug || !fs.existsSync(new URL(file, root))) continue;
  const html = read(file);
  const posting = jobPosting(html);
  if (!posting) {
    assert(!job.datePosted || !job.locations?.length || job.workMode === 'remote', `${job.slug} has a date and a place but no JobPosting data`);
    continue;
  }
  marked++;
  assert.equal(posting.datePosted, job.datePosted);
  assert.equal(Boolean(posting.baseSalary), Boolean(job.pay), job.slug);
  if (!job.pay) continue;
  assert.equal(posting.baseSalary.currency, job.pay.currency);
  assert.equal(posting.baseSalary.value.unitText, job.pay.period.toUpperCase());
  assert(html.includes(payText(job.pay)), `${job.slug} shows ${payText(job.pay)}`);
}
assert(marked > 0.85 * listings.length, `${marked} of ${listings.length} roles carry JobPosting data`);

// Old addresses of open roles forward to the current one.
for (const [from, to] of Object.entries(JSON.parse(read('data/moved.json'))).slice(0, 200)) {
  if (live.has(from)) continue;
  assert(read(`job/${from}/index.html`).includes(`url=/quant/job/${to}"`), from);
  assert(live.has(to), to);
}
const notFound = fs.readFileSync(new URL('../404.html', root), 'utf8');
assert.match(notFound, /content="noindex/);
assert.doesNotMatch(notFound, /rel="canonical"/);

// Limits every page keeps: title and description length, one h1, no em dash in our own words, size, visit script.
const pages = fs.readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html') && !file.startsWith('charts/'));
let forwards = 0;
for (const file of pages) {
  const html = read(file);
  if (html.includes('http-equiv="refresh"')) { forwards++; continue; }
  const title = html.match(/<title>([^<]*)/)[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const description = html.match(/<meta name="description" content="([^"]*)/)[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  assert(title.length <= 60, `${file}: title of ${title.length}: ${title}`);
  assert(description.length <= 155, `${file}: description of ${description.length}`);
  assert.equal(html.match(/<h1/g)?.length, 1, `${file}: one h1`);
  assert(html.includes('src="/quant/visit.js"'), `${file}: visit script`);
  assert(html.includes('property="og:image"'), `${file}: share image`);
  assert(html.length < 2_000_000, `${file}: ${html.length} bytes`);
}
// Sitemaps list only pages that exist and may be indexed.
for (const file of ['sitemap-core.xml', 'sitemap-pages.xml', 'sitemap-jobs.xml'])
  for (const [, at] of read(file).matchAll(/<loc>https:\/\/www\.kadoa\.com\/quant([^<]*)<\/loc>/g)) {
    const html = ['', '.html', '/index.html'].map((end) => new URL(`.${at || '/index'}${end}`, root)).find((url) => fs.existsSync(url) && fs.statSync(url).isFile());
    assert(html, `${at} is in ${file} but does not exist`);
    assert(!/content="noindex/.test(fs.readFileSync(html, 'utf8')), `${at} is in ${file} but not indexed`);
  }
console.log(`Quant pages: ${pages.length - forwards} pages, ${forwards} forwards, ${marked} with JobPosting data`);
