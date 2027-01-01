// Test the build output in dist/.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const html = await read('dist/index.html');
const site = JSON.parse(await read('content/site.json'));
const count = (text) => html.split(text).length - 1;

test('each marker has a value', () => {
  assert.doesNotMatch(html, /<!-- build:|\{\{/);
});

test('the metadata uses one identity sentence', () => {
  assert.equal(count(`content="${site.person.description}"`), 3);
  assert.doesNotMatch(html, /Data Scientist|urban analytics/);
});

test('the page has one canonical URL', () => {
  assert.equal(count('rel="canonical"'), 1);
  assert.ok(html.includes(`<link rel="canonical" href="${site.url}">`));
});

test('each publication has an article, a heading and three links', () => {
  for (const pub of site.publications) {
    const article = html.match(new RegExp(`<article[^>]*id="pub-${pub.id}"[\\s\\S]*?</article>`))[0];
    assert.match(article, /<h3 class="pub-title">/);
    assert.equal(article.match(/<a href="https:/g).length, 3);
    for (const id of [pub.doi, pub.pmid, pub.pmcid]) assert.ok(article.includes(`/${id}`));
    for (const author of pub.authors) assert.ok(article.includes(author));
  }
});

test('the profiles are a list', () => {
  const list = html.match(/<ul class="links-grid">[\s\S]*?<\/ul>/)[0];
  assert.equal(list.match(/<li /g).length, site.profiles.length);
  for (const profile of site.profiles) assert.ok(list.includes(`href="${profile.url}"`));
});

test('the page has the four original sections in order', () => {
  const sections = [...html.matchAll(/<section id="([\w-]+)"/g)].map((match) => match[1]);
  const nav = [...html.matchAll(/<a href="#([\w-]+)">/g)].map((match) => match[1]);
  assert.deepEqual(sections, ['intro', 'links', 'publications', 'writing']);
  assert.deepEqual(nav, sections);
});

test('the scroll animation does not hide content', () => {
  const rule = html.match(/\.fade-in \{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /opacity/);
  assert.ok(html.includes('prefers-reduced-motion: reduce'));
});

test('each CSS variable has a value', () => {
  const used = new Set([...html.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]));
  for (const name of used) assert.ok(html.includes(`${name}:`), `${name} has no value`);
});

test('the page does not refer to the old prompts', () => {
  assert.doesNotMatch(html, /prompt/i);
});

test('each internal link has a target', () => {
  for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('the crawl files are correct', async () => {
  const robots = await read('dist/robots.txt');
  const sitemap = await read('dist/sitemap.xml');
  assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${site.url}sitemap.xml`));
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), [site.url]);
  assert.match(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});
