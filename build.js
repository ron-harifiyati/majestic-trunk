/* Zero-dependency static generator. Edit src/, then run node build.js. */
const fs = require('fs');
const path = require('path');
const {createHash} = require('crypto');
const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const json = name => JSON.parse(read(SRC, 'data', name + '.json'));
const T = name => read(SRC, 'templates', name);
const P = name => read(SRC, 'partials', name);
const site = json('site');
const basePath=(process.env.SITE_BASE_PATH||'').replace(/\/$/,'');
if(basePath&&!/^\/[a-zA-Z0-9_/-]+$/.test(basePath))throw new Error('Invalid SITE_BASE_PATH');
const siteOrigin=new URL(process.env.SITE_ORIGIN||'https://majestictrunk.com').origin;
const emailOnly=process.env.ENQUIRY_MODE==='email';
const experiences = json('experiences');
const lodges = json('lodges');
const dining = json('dining');
const media = json('media');
const esc = (v = '') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const linkIcon = (type='arrow') => `<svg class="link-icon link-icon-${type}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4 2h10v10h-2.5V6.27L3.77 14 2 12.23 9.73 4.5H4Z"/></svg>`;
const decorateLinks = html => html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g,(original,attributes,body)=>{
 const classes=(attributes.match(/\bclass="([^"]*)"/)?.[1]||'').split(/\s+/);
 if(classes.includes('btn')||body.includes('class="link-icon '))return original;
 const href=attributes.match(/\bhref="([^"]*)"/)?.[1]||'';
 const external=/^https?:\/\//.test(href)&&new URL(href).origin!==siteOrigin;
 const indicatedLink=classes.some(name=>['card-link','card-detail-link','experience-carousel-details','text-link','inline-link','service-link'].includes(name));
 if(!external&&!indicatedLink)return original;
 return `<a${attributes}>${body.trimEnd()} ${linkIcon(external?'external':'arrow')}</a>`;
});
const fill = (tpl, map) => tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in map)) throw new Error(`Missing template value: ${key}`);
  return map[key];
});
const groups = {
  experiences: [
    ['falls-river', 'The Falls & River', 'Waterfall viewpoints, aerial perspectives and time on the upper Zambezi.'],
    ['adventure', 'Adventure', 'Bridge jumps, gorge activities, white water and seasonal island experiences.'],
    ['wildlife', 'Wildlife & Conservation', 'Safari outings, river wildlife and time to learn about conservation.'],
    ['culture', 'Culture & Evenings', 'Community visits, theatre, art and an evening around the table.'],
  ],
  stay: [
    ['town-gardens', 'Town & Gardens', 'Hotels and garden lodges for days out, with a place to unwind between outings.'],
    ['riverfront', 'Riverfront Hotels', 'Hotel facilities and river surroundings; check the transport and meal arrangements.'],
    ['safari', 'Safari Lodges', 'A stay shaped by the bush, with activities and inclusions to compare carefully.'],
  ],
  dining: [
    ['with-a-view', 'Dining with a View', 'River, gorge and lodge settings for a meal with a sense of place.'],
    ['casual', 'Restaurants & Cafés', 'Town restaurants, garden tables and meals to fit around your day.'],
    ['evenings', 'Bars & Evenings', 'A brewery-and-grill setting for a sociable evening. Check the current programme.'],
  ],
};
const facets = {
  experiences: [['zimbabwe','Zimbabwe'],['zambia','Zambia · cross-border'],['botswana','Botswana · cross-border'],['seasonal','Seasonal'],['self-guided','Self-guided']],
  stay: [['adults-only','Adults only'],['family-rooms','Family rooms'],['spa','Spa'],['accessible-rooms','Accessible room options'],['safari-activities','Safari activities'],['self-catering','Self-catering'],['camping','Camping options']],
  dining: [['views','A meal with a view'],['high-tea','Afternoon tea'],['local-food','Zimbabwean cooking'],['craft-drinks','Craft beer & gin'],['hotel-dining','Hotel dining'],['live-music','Music programme']],
};
const ensure = (ok, message) => { if (!ok) throw new Error(message); };
for (const [type, arr] of [['experiences', experiences], ['stay', lodges], ['dining', dining]]) {
  const seen = new Set();
  for (const entry of arr) {
    ensure(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug), `Invalid ${type} slug`);
    ensure(!seen.has(entry.slug), `Duplicate ${type} slug: ${entry.slug}`); seen.add(entry.slug);
    for (const key of ['title','category','group','summary','reviewed']) ensure(typeof entry[key] === 'string' && entry[key].trim(), `${entry.slug}: missing ${key}`);
    for (const key of ['body','planning','sources']) ensure(Array.isArray(entry[key]) && entry[key].length, `${entry.slug}: missing ${key}`);
    ensure(entry.body.every(p=>typeof p==='string' && p.trim()), `${entry.slug}: invalid body text`);
    ensure(entry.planning.every(p=>p && typeof p.label==='string' && typeof p.text==='string' && p.label.trim() && p.text.trim()), `${entry.slug}: invalid planning notes`);
    for (const key of type==='experiences' ? ['duration','difficulty','bestFor'] : type==='stay' ? ['location','bestFor'] : ['location','atmosphere','cuisine','officialUrl']) ensure(typeof entry[key]==='string' && entry[key].trim(), `${entry.slug}: missing ${key}`);
    if (type!=='dining') ensure(Array.isArray(entry.highlights) && entry.highlights.length && entry.highlights.every(h=>typeof h==='string' && h.trim()), `${entry.slug}: invalid highlights`);
    if (type==='experiences') {
      ensure(entry.media, `${entry.slug}: an experience photo is required`);
      ensure(['zimbabwe','zambia','botswana'].includes(entry.region), `${entry.slug}: invalid region`);
      ensure(['short','half-day','full-day','evening','confirm'].includes(entry.timeCategory), `${entry.slug}: invalid time category`);
      ensure(typeof entry.location==='string' && entry.location.trim(), `${entry.slug}: missing experience location`);
      ensure(Array.isArray(entry.relatedSuggestions) && entry.relatedSuggestions.length===2, `${entry.slug}: two related suggestions required`);
      const relatedSlugs=new Set();
      for (const suggestion of entry.relatedSuggestions) {
        ensure(suggestion.slug!==entry.slug && experiences.some(e=>e.slug===suggestion.slug) && !relatedSlugs.has(suggestion.slug), `${entry.slug}: invalid related experience`);
        ensure(typeof suggestion.label==='string' && suggestion.label.trim() && typeof suggestion.reason==='string' && suggestion.reason.trim(), `${entry.slug}: related suggestion needs context`);
        relatedSlugs.add(suggestion.slug);
      }
    }
    if (type==='stay') {
      ensure(['hotel','resort','lodge','villa'].includes(entry.propertyType), `${entry.slug}: invalid property type`);
      ensure(entry.media, `${entry.slug}: a property photo is required`);
      ensure(Array.isArray(entry.gallery) && entry.gallery.length>=6 && entry.gallery.length<=8, `${entry.slug}: six to eight gallery photos are required`);
      ensure(new Set(entry.gallery.map(p=>p.media)).size===entry.gallery.length, `${entry.slug}: duplicate gallery photo`);
      ensure(entry.gallery.some(p=>p.media===entry.media), `${entry.slug}: hero must be included in gallery count`);
      for(const p of entry.gallery) ensure(media[p.media] && typeof p.alt==='string' && p.alt.trim() && typeof p.caption==='string' && p.caption.trim(), `${entry.slug}: gallery photo needs media, alt text and a caption`);
      ensure(Array.isArray(entry.cardFeatures) && entry.cardFeatures.length===2 && entry.cardFeatures.every(f=>typeof f==='string' && f.trim()), `${entry.slug}: two short card features are required`);
      for (const key of ['rooms','inclusions','transport']) ensure(entry.comparison && typeof entry.comparison[key]==='string' && entry.comparison[key].trim(), `${entry.slug}: missing comparison ${key}`);
    }
    if (type==='dining') {
      ensure(entry.media, `${entry.slug}: a venue photo is required`);
      ensure(Array.isArray(entry.meals) && entry.meals.length && entry.meals.every(m=>['breakfast','coffee','lunch','dinner','tea','drinks'].includes(m)), `${entry.slug}: invalid meal services`);
      ensure(Array.isArray(entry.cardFeatures) && entry.cardFeatures.length===2 && entry.cardFeatures.every(f=>typeof f==='string' && f.trim()), `${entry.slug}: two short card features are required`);
      ensure(Array.isArray(entry.highlights) && entry.highlights.length, `${entry.slug}: missing dining highlights`);
      if (entry.relatedStay) ensure(lodges.some(l=>l.slug===entry.relatedStay), `${entry.slug}: unknown related stay`);
    }
    ensure(groups[type].some(g => g[0] === entry.group), `${entry.slug}: invalid group`);
    for (const s of entry.sources) ensure(/^https:\/\//.test(s.url) && s.title, `${entry.slug}: invalid source`);
    if (entry.officialUrl) ensure(/^https:\/\//.test(entry.officialUrl), `${entry.slug}: invalid official URL`);
    if (entry.media) ensure(media[entry.media] && entry.alt, `${entry.slug}: missing photo or alt text`);
    if (entry.supportingMedia) {
      ensure(media[entry.supportingMedia] && entry.supportingAlt, `${entry.slug}: missing supporting photo or alt text`);
      ensure(media[entry.supportingMedia].file!==media[entry.media].file, `${entry.slug}: supporting photo must differ from the hero`);
    }
    ensure(Array.isArray(entry.tags), `${entry.slug}: missing tags`);
  }
}
for (const [key, m] of Object.entries(media)) {
  for (const file of [m.file, m.small]) ensure(file && fs.existsSync(path.join(SRC, 'assets/img', file)), `${key}: missing image ${file}`);
  ensure(m.width > 0 && m.height > 0 && m.smallWidth > 0, `${key}: missing image dimensions`);
}
const base = P('base.html');
const header = fill(P('header.html'), {activitarUrl: '/plan-your-trip/'});
const footer = fill(P('footer.html'), {enquiryEmail:esc(site.enquiryEmail),phone:esc(site.phone),phoneDisplay:esc(site.phoneDisplay),location:esc(site.location),year:site.year});
const sharedScripts=['nav','trip-core','trip-catalogue','trip'].map(name=>`<script src="/assets/js/${name}.js" defer></script>`).join('\n');
const layout = ({title, description, content, footerless=false}) => decorateLinks(fill(base, {
 title:esc(title), description:esc(description), content,
 shareUrl:esc(siteOrigin+basePath+'/'),
 shareImage:esc(siteOrigin+basePath+'/assets/img/social/home-social.png'),
 shareImageAlt:esc('Majestic Trunk Expeditions logo on a white background, with Victoria Falls, Zimbabwe beneath it.'),
 shareImageWidth:'1200', shareImageHeight:'630', shareImageType:'image/png',
 header,
 footer:footerless?'':footer,
 bodyClass:footerless?'recovery-page':content.includes('class="photo-hero ')?'has-photo-hero':'',
 sharedScripts,
 pageScripts:(content.includes('data-stay-gallery')?'<script src="/assets/js/stay-gallery.js" defer></script>':'') + (content.includes('data-secret-sun')?'<script src="/assets/js/404-secret.js" defer></script>':'') + (content.includes('data-enquiry-review')?'<script src="/assets/js/contact-ui.js" defer></script>':'') + (content.includes('data-trip-planner')?'<script src="/assets/js/planner-ui.js" defer></script>':'') + (content.includes('data-dining-directory')?'<script src="/assets/js/dining.js" defer></script>':'') + (content.includes('class="guide-nav"')?'<script src="/assets/js/guide.js" defer></script>':'') + (content.includes('data-experience-carousel')?'<script src="/assets/js/home-carousel.js" defer></script>':content.includes('data-experience-directory')?'<script src="/assets/js/experiences.js" defer></script>':content.includes('data-stay-directory')?'<script src="/assets/js/stays.js" defer></script>':''),
}));
const list = (arr, fn) => arr.map(fn).join('\n');
const paras = arr => list(arr, p => `<p>${esc(p)}</p>`);
const items = arr => list(arr, h => `<li>${esc(h)}</li>`);
const planning = arr => list(arr, p => `<div><dt>${esc(p.label)}</dt><dd>${esc(p.text)}</dd></div>`);
const sources = arr => list(arr, s => `<li><a href="${esc(s.url)}">${esc(s.title)}</a></li>`);
const enquiry = title => `/contact/?interest=${encodeURIComponent(title)}`;
const usedMedia = new Set();
const photo = (id, alt, priority = false, fullWidth = false) => {
  if (!id) return '';
  const m = media[id]; usedMedia.add(id);
  const srcset = m.smallWidth === m.width ? `/assets/img/${m.file} ${m.width}w` : `/assets/img/${m.small} ${m.smallWidth}w, /assets/img/${m.file} ${m.width}w`;
  return `<img src="/assets/img/${m.file}" srcset="${srcset}" sizes="${fullWidth ? '100vw' : '(max-width: 600px) calc(100vw - 40px), (max-width: 880px) 45vw, 600px'}" alt="${esc(alt)}" width="${m.width}" height="${m.height}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
const supportingMedia = e => e.supportingMedia ? photo(e.supportingMedia,e.supportingAlt) : '';
const heroMedia = e => photo(e.media || 'home-hero',e.media ? e.alt : 'Victoria Falls · destination setting',true,true);
const contextualLinks = slug => {
  const links = {
    'gorge-swing': [['/eat-drink/lookout-cafe/','Consider a meal at the Lookout Café'],['/experiences/gorge-zipline/','Compare the gorge zipline']],
    'gorge-zipline': [['/eat-drink/lookout-cafe/','Consider a meal at the Lookout Café'],['/experiences/gorge-swing/','Compare the gorge swing']],
    'vulture-culture': [['/eat-drink/makuwa-kuwa/','Plan lunch at MaKuwa-Kuwa'],['/stay/victoria-falls-safari-lodge/','Explore Victoria Falls Safari Lodge']],
    'simunye-theatre': [['/eat-drink/?group=casual','Find somewhere for dinner']],
    'art-galleries-crafts': [['/eat-drink/?group=casual','Leave time for lunch in town']],
    'victoria-falls-hotel': [['/eat-drink/stanleys-terrace/','Afternoon tea at Stanley’s Terrace']],
    'victoria-falls-safari-lodge': [['/eat-drink/makuwa-kuwa/','Dining at MaKuwa-Kuwa'],['/experiences/vulture-culture/','The Vulture Culture Experience']],
  }[slug];
  return links ? `<aside class="related-links"><h2>While you are nearby</h2><ul>${links.map(([url,label])=>`<li><a class="inline-link" href="${esc(url)}">${esc(label)}</a></li>`).join('')}</ul></aside>` : '';
};
const tagNames = {...Object.fromEntries(Object.values(facets).flat()),'short-visit':'Short visit','heritage':'Heritage hotel','town':'Town setting'};
const tagsHtml = e => e.tags.length ? `<ul class="entry-tags" aria-label="Features">${e.tags.map(t => `<li>${esc(tagNames[t] || t)}</li>`).join('')}</ul>` : '';
const card = (e, type) => {
  const route = type === 'experiences' ? 'experiences' : type === 'stay' ? 'stay' : 'eat-drink';
  const meta = type === 'experiences' ? `${e.duration} · ${e.region === 'zambia' ? 'Zambia' : e.region === 'botswana' ? 'Botswana' : 'Zimbabwe'}` : type === 'stay' ? e.location : e.location;
  const action = type === 'experiences' ? 'Explore activity' : type === 'stay' ? 'View property' : 'Explore venue';
  const tokens = [...e.tags, e.region || ''].filter(Boolean).join(' ');
  return `<article class="card ${type === 'stay' ? 'accommodation-card' : ''} ${!e.media ? 'card-no-photo' : ''}" data-card data-tags="${esc(tokens)}"><a class="card-main" href="/${route}/${e.slug}/">${e.media ? `<figure>${photo(e.media,e.alt)}</figure>` : ''}<div class="card-body"><span class="pill">${esc(e.category)}</span><h3>${esc(e.title)}</h3><p class="card-summary">${esc(e.summary)}</p>${tagsHtml(e)}<p class="card-meta">${esc(meta)}</p><span class="card-link">${action} ${linkIcon("arrow")}</span></div></a></article>`;
};
const expCard = e => card(e,'experiences');
const lodgeCard = (e, heading='h3', anchor='') => `<article class="card stay-card" data-card data-stay data-setting="${esc(e.group)}" data-type="${esc(e.propertyType)}" data-tags="${esc(e.tags.join(' '))}"${anchor}><a class="card-main" href="/stay/${e.slug}/"><figure>${photo(e.media,e.alt)}</figure><div class="card-body"><span class="stay-category">${esc(e.category)}</span><${heading}>${esc(e.title)}</${heading}><p class="stay-location">${esc(e.location)}</p><p class="card-summary">${esc(e.summary)}</p><ul class="stay-features" aria-label="Property features">${e.cardFeatures.map(h=>`<li>${esc(h)}</li>`).join('')}</ul><span class="card-link">View property ${linkIcon("arrow")}</span></div></a></article>`;
const renderDiningCard = (e, heading='h3', anchor='') => `<article class="card dining-card" data-card data-dining data-category="${esc(e.group)}" data-meals="${esc(e.meals.join(' '))}" data-tags="${esc(e.tags.join(' '))}"${anchor}><a class="card-main" href="/eat-drink/${e.slug}/"><figure>${photo(e.media,e.alt)}</figure><div class="card-body"><span class="dining-category">${esc(e.category)}</span><${heading}>${esc(e.title)}</${heading}><p class="dining-location">${esc(e.location)}</p><p class="card-summary">${esc(e.summary)}</p><ul class="dining-features" aria-label="Venue features">${e.cardFeatures.map(h=>`<li>${esc(h)}</li>`).join('')}</ul><span class="card-link">Explore venue ${linkIcon("arrow")}</span></div></a></article>`;
const diningCard = e => renderDiningCard(e);
// Flat catalogues share the quiet disclosure and card layout.
const experienceCatalogue = () => {
  const categoryLabels = {'falls-river':'Falls & River','adventure':'Adventure','wildlife':'Wildlife','culture':'Culture & Evenings'};
  const locations = {zimbabwe:'Zimbabwe',zambia:'Zambia',botswana:'Botswana'};
  const timeLabels = [['short','Short outing'],['half-day','Half day'],['full-day','Full day'],['evening','Evening'],['confirm','Varies by programme']];
  const ordered = groups.experiences.flatMap(([id]) => experiences.filter(e=>e.group===id));
  const quickCategories = `<div class="experience-quick-categories" data-experience-quick-categories role="group" aria-label="Experience categories" hidden><span class="catalogue-category-label" aria-hidden="true">Category</span>${[['all','All'],...Object.entries(categoryLabels)].map(([id,title])=>`<button type="button" data-experience-category="${id}" aria-pressed="${id==='all'}">${esc(title)}</button>`).join('')}</div>`;
  const filters = `<div class="catalogue-filters" id="experience-filter-fields" data-catalogue-filters hidden>${quickCategories}<div class="catalogue-filter-fields"><label for="experience-location">Location<select id="experience-location" data-location-filter><option value="all">All locations</option>${Object.entries(locations).map(([id,title])=>`<option value="${id}">${title}${id==='zimbabwe'?'':' · cross-border'}</option>`).join('')}</select></label><label for="experience-time">Time available<select id="experience-time" data-time-filter><option value="all">Any duration</option>${timeLabels.map(([id,title])=>`<option value="${id}">${title}</option>`).join('')}</select></label><label for="experience-category">Category<select id="experience-category" data-category-filter><option value="all">All experiences</option>${groups.experiences.map(([id])=>`<option value="${id}">${esc(categoryLabels[id])}</option>`).join('')}</select></label></div></div>`;
  const seenGroups = new Set();
  const cards = ordered.map(e=>{
    const groupAnchor = seenGroups.has(e.group) ? '' : ` id="group-${e.group}"`; seenGroups.add(e.group);
    const notes = [e.region!=='zimbabwe' ? 'Cross-border' : '',e.tags.includes('seasonal') ? 'Seasonal' : '',e.tags.includes('self-guided') ? 'Self-guided' : ''].filter(Boolean);
    return `<article class="card experience-card ${e.media?'':'experience-card-text'}" data-card data-experience data-category="${e.group}" data-location="${e.region}" data-time="${e.timeCategory}"${groupAnchor}><a class="card-main" href="/experiences/${e.slug}/">${e.media?`<figure>${photo(e.media,e.alt)}</figure>`:''}<div class="card-body"><span class="experience-category">${esc(categoryLabels[e.group])}</span><h2>${esc(e.title)}</h2><p class="card-summary">${esc(e.summary)}</p><dl class="experience-facts"><div><dt>Time</dt><dd>${esc(e.duration)}</dd></div><div><dt>Location</dt><dd>${locations[e.region]}</dd></div></dl>${notes.length?`<ul class="experience-notes" aria-label="Planning notes">${notes.map(note=>`<li>${note}</li>`).join('')}</ul>`:''}<span class="card-link">View experience ${linkIcon("arrow")}</span></div></a></article>`;
  }).join('');
  return `<div data-experience-directory><div class="experience-toolbar"><div class="wrap"><div class="catalogue-panel"><div class="catalogue-status"><button type="button" class="catalogue-toggle" data-toggle-experiences aria-expanded="false" aria-controls="experience-filter-fields" hidden><span>Filters</span><svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="m5 7 5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><p class="results-count" role="status" aria-live="polite" aria-atomic="true" data-experience-results>${ordered.length} experiences</p><button type="button" class="text-link" data-clear-experiences hidden>Clear filters</button></div>${filters}</div></div></div><div class="wrap catalogue-body"><div class="grid grid-3 experience-grid" id="experience-list">${cards}</div><div class="directory-empty" data-experience-empty hidden><h2>No matching experiences</h2><p>Choose another category, location or duration, or clear the filters to see everything.</p><button type="button" class="btn btn-ghost" data-clear-experiences>Show all experiences</button></div></div></div>`;
};
const stayCatalogue = () => {
 const select = (id,label,options) => `<label for="stay-${id}">${label}<select id="stay-${id}" data-${id}-filter>${options.map(([value,title])=>`<option value="${value}">${esc(title)}</option>`).join('')}</select></label>`;
 const fields = select('setting','Setting',[['all','All settings'],['town-gardens','Town & Gardens'],['riverfront','Riverfront'],['safari','Safari']]) + select('type','Property type',[['all','All property types'],['hotel','Hotel'],['resort','Resort'],['lodge','Lodge'],['villa','Villa / Apartment']]) + select('preference','Preferences',[['all','Any preference'],...facets.stay]);
 const quickSettings = `<div class="experience-quick-categories" data-stay-quick-settings role="group" aria-label="Stay settings" hidden><span class="catalogue-category-label" aria-hidden="true">Setting</span>${[['all','All'],['town-gardens','Town & Gardens'],['riverfront','Riverfront'],['safari','Safari']].map(([id,title])=>`<button type="button" data-stay-setting="${id}" aria-pressed="${id==='all'}">${esc(title)}</button>`).join('')}</div>`;
 const seen = new Set();
 const cards = lodges.map(e=>{
  const anchor = seen.has(e.group) ? '' : ` id="group-${e.group}"`; seen.add(e.group);
  return lodgeCard(e,'h2',anchor);
 }).join('');
 return `<div data-stay-directory><div class="experience-toolbar"><div class="wrap"><div class="catalogue-panel"><div class="catalogue-status"><p class="results-count" role="status" aria-live="polite" aria-atomic="true" data-stay-results>${lodges.length} places to stay</p><button type="button" class="text-link" data-clear-stays hidden>Clear filters</button><button type="button" class="catalogue-toggle" data-toggle-stays aria-expanded="false" aria-controls="stay-filter-fields" hidden><span>Filters</span><svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="m5 7 5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="catalogue-filters" id="stay-filter-fields" data-catalogue-filters hidden>${quickSettings}<div class="catalogue-filter-fields">${fields}</div></div></div></div></div><div class="wrap catalogue-body"><div class="grid grid-3 stay-grid">${cards}</div><div class="directory-empty" data-stay-empty hidden><h2>No matching places to stay</h2><p>Try another setting, property type or preference.</p><button type="button" class="btn btn-ghost" data-clear-stays>Show all properties</button></div></div></div>`;
};
const diningCatalogue = () => {
 const select=(id,label,options)=>`<label for="dining-${id}">${label}<select id="dining-${id}" data-${id}-filter>${options.map(([value,title])=>`<option value="${value}">${esc(title)}</option>`).join('')}</select></label>`;
 const fields=select('category','Category',[['all','All venues'],['with-a-view','With a view'],['casual','Restaurants & Cafés'],['evenings','Bars & Evenings']])+select('meal','Visit',[['all','Any visit'],['breakfast','Breakfast'],['coffee','Coffee'],['lunch','Lunch'],['dinner','Dinner'],['tea','Afternoon tea'],['drinks','Drinks']])+select('preference','Preferences',[['all','Any preference'],...facets.dining]);
 const quickCategories = `<div class="experience-quick-categories" data-dining-quick-categories role="group" aria-label="Dining categories" hidden><span class="catalogue-category-label" aria-hidden="true">Category</span>${[['all','All'],['with-a-view','With a view'],['casual','Restaurants & Cafés'],['evenings','Bars & Evenings']].map(([id,title])=>`<button type="button" data-dining-category="${id}" aria-pressed="${id==='all'}">${esc(title)}</button>`).join('')}</div>`;
 const seen=new Set();
 const cards=dining.map(e=>{const anchor=seen.has(e.group)?'':` id="group-${e.group}"`;seen.add(e.group);return renderDiningCard(e,'h2',anchor);}).join('');
 return `<div data-dining-directory><div class="experience-toolbar"><div class="wrap"><div class="catalogue-panel"><div class="catalogue-status"><p class="results-count" role="status" aria-live="polite" aria-atomic="true" data-dining-results>${dining.length} places to eat &amp; drink</p><button type="button" class="text-link" data-clear-dining hidden>Clear filters</button><button type="button" class="catalogue-toggle" data-toggle-dining aria-expanded="false" aria-controls="dining-filter-fields" hidden><span>Filters</span><svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="m5 7 5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="catalogue-filters" id="dining-filter-fields" data-catalogue-filters hidden>${quickCategories}<div class="catalogue-filter-fields">${fields}</div></div></div></div></div><div class="wrap catalogue-body"><div class="grid grid-3 dining-grid">${cards}</div><div class="directory-empty" data-dining-empty hidden><h2>No matching places to eat or drink</h2><p>Try another category, visit or preference.</p><button type="button" class="btn btn-ghost" data-clear-dining>Show all venues</button></div></div></div>`;
};
const routes = new Set();
const write = (rel, text) => {
  ensure(!routes.has(rel), `Duplicate output route: ${rel}`); routes.add(rel);
  const out = path.join(DIST, rel); fs.mkdirSync(path.dirname(out), {recursive:true}); fs.writeFileSync(out,text);
};
// Build into a fresh generated directory only after content validation succeeds.
fs.rmSync(DIST,{recursive:true,force:true}); fs.mkdirSync(DIST,{recursive:true});
fs.cpSync(path.join(SRC,'styles'),path.join(DIST,'assets/css'),{recursive:true});
fs.cpSync(path.join(SRC,'js'),path.join(DIST,'assets/js'),{recursive:true});
write('index.html',layout({title:'Majestic Trunk Expeditions — Victoria Falls',description:'Majestic Trunk Expeditions is your Victoria Falls tour operator, booking partner and trip planner. Arrange activities, accommodation and a personal itinerary.',content:fill(T('home.html'),{
  curatedExperienceSlides:list(['guided-falls-tour','sunset-cruise','gorge-swing','game-drives','helicopter-flight','white-water-rafting','simunye-theatre'].map(slug=>experiences.find(e=>e.slug===slug)),e=>`<article class="experience-carousel-slide" data-carousel-slide data-carousel-title="${esc(e.title)}" role="group" aria-roledescription="slide"><a class="experience-carousel-link" href="/experiences/${e.slug}/"><figure>${photo(e.media,e.alt)}</figure><div class="experience-carousel-copy"><span class="experience-carousel-category">${esc(e.category)}</span><h3>${esc(e.title)}</h3><p class="experience-carousel-summary">${esc(e.summary)}</p><p class="experience-carousel-duration">${esc(e.duration)}</p></div></a></article>`),
  featuredExperienceCards:list(['guided-falls-tour','gorge-swing','game-drives'].map(slug=>experiences.find(e=>e.slug===slug)),expCard),
  experienceCount:experiences.length,stayCount:lodges.length,activitarUrl:'/plan-your-trip/',
  heroPhoto:photo('home-hero','Golden light and mist above Victoria Falls',true,true),
  introductionPhoto:photo('helicopter-preview','A helicopter flying above Victoria Falls'),
  stayPhoto:photo('victoria-falls-river-lodge','A private deck at Victoria Falls River Lodge'),
  featuredDiningCards:list(dining.filter(e=>['lookout-cafe','three-monkeys','river-smokehouse'].includes(e.slug)),diningCard),
})}));
const tripEntries = [['experiences',experiences],['stay',lodges],['eat-drink',dining]].flatMap(([type,entries])=>entries.map(e=>({id:`${type}/${e.slug}`,type,title:e.title,url:`/${type}/${e.slug}/`,category:e.category,group:e.group,location:e.location,groupLabel:groups[type==='eat-drink'?'dining':type].find(g=>g[0]===e.group)[1],photo:`/assets/img/${media[e.media].small}`,alt:e.alt})));
write('assets/js/trip-catalogue.js',`window.MajesticEmailMode=${JSON.stringify(emailOnly?"email":"api")};window.MajesticBasePath=${JSON.stringify(basePath)};window.MajesticEnquiryEmail=${JSON.stringify(site.enquiryEmail)};window.MajesticCatalogue=${JSON.stringify(tripEntries.map(e=>({...e,url:basePath+e.url,photo:basePath+e.photo}))).replace(/</g,'\\u003c')};`);
const tripButton=(entry)=>`<button type="button" class="trip-add" data-trip-add="${esc(entry.id)}" aria-pressed="false" aria-label="Add ${esc(entry.title)} to your trip" hidden>Add to trip +</button>`;
write('plan-your-trip/index.html',layout({title:'Plan Your Trip — Majestic Trunk Expeditions',description:'Build your Victoria Falls shortlist of experiences, accommodation and dining, then send a personal trip enquiry.',content:fill(T('plan-trip.html'),{
 experienceCount:experiences.length,stayCount:lodges.length,diningCount:dining.length,
 tripCards:tripEntries.map(e=>`<article class="trip-option" data-trip-option="${e.id}" data-trip-type="${e.type}" data-trip-group="${esc(e.group)}"><a class="trip-option-photo" href="${e.url}" tabindex="-1" aria-hidden="true">${photo((e.type==='experiences'?experiences:e.type==='stay'?lodges:dining).find(item=>item.slug===e.id.split('/')[1]).media,e.alt)}</a><div class="trip-option-body"><span class="label">${esc(e.category)}</span><h2><a href="${e.url}">${esc(e.title)}</a></h2><p>${esc(e.location)}</p><div class="trip-option-actions"><a class="text-link card-detail-link" href="${e.url}">View details</a>${tripButton(e)}</div></div></article>`).join('')
})}));
write('experiences/index.html',layout({title:'Experiences — Majestic Trunk Expeditions',description:'Explore Victoria Falls activities by interest: the Falls and river, adventure, wildlife, culture and evenings.',content:fill(T('experiences-index.html'),{experiencesHeroPhoto:photo('experiences-banner','Aerial view of Victoria Falls and the upper Zambezi',true,true),experienceCatalogue:experienceCatalogue()})}));
const detailRecommendation = (entry, route, label) => `<article class="card experience-related-card"><a class="card-main" href="/${route}/${entry.slug}/"><figure>${photo(entry.media,entry.alt)}</figure><div class="card-body"><span class="experience-related-label">${esc(label)}</span><h3>${esc(entry.title)}</h3><span class="experience-related-arrow" aria-hidden="true">${linkIcon("arrow")}</span></div></a></article>`;
const catalogueRecommendations=require('./scripts/catalogue-recommendations');
const experienceRecommendations=catalogueRecommendations(experiences,'experiences');
const diningRecommendations=catalogueRecommendations(dining,'dining');
for (const e of experiences) {
  const selfGuided = e.tags.includes('self-guided');
  const visitorIdea = selfGuided || e.slug==='vulture-culture';
  const enquiryLabel = selfGuided ? 'Ask about your itinerary' : visitorIdea ? 'Ask about visiting' : 'Enquire about this experience';
  const country = {zimbabwe:'Zimbabwe',zambia:'Zambia',botswana:'Botswana'}[e.region];
  const planningLabels = [e.region!=='zimbabwe'?'Cross-border from Zimbabwe':'',e.tags.includes('seasonal')?'Seasonal · confirm dates':'',selfGuided?'Self-guided':''].filter(Boolean).map(label=>`<span class="experience-planning-label">${esc(label)}</span>`).join('');
  const relatedCards=list(experienceRecommendations.get(e.slug),other=>detailRecommendation(other,'experiences',other.group===e.group?'A similar experience':'Another idea for your visit'));
  const activityActions=`<span class="label">${visitorIdea?'Your visit':'Plan this experience'}</span><h2>${esc(e.title)}</h2><p>${selfGuided?'A self-guided idea for time in town. Ask us how to fit it around your other plans.':visitorIdea?'Ask about current visitor access and how to fit this stop into your itinerary.':'Share your dates and number of travellers. We’ll check the programme and arrangements for your group.'}</p><a class="btn" href="${enquiry(e.title)}">${enquiryLabel}</a><p class="note">${visitorIdea?'Confirm visiting details with the venue before setting out.':'Your quotation will set out the provider, inclusions and booking terms.'}</p>`;
  write(`experiences/${e.slug}/index.html`,layout({title:`${e.title} — Majestic Trunk Expeditions`,description:e.summary,content:fill(T('experience.html'),{
    title:esc(e.title),summary:esc(e.summary),category:esc(e.category),heroMedia:heroMedia(e),supportingMedia:supportingMedia(e),duration:esc(e.duration),difficulty:esc(e.difficulty),bestFor:esc(e.bestFor),country:esc(country),location:esc(e.location),planningLabels,
    bodyHtml:paras(e.body),highlightsHtml:items(e.highlights),planningHtml:planning(e.planning),sourcesHtml:sources(e.sources),reviewed:esc(e.reviewed),relatedCards,contextualLinks:contextualLinks(e.slug),activityActions,enquiryUrl:enquiry(e.title),enquiryLabel,
  })}));
}
write('stay/index.html',layout({title:'Places to Stay — Majestic Trunk Expeditions',description:'Compare town and garden stays, riverfront hotels and safari lodges around Victoria Falls.',content:fill(T('lodges-index.html'),{directoryHtml:stayCatalogue(),stayHeroPhoto:photo('palm-river-hotel','The pool and riverside gardens at Palm River Hotel',true,true)})}));
const stayGallery = lodge => {
  const photos=lodge.gallery;
  const chevron=direction=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${direction==='left'?'m14 5-7 7 7 7':'m10 5 7 7-7 7'}"/></svg>`;
  return {
    galleryHtml:`<section class="experience-copy-section stay-gallery" id="stay-photos" data-stay-gallery aria-labelledby="stay-photos-heading"><div class="stay-gallery-heading"><h2 id="stay-photos-heading">A closer look</h2></div><div class="stay-gallery-grid" style="--stay-photo-thumbnails:${photos.length-1}">${photos.map((p,i)=>`<a class="stay-gallery-photo" data-photo data-photo-width="${media[p.media].width}" data-photo-height="${media[p.media].height}" data-photo-alt="${esc(p.alt)}" data-photo-caption="${esc(p.caption)}" href="/assets/img/${media[p.media].file}" aria-label="Open photo ${i+1} of ${photos.length}: ${esc(p.caption)}">${photo(p.media,p.alt)}<span class="stay-gallery-caption">${esc(p.caption)}</span></a>`).join('')}</div></section>`,
    galleryDialog:`<dialog class="stay-photo-dialog" data-photo-dialog aria-labelledby="photo-dialog-title"><div class="stay-photo-viewer"><header class="stay-photo-toolbar"><h2 id="photo-dialog-title">${esc(lodge.title)}</h2><span data-photo-count aria-live="polite" aria-atomic="true"></span><button type="button" data-photo-close aria-label="Close photos"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="stay-photo-stage" data-photo-stage><img data-photo-image alt="Property photograph" width="${media[photos[0].media].width}" height="${media[photos[0].media].height}" decoding="async"><p class="stay-photo-status" data-photo-status role="status"></p></div><footer class="stay-photo-controls"><p data-photo-caption></p><div><button type="button" data-photo-prev aria-label="Previous photo">${chevron('left')}</button><button type="button" data-photo-next aria-label="Next photo">${chevron('right')}</button></div></footer></div></dialog>`,
  };
};
const stayRecommendations=require('./scripts/stay-recommendations')(lodges);
for (const l of lodges) {
  const related=stayRecommendations.get(l.slug);
  write(`stay/${l.slug}/index.html`,layout({title:`${l.title} — Majestic Trunk Expeditions`,description:l.summary,content:fill(T('lodge.html'),{
    title:esc(l.title),summary:esc(l.summary),category:esc(l.category),heroMedia:heroMedia(l),location:esc(l.location),propertyType:esc({hotel:'Hotel',resort:'Resort',lodge:'Lodge',villa:'Villa / Apartment'}[l.propertyType]),bestFor:esc(l.bestFor),enquiryUrl:enquiry(l.title),introText:esc(l.body[0]),remainingBodyHtml:paras(l.body.slice(1)),highlightsHtml:items(l.highlights),planningHtml:planning(l.planning),sourcesHtml:sources(l.sources),reviewed:esc(l.reviewed),relatedCards:list(related,e=>detailRecommendation(e,'stay',e.group===l.group?'Similar setting':'Another place to stay')),arrangementsHtml:`<div>${[['rooms','Rooms & guests'],['inclusions','Meals & activities'],['transport','Getting around']].map(([key,label],i)=>`<details id="${['rooms','meals','getting-around'][i]}"${i===0?' open':''}><summary>${esc(label)}<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 7 5 5 5-5"/></svg></summary><p>${esc(l.comparison[key])}</p></details>`).join('')}</div>`,contextualLinks:contextualLinks(l.slug),...stayGallery(l),
  })}));
}
write('eat-drink/index.html',layout({title:'Eat & Drink — Majestic Trunk Expeditions',description:'Explore Victoria Falls restaurants, cafés, Zimbabwean cooking, afternoon tea and bars. Find a setting and meal to suit your day.',content:fill(T('dining-index.html'),{eveningSlides:['the-boma-dining','simunye-theatre','dinner-cruise'].map(slug=>experiences.find(e=>e.slug===slug)).map(e=>`<article class="experience-carousel-slide" data-carousel-slide data-carousel-title="${esc(e.title)}" role="group" aria-roledescription="slide"><a class="experience-carousel-link" href="/experiences/${e.slug}/"><figure>${photo(e.media,e.alt)}</figure><div class="experience-carousel-copy"><span class="experience-carousel-category">${esc(e.category)}</span><h3>${esc(e.title)}</h3><p class="experience-carousel-summary">${esc(e.summary)}</p><p class="experience-carousel-duration">${esc(e.duration)}</p></div></a></article>`).join(''),directoryHtml:diningCatalogue(),diningHeroPhoto:photo('dining-banner','The riverside dining deck at Baines Restaurant',true,true),eveningCards:[['the-boma-dining','Dinner & drums','A Zimbabwean dinner with an interactive drumming programme.'],['simunye-theatre','Live theatre','Storytelling, puppetry, music and dance at Victoria Falls Theatre.'],['dinner-cruise','Dinner on the river','An upper Zambezi outing followed by dinner on board.']].map(([slug,label,description])=>{const e=experiences.find(e=>e.slug===slug);return `<article class="card dining-evening-card"><a class="card-main" href="/experiences/${e.slug}/"><figure>${photo(e.media,e.alt)}</figure><div class="card-body"><span class="dining-category">${label}</span><h3>${esc(e.title)}</h3><p class="card-summary">${description}</p><span class="card-link">Explore experience</span></div></a></article>`;}).join('')})}));
for (const v of dining) {
  const related=diningRecommendations.get(v.slug);
  write(`eat-drink/${v.slug}/index.html`,layout({title:`${v.title} — Eat & Drink — Majestic Trunk`,description:v.summary,content:fill(T('dining.html'),{
    title:esc(v.title),summary:esc(v.summary),category:esc(v.category),heroMedia:heroMedia(v),supportingMedia:supportingMedia(v),location:esc(v.location),atmosphere:esc(v.atmosphere),cuisine:esc(v.cuisine),bodyHtml:paras(v.body),highlightsHtml:items(v.highlights),planningHtml:planning(v.planning),sourcesHtml:sources(v.sources),reviewed:esc(v.reviewed),officialUrl:esc(v.officialUrl),mapUrl:esc('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.title+' '+v.location+' Victoria Falls Zimbabwe')),relatedCards:list(related,e=>detailRecommendation(e,'eat-drink',e.group===v.group?'A similar setting':'Another table to try')),relatedStay:v.relatedStay ? `<p class="related-stay"><a class="text-link" href="/stay/${v.relatedStay}/">Explore the hotel or lodge</a></p>` : '',
  })}));
}
for (const [file,title,description] of [
  ['about.html','About — Majestic Trunk Expeditions','Meet Majestic Trunk Expeditions: a Victoria Falls tour operator, booking partner and trip planner arranging activities, accommodation and itineraries.'],
  ['contact.html','Plan Your Visit — Majestic Trunk Expeditions','Enquire about activities, accommodation and your Victoria Falls itinerary.'],
  ['privacy.html','Privacy Policy — Majestic Trunk Expeditions','How Majestic Trunk Expeditions handles your information.'],
  ['travel-guide.html','Victoria Falls Travel Guide — Majestic Trunk','Seasonal water levels, a suggested three-night itinerary, dining ideas and practical planning.'],
]) write(file.replace(/\.html$/,'/index.html'),layout({title,description,content:fill(T(file),{activitarUrl:'/plan-your-trip/',enquiryEmail:esc(site.enquiryEmail),phone:esc(site.phone),phoneDisplay:esc(site.phoneDisplay),...(file==='travel-guide.html'?{guideHeroPhoto:photo('travel-guide-hero','Victoria Falls seen through the rainforest foliage',true,true)}:{})})}));
const notFoundContent=fill(T('404.html'),{developerName:esc(site.developerName),lostElephant:photo('lost-elephant-404','A puzzled elephant in front of a golden sun',true)});
// Deploy only referenced images; retain source records in src/data/media.json.
fs.cpSync(path.join(SRC,'assets/icons'),DIST,{recursive:true});
fs.mkdirSync(path.join(DIST,'assets/img'),{recursive:true});
fs.copyFileSync(path.join(SRC,'assets/img/logo.svg'),path.join(DIST,'assets/img/logo.svg'));
for (const id of usedMedia) for (const file of [media[id].file,media[id].small]) {
 const out=path.join(DIST,'assets/img',file);fs.mkdirSync(path.dirname(out),{recursive:true});fs.copyFileSync(path.join(SRC,'assets/img',file),out);
}
fs.mkdirSync(path.join(DIST,'assets/img/social'),{recursive:true});
fs.copyFileSync(path.join(SRC,'assets/img/social/home-social.png'),path.join(DIST,'assets/img/social/home-social.png'));
const pageFiles=[...routes].filter(f=>f.endsWith('.html'));
for (const rel of pageFiles) {
 const section=rel.startsWith('experiences/')?'/experiences/':rel.startsWith('stay/')?'/stay/':rel.startsWith('eat-drink/')?'/eat-drink/':`/${rel.replace(/index\.html$/,'')}`;
 const file=path.join(DIST,rel);let html=read(file);
 const pageDetailForShare=[...experiences.map(e=>({type:'experiences',entry:e})),...lodges.map(e=>({type:'stay',entry:e})),...dining.map(e=>({type:'eat-drink',entry:e}))].find(({type,entry})=>`${type}/${entry.slug}/index.html`===rel)?.entry;
 const sectionShareMedia={'experiences/index.html':'experiences-banner','stay/index.html':'palm-river-hotel','eat-drink/index.html':'dining-banner','travel-guide/index.html':'travel-guide-hero'}[rel];
 const shareMediaId=pageDetailForShare?.media||sectionShareMedia;
 const shareImage=shareMediaId?media[shareMediaId]:null;
 const shareImagePath=shareImage?`/assets/img/${shareImage.file}`:'/assets/img/social/home-social.png';
 const shareImageAlt=pageDetailForShare?pageDetailForShare.alt:shareMediaId?({ 'experiences-banner':'Aerial view of Victoria Falls and the upper Zambezi','palm-river-hotel':'The pool and riverside gardens at Palm River Hotel','dining-banner':'The riverside dining deck at Baines Restaurant','travel-guide-hero':'Victoria Falls seen through rainforest foliage'}[shareMediaId]||'Victoria Falls'): 'Majestic Trunk Expeditions logo on a white background, with Victoria Falls, Zimbabwe beneath it.';
 const shareUrl=siteOrigin+basePath+'/'+rel.replace(/index\.html$/,'');
 const shareWidth=shareImage?.width||1200,shareHeight=shareImage?.height||630;
 const shareType=shareImage?({'.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'}[path.extname(shareImage.file)]||'image/jpeg'):'image/png';
 html=html.replace(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${esc(shareUrl)}">`)
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(siteOrigin+basePath+shareImagePath)}">`)
  .replace(/<meta property="og:image:alt" content="[^"]*">/,`<meta property="og:image:alt" content="${esc(shareImageAlt)}">`)
  .replace(/<meta property="og:image:width" content="[^"]*">/,`<meta property="og:image:width" content="${shareWidth}">`)
  .replace(/<meta property="og:image:height" content="[^"]*">/,`<meta property="og:image:height" content="${shareHeight}">`)
  .replace(/<meta property="og:image:type" content="[^"]*">/,`<meta property="og:image:type" content="${shareType}">`)
  .replace(/<meta name="twitter:image" content="[^"]*">/,`<meta name="twitter:image" content="${esc(siteOrigin+basePath+shareImagePath)}">`)
  .replace(/<meta name="twitter:image:alt" content="[^"]*">/,`<meta name="twitter:image:alt" content="${esc(shareImageAlt)}">`);
 html=html.replace(`<a href="${section}">`,`<a href="${section}" aria-current="${rel!==section.slice(1)+'index.html'?'location':'page'}">`);
 // Keep a subtle Explore label inside each card's single link.
 html=html.replace(/<article class="card[^"]*"[^>]*>[\s\S]*?<\/article>/g,cardHtml=>cardHtml.replace(/<span class="card-link">[\s\S]*?<\/span>/,'<span class="card-link">Explore <svg class="card-explore-arrow" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4 2h10v10h-2.5V6.27L3.77 14 2 12.23 9.73 4.5H4Z"/></svg></span>'));
 const detailEntry=tripEntries.find(e=>e.url===`/${rel.replace(/index\.html$/,'')}`);
 if(detailEntry){
  html=html.replace(/(<aside class="booking-aside[^"]*"[^>]*>)([\s\S]*?)(<\/aside>)/,(all,start,body,end)=>start+body.replace('</a>','</a>'+tripButton(detailEntry))+end);
  html=html.replace(/(<div class="experience-mobile-action">[\s\S]*?<\/a>)/, '$1'+tripButton(detailEntry));
 }
 html=html.replace('</head>',`  <link rel="canonical" href="${esc(shareUrl)}">\n</head>`);
 ensure(!/\{\{\w+\}\}/.test(html),`Unresolved template in ${rel}`);fs.writeFileSync(file,html);
}
// The host serves this document with HTTP 404 for unknown routes. Keep it out
// of the canonical inventory, sitemap and legacy-redirect generation.
write('404.html',layout({title:'Page Not Found — Majestic Trunk Expeditions',description:'Find your way back to Majestic Trunk experiences, accommodation and trip planning.',content:notFoundContent,footerless:true}).replace('</head>','  <meta name="robots" content="noindex, follow">\n</head>'));
write('robots.txt','User-agent: *\nAllow: /\nSitemap: https://majestictrunk.com/sitemap.xml\n');
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pageFiles.map(f=>`<url><loc>https://majestictrunk.com/${f.replace(/index\.html$/,'')}</loc></url>`).join('')}</urlset>\n`);
// Keep old bookmarks usable on a plain static server. Hosts supporting
// _redirects use permanent HTTP redirects; other hosts get a small HTML fallback.
const redirectRules=[];
for (const rel of pageFiles) {
 const target=`/${rel.replace(/index\.html$/,'')}`;
 redirectRules.push(`/${rel} ${target} 301`);
 if (rel==='index.html') continue;
 const legacy=rel.replace(/\/index\.html$/,'.html');
 // The three directory indexes already existed at these clean URLs.
 if (['experiences.html','stay.html','eat-drink.html'].includes(legacy)) continue;
 redirectRules.push(`/${legacy} ${target} 301`);
 write(legacy,`<!DOCTYPE html><html lang="en" data-legacy-redirect><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page moved — Majestic Trunk</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="https://majestictrunk.com${target}"><script>window.location.replace(${JSON.stringify(target)} + window.location.search + window.location.hash);</script><noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript></head><body><h1>This page has moved</h1><p><a href="${target}">Continue to the page</a>.</p></body></html>\n`);
}
write('_redirects',redirectRules.join('\n')+'\n');
// Optional local comparison pages, excluded from navigation and the sitemap.
if (process.argv.includes('--filter-previews')) {
 const original = read(path.join(DIST,'experiences/index.html'));
 for (const [number,label] of [[1,'Minimal text link'],[2,'Quiet utility row']]) {
  const html = original
   .replace('<div data-experience-directory>',`<div data-experience-directory class="filter-preview filter-preview-${number}">`)
   .replace('Explore with Majestic Trunk',`Option ${number} · ${label}`)
   .replace('</head>','<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/css/filter-previews.css"></head>');
  write(`previews/filters-${number}/index.html`,html);
 }
 console.log('Filter comparisons: /previews/filters-1/ and /previews/filters-2/');
}
// Optional accommodation design studies, outside the canonical page inventory.
if (process.argv.includes('--stay-previews')) {
 const lodge=lodges.find(l=>l.slug==='palm-river-hotel');
 require('./scripts/stay-previews')({original:read(path.join(DIST,`stay/${lodge.slug}/index.html`)),lodge,esc,photo,linkIcon,write});
 console.log('Stay design comparisons: /previews/stays/');
}
// Optional experience and dining detail studies, outside the canonical page inventory.
if (process.argv.includes('--detail-previews')) {
 const originals={experience:read(path.join(DIST,'experiences/sunset-cruise/index.html')),dining:read(path.join(DIST,'eat-drink/lookout-cafe/index.html'))};
 require('./scripts/detail-previews')({experiences,dining,originals,esc,photo,linkIcon,write});
 console.log('Experience and dining detail comparisons: /previews/details/');
}
// A project Pages site lives beneath /repository/ rather than at the domain root.
// Keep source routes unchanged, and adapt the generated HTML for that deployment.
for(const rel of routes){
 const file=path.join(DIST,rel);
 if(rel.endsWith('.html')){
  let html=read(file);
  // Refresh styles when their contents change, including cached local previews.
  html=html.replace(/href="(\/assets\/css\/[^"?]+\.css)"/g,(_,asset)=>{
   const version=createHash('sha256').update(fs.readFileSync(path.join(DIST,asset))).digest('hex').slice(0,10);
   return `href="${asset}?v=${version}"`;
  });
  if(emailOnly&&rel==='contact/index.html')html=html.replace('data-enquiry-send disabled>Send enquiry','data-enquiry-send disabled>Prepare email enquiry').replace('Your selections are included automatically.', 'Your selections are included automatically. Prepare your enquiry below, then send it using your email app or copy it into your email service.');
  if(basePath){
   html=html.replace(/((?:href|src|action)=")\/(?!\/)/g,`$1${basePath}/`)
    .replace(/srcset="([^"]+)"/g,(_,value)=>`srcset="${value.replace(/(^|,\s*)\//g,`$1${basePath}/`)}"`)
    .replace(/window.location.replace\(("[^"]*")/g,(_,target)=>`window.location.replace(${JSON.stringify(basePath+JSON.parse(target))}`);
  }
  html=html.replaceAll('https://majestictrunk.com/',siteOrigin+basePath+'/');
  fs.writeFileSync(file,html);
 }else if(rel==='sitemap.xml'||rel==='robots.txt')fs.writeFileSync(file,read(file).replaceAll('https://majestictrunk.com/',siteOrigin+basePath+'/'));
}
write('.nojekyll','');
console.log(`✓ built ${pageFiles.length} pages · ${experiences.length} experiences · ${lodges.length} stays · ${dining.length} dining venues · ${usedMedia.size} photos → dist/`);
