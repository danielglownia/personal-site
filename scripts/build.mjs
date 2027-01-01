// Build the site: copy public/, fill the templates in src/ from content/, write dist/.
import { readFileSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const root = new URL('../', import.meta.url);
const path = (name) => fileURLToPath(new URL(name, root));

// Set the icon and the entry delay for each profile card.
const profileIcons = {
  github: '<i class="fab fa-github" aria-hidden="true"></i>',
  huggingface: '<span aria-hidden="true">🤗</span>',
  linkedin: '<i class="fab fa-linkedin-in" aria-hidden="true"></i>',
};
const delay = (index) => `fade-in-delay-${Math.min(index + 1, 4)}`;
const arrow =
  '<span class="link-card-arrow"><i class="fas fa-arrow-right" aria-hidden="true"></i></span>';
const newTab = 'target="_blank" rel="noopener noreferrer"';

// Escape text for HTML content and attributes.
const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

// Make one list item for each online profile.
const renderProfiles = (profiles) =>
  profiles
    .map(
      (profile, index) => `
                <li class="links-item fade-in ${delay(index)}">
                    <a href="${escapeHtml(profile.url)}" ${newTab} class="link-card" id="link-${profile.id}">
                        <span class="link-card-icon ${profile.id}">${profileIcons[profile.id] ?? ''}</span>
                        <span class="link-card-info">
                            <span class="link-card-name">${escapeHtml(profile.name)}</span>
                            <span class="link-card-desc">${escapeHtml(profile.description)}</span>
                        </span>
                        ${arrow}
                    </a>
                </li>`,
    )
    .join('');

// Make one article for each publication, with a real link for each source.
const renderPublications = (publications) =>
  publications
    .map((pub, index) => {
      const authors = pub.authors
        .map((author) =>
          author === pub.siteAuthor
            ? `<span class="pub-author-highlight">${escapeHtml(author)}</span>`
            : escapeHtml(author),
        )
        .join(', ');
      const links = [
        ['fas fa-external-link-alt', 'PubMed', `https://pubmed.ncbi.nlm.nih.gov/${pub.pmid}/`],
        ['fas fa-lock-open', 'PMC Free Article', `https://pmc.ncbi.nlm.nih.gov/articles/${pub.pmcid}/`],
        ['fas fa-fingerprint', `DOI: ${pub.doi}`, `https://doi.org/${pub.doi}`],
      ]
        .map(
          ([icon, label, url]) => `
                    <a href="${escapeHtml(url)}" ${newTab} class="pub-link"><i class="${icon}" aria-hidden="true"></i> ${escapeHtml(label)}</a>`,
        )
        .join('');
      return `
            <article class="pub-card fade-in ${delay(index)}" id="pub-${pub.id}">
                <div class="pub-card-meta">
                    <span class="pub-badge">${escapeHtml(pub.role)}</span>
                    <span class="pub-journal">${escapeHtml(pub.journal)}</span>
                    <time class="pub-year" datetime="${pub.year}">${pub.year}</time>
                </div>
                <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
                <p class="pub-authors">${authors}.</p>
                <p class="pub-abstract">${escapeHtml(pub.abstract)}</p>
                <div class="pub-links">${links}
                </div>
            </article>`;
    })
    .join('');

// Change a name such as "Orf GS" or "Hackett J Jr" to "G. S. Orf" or "J. Hackett Jr".
const formatAuthor = (author) => {
  const parts = author.match(/^(.+?) ([A-Z]+)(?: (\w+))?$/);
  if (!parts) throw new Error(`Write the author as "Family AB", not "${author}"`);
  const [, family, initials, suffix] = parts;
  return [...[...initials].map((initial) => `${initial}.`), family, suffix].filter(Boolean).join(' ');
};

// Describe the site, the person and the publications as one linked graph.
const makeHomeGraph = ({ url, person, profiles, publications }) => {
  const ids = { website: `${url}#website`, profile: `${url}#profile`, person: `${url}#person` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': ids.website, url, name: person.name },
      {
        '@type': 'ProfilePage',
        '@id': ids.profile,
        url,
        isPartOf: { '@id': ids.website },
        mainEntity: { '@id': ids.person },
      },
      {
        '@type': 'Person',
        '@id': ids.person,
        name: person.name,
        url,
        jobTitle: person.jobTitle,
        alumniOf: person.education.map((name) => ({ '@type': 'CollegeOrUniversity', name })),
        knowsAbout: person.topics,
        sameAs: [...profiles.map((profile) => profile.url), ...person.otherProfiles],
      },
      ...publications.map((pub) => ({
        '@type': 'ScholarlyArticle',
        '@id': `https://doi.org/${pub.doi}`,
        headline: pub.title,
        url: `https://doi.org/${pub.doi}`,
        sameAs: `https://pubmed.ncbi.nlm.nih.gov/${pub.pmid}/`,
        datePublished: pub.year,
        isPartOf: { '@type': 'Periodical', name: pub.journal },
        author: pub.authors.map((author) =>
          author === pub.siteAuthor
            ? { '@type': 'Person', '@id': ids.person, name: person.name }
            : { '@type': 'Person', name: formatAuthor(author) },
        ),
      })),
    ],
  };
};

