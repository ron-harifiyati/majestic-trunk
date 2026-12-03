/* Local experience and dining detail studies. These routes never enter the sitemap. */
module.exports = function detailPreviews({ experiences, dining, originals, write, esc, photo, linkIcon }) {
  const icon = linkIcon();
  const designs = [
    { slug: 'editorial', number: 1, title: 'The open editorial', description: 'An open reading flow, with the story, highlights and practical details clearly separated.' },
    { slug: 'guide', number: 2, title: 'The compact guide', description: 'Tabbed details for a shorter page, with a clear enquiry panel.' },
    { slug: 'overview', number: 3, title: 'Photo-led overview', description: 'An image-led overview with expandable details and clear next steps.' },
  ];
  const escapeHtml = esc;
  const paragraphs = values => values.map(value => `<p>${escapeHtml(value)}</p>`).join('');
  const list = values => `<ul>${values.map(value => `<li>${escapeHtml(value)}</li>`).join('')}</ul>`;
  const planning = values => `<dl class="detail-study-planning">${values.map(item => `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.text)}</dd></div>`).join('')}</dl>`;
  const heroFrom = html => html.match(/<header class="photo-hero[\s\S]*?<\/header>/)?.[0] || '';
  const sourceFrom = html => html.match(/<details class="source-note">[\s\S]*?<\/details>/)?.[0] || '';
  const asideFrom = html => html.match(/<aside class="booking-aside[\s\S]*?<\/aside>/)?.[0] || '';
  const factsFrom = html => html.match(/<dl class="facts experience-detail-facts">[\s\S]*?<\/dl>/)?.[0] || '';
  const sectionContents = section => section.replace(/^<section[^>]*>/, '').replace(/<h2>[\s\S]*?<\/h2>/, '').replace(/<\/section>$/, '');
  const introSection = (entry, type) => type === 'experience'
    ? `<section class="experience-copy-section prose" id="overview"><h2>The experience</h2><p class="experience-fit">${escapeHtml(entry.bestFor)}</p>${paragraphs(entry.body)}</section>`
    : `<section class="experience-copy-section prose" id="overview"><h2>Around the table</h2>${paragraphs(entry.body)}</section>`;
  const expectSection = (entry, id = 'expect') => `<section class="experience-copy-section" id="${id}"><h2>What to expect</h2><ul class="experience-detail-highlights">${entry.highlights.map(value => `<li>${escapeHtml(value)}</li>`).join('')}</ul></section>`;
  const planningSection = (entry, type) => `<section class="experience-copy-section" id="${type === 'experience' ? 'study-planning' : 'planning'}"><h2>${type === 'experience' ? 'Plan this experience' : 'Plan your visit'}</h2>${planning(entry.planning)}${type === 'dining' && entry.relatedStay ? `<p class="related-stay"><a class="text-link" href="/stay/${escapeHtml(entry.relatedStay)}/">Explore the hotel or lodge</a></p>` : ''}</section>`;
  function makeBody(entry, type, original, design) {
    const hero = heroFrom(original);
    const facts = factsFrom(original);
    const action = (original.match(/<div class="experience-mobile-action">[\s\S]*?<\/div>/)?.[0] || '').replace('href="#experience-details"', 'href="#detail-study-start"');
    const source = sourceFrom(original);
    const aside = asideFrom(original);
    const overview = introSection(entry, type);
    const expect = expectSection(entry);
    const plan = type === 'dining' ? planningSection(entry, type) : '';
    const context = original.match(/<aside class="related-links">[\s\S]*?<\/aside>/)?.[0] || '';
    const mapUrl = type === 'dining' ? original.match(/href="([^"]+)"[^>]*>Find it on the map/)?.[1] : '';
    const booking = aside || (type === 'dining' ? `<aside class="booking-aside dining-visit-panel"><span class="label">Plan your visit</span><h2>${escapeHtml(entry.title)}</h2><p>Check the current menu, service times and table availability directly with the venue.</p><a class="btn" href="${escapeHtml(entry.officialUrl)}">Visit venue website</a><a class="text-link" href="${escapeHtml(mapUrl)}">Find it on the map</a><p class="note">Reservations are arranged with the venue. Following these links does not reserve a table.</p></aside>` : '')
;
    const callout = `<div class="detail-study-action">${action || `<a class="btn" href="${escapeHtml(entry.officialUrl)}">Visit venue website</a><a class="text-link" href="${escapeHtml(mapUrl)}">Find it on the map</a>`}</div>`;
    const details = `<div class="wrap detail-study-intro" id="detail-study-start">${facts}${callout}</div>`;
    let study;
    if (design.slug === 'editorial') {
      study = `${details}<section class="detail-study-editorial wrap"><div><span class="label">${type === 'experience' ? 'The experience' : 'The setting'}</span><h2>${type === 'experience' ? escapeHtml(entry.bestFor) : escapeHtml(entry.atmosphere)}</h2></div><div class="detail-study-prose">${overview}</div></section><div class="detail-study-band"><div class="wrap detail-study-editorial-grid">${expect}${plan}</div></div><div class="wrap detail-study-source">${source}${context}</div><div class="detail-study-enquiry"><div class="wrap">${booking}</div></div>`;
    } else if (design.slug === 'guide') {
      const tabNames = type === 'experience' ? [['overview','Overview'],['expect','What to expect'],['sources','Sources']] : [['overview','Overview'],['expect','What to expect'],['planning','Visit planning'],['sources','Sources']];
      const sourcePanel = `<section class="experience-copy-section" id="sources"><h2>${type === 'experience' ? 'Activity information & sources' : 'Venue information & sources'}</h2>${source}</section>`;
      const panelContent = { overview, expect, planning: type === 'dining' ? plan : '', sources: sourcePanel };
      const panels = tabNames.map(([key]) => `<section class="detail-study-tab-panel" id="detail-study-panel-${key}" data-detail-study-panel="${key}" aria-labelledby="detail-study-tab-${key}">${panelContent[key]}</section>`).join('');
      const tabs = `<nav class="detail-study-tabs" aria-label="Explore this ${type}">${tabNames.map(([key,label]) => `<button type="button" id="detail-study-tab-${key}" data-detail-study-tab="${key}">${label}</button>`).join('')}</nav>`;
      study = `${details}<div class="wrap detail-study-guide" data-detail-study-tabs>${tabs}<div class="detail-study-panels">${panels}</div><aside class="detail-study-rail">${booking}</aside></div>`;
    } else {
      const photoFigure = `<figure class="detail-study-photo">${photo(entry.supportingMedia || entry.media, entry.supportingAlt || entry.alt, false, true)}</figure>`;
      const planDisclosure = type === 'dining' ? `<details><summary>Plan your visit</summary>${sectionContents(plan)}</details>` : '';
      const sourceContent = source.replace(/^<details[^>]*>/, '').replace(/<summary>[\s\S]*?<\/summary>/, '').replace(/<\/details>$/, '');
      const disclosures = `<div class="detail-study-disclosures"><details open><summary>What to expect</summary>${sectionContents(expect)}</details>${planDisclosure}<details><summary>${type === 'experience' ? 'Activity information & sources' : 'Venue information & sources'}</summary>${sourceContent}</details></div>`;
      study = `${details}<div class="wrap detail-study-overview">${photoFigure}<div class="detail-study-overview-copy">${overview}<div class="detail-study-quick">${list(type === 'experience' ? [entry.duration, entry.location, entry.difficulty] : [entry.location, entry.atmosphere, entry.cuisine])}</div>${disclosures}${context}</div></div><div class="detail-study-enquiry"><div class="wrap">${booking}</div></div>`;
    }
    return `<article class="${type === 'experience' ? 'experience-detail' : 'dining-detail'} detail-study detail-study-${type}-${design.slug}">${hero}${study}</article>`;
  }
  function generate(entry, type) {
    const original = originals[type];
    for (const design of designs) {
      let html = original.replace(/<article class="(?:experience-detail|dining-detail)">[\s\S]*?<\/article>[\s\S]*?(?=<section class="section alt experience-related-section(?:\s[^"]*)?">)/, makeBody(entry, type, original, design));
      html = html.replace(/<link rel="canonical"[^>]*>/, '')
        .replace('</head>', '<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/css/detail-previews.css"><link rel="stylesheet" href="/assets/css/old-school.css"></head>')
        .replace('<title>', `<title>Draft ${design.number} · `)
        .replace('<main id="main" tabindex="-1">', `<main id="main" tabindex="-1"><nav class="detail-study-draft-nav" aria-label="Design previews"><a href="/previews/details/">${icon} Compare the detail layouts</a><span>${type === 'experience' ? 'Experience' : 'Dining'} · Draft ${design.number}</span></nav>`)
        .replace('</body>', '<script src="/assets/js/detail-previews.js" defer></script></body>');
      write(`previews/details/${type}/${design.slug}/index.html`, html);
    }
  }
  const experience = experiences.find(item => item.slug === 'sunset-cruise');
  const venue = dining.find(item => item.slug === 'lookout-cafe');
  generate(experience, 'experience');
  generate(venue, 'dining');
  const board = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Experience & dining detail studies — Majestic Trunk</title><link href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:wght@400;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/css/tokens.css"><link rel="stylesheet" href="/assets/css/site.css"><link rel="stylesheet" href="/assets/css/detail-previews.css"><link rel="stylesheet" href="/assets/css/old-school.css"></head><body class="detail-study-board" data-detail-study-board data-device="desktop"><main><header class="detail-board-heading"><div><span class="label">Majestic Trunk · Design studies</span><h1>Experience & dining detail pages.</h1><p>Compare three page structures for the Zambezi sunset cruise and The Lookout Café. The hero, source information and related recommendations stay with each page.</p></div><div class="detail-board-current"><a href="/experiences/sunset-cruise/">Current experience ${icon}</a><a href="/eat-drink/lookout-cafe/">Current dining page ${icon}</a></div></header><div class="detail-board-controls"><div class="study-segment" role="group" aria-label="Page type"><button type="button" data-detail-type="experience" aria-pressed="true">Experience</button><button type="button" data-detail-type="dining" aria-pressed="false">Dining</button></div><div class="study-segment" role="group" aria-label="Preview size"><button type="button" data-preview-device="desktop" aria-pressed="true">Desktop</button><button type="button" data-preview-device="mobile" aria-pressed="false">Mobile</button></div><div class="study-segment" role="group" aria-label="Starting position"><button type="button" data-preview-position="middle" aria-pressed="true">Middle content</button><button type="button" data-preview-position="hero" aria-pressed="false">From the hero</button></div><p>Scroll within a preview or open it at full size.</p></div><div class="detail-board-options">${designs.map(d => `<section class="detail-board-option"><header><span class="study-option-number">0${d.number}</span><h2>${d.title}</h2><p>${d.description}</p><a data-detail-full href="/previews/details/experience/${d.slug}/" target="_blank" rel="noopener">Open full view ${icon}</a></header><div class="study-preview-frame"><iframe src="/previews/details/experience/${d.slug}/" data-experience-src="/previews/details/experience/${d.slug}/" data-dining-src="/previews/details/dining/${d.slug}/" title="${d.title} experience preview"></iframe></div></section>`).join('')}</div></main><script src="/assets/js/detail-previews.js" defer></script></body></html>`;
  write('previews/details/index.html', board);
};
