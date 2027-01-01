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

test('the site uses one main address', async () => {
  const files = [html, await read('dist/robots.txt'), await read('dist/sitemap.xml')];
  assert.equal(site.url, 'https://glownia.ai/');
  for (const file of files) assert.doesNotMatch(file, /www\.glownia\.ai/);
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

// Read the JSON-LD and the text that a reader can see.
const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
const graph = JSON.parse(scripts[0][1])['@graph'];
const node = (type) => graph.find((item) => item['@type'] === type);
const visibleText = html
  .slice(html.indexOf('<body'))
  .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  .replace(/<[^>]+>/g, '')
  .replaceAll('&amp;', '&')
  .replace(/\s+/g, ' ')
  .toLowerCase();

test('the JSON-LD is one safe block in the head', () => {
  assert.equal(scripts.length, 1);
  assert.ok(html.indexOf('application/ld+json') < html.indexOf('</head>'));
  assert.doesNotMatch(scripts[0][1], /</);
  assert.deepEqual(
    graph.map((item) => item['@type']),
    ['WebSite', 'ProfilePage', 'Person', 'ScholarlyArticle'],
  );
});

test('each JSON-LD reference has a target', () => {
  const ids = new Set(graph.map((item) => item['@id']));
  assert.equal(ids.size, graph.length);
  for (const id of [node('ProfilePage').isPartOf, node('ProfilePage').mainEntity]) {
    assert.ok(ids.has(id['@id']));
  }
});

test('each JSON-LD fact is also on the page', () => {
  const person = node('Person');
  const facts = [
    person.name,
    person.jobTitle,
    ...person.alumniOf.map((school) => school.name),
    ...person.knowsAbout,
  ];
  for (const fact of facts) assert.ok(visibleText.includes(fact.toLowerCase()), fact);
  for (const url of person.sameAs) assert.ok(html.includes(`href="${url}`), url);

  const pub = node('ScholarlyArticle');
  for (const fact of [pub.headline, pub.isPartOf.name, pub.datePublished]) {
    assert.ok(visibleText.includes(fact.toLowerCase()), fact);
  }
  for (const url of [pub.url, pub.sameAs]) assert.ok(html.includes(`href="${url}"`), url);
});

test('the JSON-LD lists all 26 authors in the published order', () => {
  const { author } = node('ScholarlyArticle');
  assert.equal(author.length, 26);
  assert.deepEqual(author[10], {
    '@type': 'Person',
    '@id': node('Person')['@id'],
    name: 'Daniel Glownia',
  });
  assert.equal(author.filter((item) => item['@id']).length, 1);
  site.publications[0].authors.forEach((name, index) => {
    assert.ok(visibleText.includes(name.toLowerCase()), name);
    assert.ok(author[index].name.includes(name.split(' ')[0]), name);
  });
  assert.equal(author[0].name, 'J. Yamaguchi');
  assert.equal(author[12].name, 'J. Hackett Jr');
});

// Read both article pages and the files for LLM tools.
const slugs = ['context-is-the-new-pre-workout', 'your-automation-just-got-a-brain'];
const llms = await read('dist/llms.txt');
const sitemap = await read('dist/sitemap.xml');
const pages = await Promise.all(
  slugs.map(async (slug) => ({
    slug,
    url: `${site.url}writing/${slug}/`,
    html: await read(`dist/writing/${slug}/index.html`),
    markdown: await read(`dist/writing/${slug}.md`),
  })),
);

test('each article page has one heading, a date, a canonical URL and a Markdown link', () => {
  for (const { slug, url, html: page } of pages) {
    assert.doesNotMatch(page, /<!-- build:|\{\{/);
    assert.equal(page.match(/<h1/g).length, 1);
    assert.match(page, /<time datetime="\d{4}-\d{2}-\d{2}">/);
    assert.ok(page.includes(`<link rel="canonical" href="${url}">`));
    assert.ok(page.includes(`<link rel="alternate" type="text/markdown" href="/writing/${slug}.md">`));
  }
});

test('each article page has one BlogPosting, and its facts are on the page', () => {
  for (const { url, html: page } of pages) {
    const blocks = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(blocks.length, 1);
    const post = JSON.parse(blocks[0][1]);
    assert.equal(post['@type'], 'BlogPosting');
    assert.equal(post.mainEntityOfPage, url);
    assert.equal(post.author['@id'], node('Person')['@id']);
    const body = page.slice(page.indexOf('<body'));
    for (const fact of [post.headline, post.description, post.datePublished, post.author.name, post.sameAs]) {
      assert.ok(body.includes(fact), fact);
    }
  }
});

test('each article image exists and has alt text and a size', async () => {
  for (const { html: page } of pages) {
    const images = [...page.matchAll(/<img src="([^"]+)" alt="([^"]+)" width="(\d+)" height="(\d+)"/g)];
    assert.equal(images.length, page.match(/<img /g).length);
    for (const [, src, alt] of images) {
      assert.ok(alt.length > 40, src);
      await read(`dist${src}`);
    }
  }
});

test('each Markdown version has the title, the date, the canonical URL and full addresses', () => {
  for (const { url, markdown } of pages) {
    assert.match(markdown, /^# .+\n\n> .+\n/);
    assert.match(markdown, /- Published: \d{4}-\d{2}-\d{2}/);
    assert.ok(markdown.includes(`- Canonical URL: ${url}`));
    assert.doesNotMatch(markdown, /\]\(\//);
  }
});

test('the home page cards link to the local page and to Medium', () => {
  for (const { slug } of pages) {
    const card = html.match(new RegExp(`<article[^>]*id="article-${slug}"[\\s\\S]*?</article>`))[0];
    assert.ok(card.includes(`<h3 class="article-title"><a href="/writing/${slug}/">`));
    assert.match(card, /<a href="https:\/\/medium\.com\/@dglownia\//);
  }
});

test('llms.txt and the sitemap list only files that exist', async () => {
  const urls = [...`${llms}\n${sitemap}`.matchAll(/https:\/\/glownia\.ai\/[^)<\s]*/g)].map((match) => match[0]);
  for (const { slug, url } of pages) {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
    assert.ok(llms.includes(`${site.url}writing/${slug}.md`));
  }
  for (const url of urls) {
    const file = url.replace(site.url, 'dist/');
    await read(file.endsWith('/') ? `${file}index.html` : file);
  }
});

test('only llms.txt lists the projects', () => {
  for (const { name, url } of site.projects) {
    assert.ok(llms.includes(`[${name}](${url})`));
    assert.ok(!html.includes(name), name);
  }
});

test('the crawl files are correct', async () => {
  const robots = await read('dist/robots.txt');
  assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${site.url}sitemap.xml`));
  assert.equal(sitemap.match(/<loc>/g).length, 1 + pages.length);
  assert.ok(sitemap.includes(`<loc>${site.url}</loc>`));
  assert.match(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});