// Escape each "<", so that text cannot close the script tag.
const renderJsonLd = (data) =>
  `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}\n    </script>`;

// Read an article. Write each front matter value as JSON, for example: title: "My title".
const readArticle = async (file, siteUrl) => {
  const source = await readFile(path(`content/writing/${file}`), 'utf8');
  const parts = source.match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
  if (!parts) throw new Error(`No front matter in ${file}`);
  const meta = Object.fromEntries(
    parts[1].split('\n').map((line) => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon), JSON.parse(line.slice(colon + 1))];
    }),
  );
  const slug = file.replace(/\.md$/, '');
  return {
    ...meta,
    slug,
    body: parts[2].trim(),
    url: `${siteUrl}writing/${slug}/`,
    markdownUrl: `${siteUrl}writing/${slug}.md`,
    imageUrl: siteUrl + meta.image,
  };
};

// Change a date such as "2026-11-25" to "Nov 25, 2026".
const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

// Read the image size from the header of a lossy WebP file.
const readWebpSize = (file) => {
  const header = readFileSync(file).subarray(0, 30);
  if (header.toString('latin1', 8, 16) !== 'WEBPVP8 ') {
    throw new Error(`Save ${file} as a lossy WebP file`);
  }
  return { width: header.readUInt16LE(26) & 0x3fff, height: header.readUInt16LE(28) & 0x3fff };
};

// Change Markdown to HTML. Give each image a size and alt text, and load all but the first one late.
const renderArticleText = (body) => {
  let images = 0;
  const marked = new Marked({
    renderer: {
      image({ href, text }) {
        if (!text) throw new Error(`No alt text for ${href}`);
        const { width, height } = readWebpSize(path(`public${href}`));
        const loading = images++ ? 'loading="lazy"' : 'fetchpriority="high"';
        return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}" width="${width}" height="${height}" ${loading}>`;
      },
    },
  });
  return marked.parse(body);
};

// Describe one article.
const makeArticleData = (article, { url, person }) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  '@id': `${article.url}#article`,
  mainEntityOfPage: article.url,
  headline: article.title,
  description: article.description,
  image: article.imageUrl,
  datePublished: article.datePublished,
  author: { '@type': 'Person', '@id': `${url}#person`, name: person.name, url },
  sameAs: article.mediumUrl,
});

