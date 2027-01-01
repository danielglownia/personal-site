// Build the site: copy public/, fill src/index.html from content/site.json, write dist/.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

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
const template = await readFile(path('src/index.html'), 'utf8');

const home = fillMarkers(template, {
  url: escapeHtml(site.url),
  description: escapeHtml(site.person.description),
  'json-ld': renderJsonLd(makeHomeGraph(site)),
  profiles: renderProfiles(site.profiles),
  publications: renderPublications(site.publications),
});

await rm(path('dist'), { recursive: true, force: true });
await mkdir(path('dist'), { recursive: true });
await cp(path('public'), path('dist'), { recursive: true });
await writeFile(path('dist/index.html'), home);
await writeFile(path('dist/sitemap.xml'), renderSitemap([{ url: site.url, lastmod: site.dateModified }]));
console.log('Built dist/');