// Make the Markdown version, with full image addresses.
const renderMarkdown = (article, { url, person }) => `# ${article.title}

> ${article.description}

- Author: ${person.name}
- Published: ${article.datePublished}
- Canonical URL: ${article.url}
- Also on Medium: ${article.mediumUrl}
- Topics: ${article.tags.join(', ')}

${article.body.replaceAll('](/', `](${url}`)}
`;

// Make one card for each article. The title opens the local page, and the source opens Medium.
const renderWriting = (articles) =>
  articles
    .map(
      (article, index) => `
                <article class="article-card fade-in ${delay(index)}" id="article-${article.slug}">
                    <div class="article-cover">
                        <img src="${escapeHtml(article.image)}" alt="" width="${article.imageWidth}" height="${article.imageHeight}" loading="lazy">
                    </div>
                    <div class="article-body">
                        <div class="article-meta">
                            <a href="${escapeHtml(article.mediumUrl)}" ${newTab} class="article-source" aria-label="Read ${escapeHtml(article.title)} on Medium"><i class="fab fa-medium" aria-hidden="true"></i> Medium</a>
                            <span class="article-meta-sep" aria-hidden="true">·</span>
                            <time datetime="${article.datePublished}">${formatDate(article.datePublished)}</time>
                            <span class="article-meta-sep" aria-hidden="true">·</span>
                            <span>${escapeHtml(article.readingTime)}</span>
                        </div>
                        <h3 class="article-title"><a href="/writing/${article.slug}/">${escapeHtml(article.title)}</a></h3>
                        <p class="article-dek">${escapeHtml(article.description)}</p>
                    </div>
                </article>`,
    )
    .join('');

// Make a short guide to the site for LLM tools. Only this file and the MCP server list the projects.
const renderLlmsText = ({ person, projects, publications }, articles) => {
  const item = (name, url, text) => `- [${name}](${url})${text ? `: ${text}` : ''}`;
  return `# ${person.name}

> ${person.description}

## Writing

${articles.map((article) => item(article.title, article.markdownUrl, article.description)).join('\n')}

## Publications

${publications.map((pub) => item(pub.title, `https://doi.org/${pub.doi}`, `${pub.role}, ${pub.journal}, ${pub.year}`)).join('\n')}

## Projects

${projects.map((project) => item(project.name, project.url, project.description)).join('\n')}
`;
};

// List only the HTML pages that the site has.
const renderSitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(({ url, lastmod }) => `  <url>\n    <loc>${escapeHtml(url)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`)
  .join('\n')}
</urlset>
`;

// Replace each marker. Stop the build if a marker has no value.
const fillMarkers = (template, values) =>
  template.replace(/<!-- build:([\w-]+) -->|\{\{([\w-]+)\}\}/g, (marker, block, text) => {
    const name = block ?? text;
    if (!(name in values)) throw new Error(`No value for the marker ${marker}`);
    return values[name];
  });

const site = JSON.parse(await readFile(path('content/site.json'), 'utf8'));
const homeTemplate = await readFile(path('src/index.html'), 'utf8');
const articleTemplate = await readFile(path('src/article.html'), 'utf8');

// Read all articles and put the newest one first.
const files = (await readdir(path('content/writing'))).filter((file) => file.endsWith('.md'));
const articles = (await Promise.all(files.map((file) => readArticle(file, site.url)))).sort((a, b) =>
  b.datePublished.localeCompare(a.datePublished),
);

const home = fillMarkers(homeTemplate, {
  url: escapeHtml(site.url),
  description: escapeHtml(site.person.description),
  'json-ld': renderJsonLd(makeHomeGraph(site)),
  profiles: renderProfiles(site.profiles),
  publications: renderPublications(site.publications),
  writing: renderWriting(articles),
});

await rm(path('dist'), { recursive: true, force: true });
await mkdir(path('dist'), { recursive: true });
await cp(path('public'), path('dist'), { recursive: true });
await writeFile(path('dist/index.html'), home);

for (const article of articles) {
  const page = fillMarkers(articleTemplate, {
    title: escapeHtml(article.title),
    description: escapeHtml(article.description),
    url: escapeHtml(article.url),
    'markdown-path': `/writing/${article.slug}.md`,
    'json-ld': renderJsonLd(makeArticleData(article, site)),
    'image-url': escapeHtml(article.imageUrl),
    'image-width': article.imageWidth,
    'image-height': article.imageHeight,
    date: article.datePublished,
    'date-text': formatDate(article.datePublished),
    'reading-time': escapeHtml(article.readingTime),
    'medium-url': escapeHtml(article.mediumUrl),
    topics: escapeHtml(article.tags.join(', ')),
    article: renderArticleText(article.body),
  });
  await mkdir(path(`dist/writing/${article.slug}`), { recursive: true });
  await writeFile(path(`dist/writing/${article.slug}/index.html`), page);
  await writeFile(path(`dist/writing/${article.slug}.md`), renderMarkdown(article, site));
}

await writeFile(path('dist/llms.txt'), renderLlmsText(site, articles));
await writeFile(path('dist/sitemap.xml'), renderSitemap([{ url: site.url, lastmod: site.dateModified }, ...articles]));
console.log('Built dist/');
