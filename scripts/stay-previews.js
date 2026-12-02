/* Local design studies. These routes never enter the public sitemap. */
module.exports=function stayPreviews({original,lodge,esc,photo,linkIcon,write}){
 const paragraphs=lodge.body.map(p=>`<p>${esc(p)}</p>`).join('');
 const gallery=original.match(/<section class="experience-copy-section stay-gallery"[\s\S]*?<\/section>/)[0];
 const enquiry=original.match(/<aside class="booking-aside[\s\S]*?<\/aside>/)[0];
 const source=original.match(/<details class="source-note">[\s\S]*?<\/details>/)[0];
 const highlights=`<ul class="study-highlights">${lodge.highlights.map(h=>`<li>${esc(h)}</li>`).join('')}</ul>`;
 const facts=`<dl class="study-facts"><div><dt>Setting</dt><dd>${esc(lodge.location)}</dd></div><div><dt>Stay style</dt><dd>${esc(lodge.category)}</dd></div><div><dt>Rates</dt><dd>Quoted for your dates</dd></div></dl>`;
 const roomDetails=Object.entries(lodge.comparison).map(([key,value],i)=>`<div><span class="study-detail-number">0${i+1}</span><h3>${{rooms:'Rooms & guests',inclusions:'Meals & activities',transport:'Getting around'}[key]}</h3><p>${esc(value)}</p></div>`).join('');
 const enquiryCompact=enquiry.replace(/<span class="label">Plan your stay<\/span><h2>[\s\S]*?<\/h2>/,'<span class="label">Your stay, arranged</span><h2>Make it part of your trip.</h2>').replace('Enquire about this property','Enquire about this stay');
 const designs=[
  {slug:'editorial',number:1,title:'The editorial stay',description:'An open layout with a short introduction, generous photography and clear detail columns.',body:`
   <div class="study-editorial-intro wrap" id="stay-details"><div><span class="label">The setting & the stay</span><h2>On the banks<br>of the Zambezi.</h2><p class="study-fit">${esc(lodge.bestFor)}</p></div><div class="study-prose">${paragraphs}</div></div>
   <div class="study-editorial-photos"><div class="wrap">${gallery}</div></div>
   <section class="study-editorial-details wrap"><div class="study-section-heading"><span class="label">Make yourself at home</span><h2>Rooms, meals & getting around.</h2></div><div class="study-detail-columns">${roomDetails}</div>${facts}</section>
   <section class="study-editorial-enquiry"><div class="wrap study-editorial-enquiry-grid"><div><span class="label">Why consider this stay</span><h2>What stands out.</h2>${highlights}</div>${enquiryCompact}</div></section><div class="wrap study-source">${source}</div>`},
  {slug:'compact',number:2,title:'The compact guide',description:'A shorter page with useful tabs and an enquiry panel alongside the information.',body:`
   <div class="wrap study-compact-intro" id="stay-details"><span class="label">At a glance</span><h2>${esc(lodge.bestFor)}</h2>${facts}</div>
   <div class="wrap study-compact-layout"><section class="study-tabbed" data-stay-tabs><nav class="study-tabs" aria-label="Explore this property"><button type="button" id="study-tab-overview" data-study-tab="overview">Overview</button><button type="button" id="study-tab-rooms" data-study-tab="rooms">Rooms & details</button><button type="button" id="study-tab-photos" data-study-tab="photos">Photos <span>${lodge.gallery.length}</span></button></nav>
    <section class="study-tab-panel" id="study-panel-overview" data-study-panel="overview" aria-labelledby="study-tab-overview"><figure class="study-overview-photo">${photo(lodge.gallery[0].media,lodge.gallery[0].alt)}<figcaption>${esc(lodge.gallery[0].caption)}</figcaption></figure><div class="study-prose"><h2>The setting & the stay</h2>${paragraphs}</div>${highlights}</section>
    <section class="study-tab-panel" id="study-panel-rooms" data-study-panel="rooms" aria-labelledby="study-tab-rooms"><div class="study-prose"><span class="label">Rooms & arrangements</span><h2>Rooms, meals & transfers.</h2></div><div class="study-detail-rows">${roomDetails}</div>${source}</section>
    <section class="study-tab-panel" id="study-panel-photos" data-study-panel="photos" aria-labelledby="study-tab-photos">${gallery}</section>
   </section><div class="study-compact-aside">${enquiryCompact}<p class="study-quote-note">Availability, room arrangements and inclusions are confirmed with your quotation.</p></div></div>`},
  {slug:'visual',number:3,title:'The visual stay',description:'A photo-led layout with a concise introduction and expandable practical details.',body:`
   <div class="wrap study-visual-intro" id="stay-details"><span class="label">The setting & the stay</span><h2>${esc(lodge.bestFor)}</h2><p>${esc(lodge.body[0])}</p></div>
   <div class="wrap study-visual-layout"><div class="study-visual-gallery">${gallery}<div class="study-prose study-visual-story"><p>${esc(lodge.body[1])}</p></div></div><div class="study-visual-information"><span class="label">A stay at ${esc(lodge.title)}</span><h2>Useful details.</h2>${highlights}<div class="study-disclosures">${Object.entries(lodge.comparison).map(([key,value],i)=>`<details${i===0?' open':''}><summary>${{rooms:'Rooms & guests',inclusions:'Meals & activities',transport:'Getting around'}[key]}<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 7 5 5 5-5"/></svg></summary><p>${esc(value)}</p></details>`).join('')}</div>${facts}${source}</div></div>
   <div class="study-visual-enquiry"><div class="wrap">${enquiryCompact}</div></div>`},
 ];
 for(const design of designs){
  let html=original.replace(/<article class="stay-detail">([\s\S]*?)<\/article>/,(_,body)=>{
   const hero=body.match(/^\s*<header class="photo-hero[\s\S]*?<\/header>/)[0];
   return `<article class="stay-detail stay-study stay-study-${design.slug}">${hero}${design.body}</article>`;
  });
  html=html.replace('</head>','<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/css/stay-previews.css"></head>')
   .replace(/<link rel="canonical"[^>]+>/,'')
   .replace('<title>',`<title>Draft ${design.number} · `)
   .replace('<main id="main" tabindex="-1">',`<main id="main" tabindex="-1"><nav class="study-draft-nav" aria-label="Design previews"><a href="/previews/stays/">${linkIcon()} Compare the three layouts</a><span>Draft ${design.number} · ${design.title}</span></nav>`)
   .replace('</body>','<script src="/assets/js/stay-previews.js" defer></script></body>');
  // The hero shortcut must reveal the photos tab before opening its viewer.
  html=html.replace('class="stay-photo-link"','data-study-show-photos class="stay-photo-link"');
  write(`previews/stays/${design.slug}/index.html`,html);
 }
 const icon=linkIcon();
 write('previews/stays/index.html',`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Three stay page designs — Majestic Trunk</title><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/css/tokens.css"><link rel="stylesheet" href="/assets/css/stay-previews.css"></head><body class="study-board" data-preview-board data-device="desktop"><main>
 <header class="study-board-heading"><div><span class="label">Majestic Trunk · Design studies</span><h1>Three ways to explore a stay.</h1><p>Same property, hero and recommendations. Three different approaches to the content in between.</p></div><a href="/stay/${lodge.slug}/">Current page ${icon}</a></header>
 <div class="study-board-controls"><div class="study-segment" role="group" aria-label="Preview size"><button type="button" data-preview-device="desktop" aria-pressed="true">Desktop</button><button type="button" data-preview-device="mobile" aria-pressed="false">Mobile</button></div><div class="study-segment" role="group" aria-label="Starting position"><button type="button" data-preview-position="middle" aria-pressed="true">Middle content</button><button type="button" data-preview-position="hero" aria-pressed="false">From the hero</button></div><p>Scroll inside a preview, or open it at full size.</p></div>
 <div class="study-board-columns">${designs.map(d=>`<section class="study-board-option"><header><span class="study-option-number">0${d.number}</span><h2>${d.title}</h2>${d.number===3?'<span class="study-recommended">My pick</span>':''}<p>${d.description}</p><a href="/previews/stays/${d.slug}/" target="_blank" rel="noopener">Open full view ${icon}</a></header><div class="study-preview-frame"><iframe src="/previews/stays/${d.slug}/" data-preview-src="/previews/stays/${d.slug}/" title="${d.title} — interactive preview"></iframe></div></section>`).join('')}</div>
 </main><script src="/assets/js/stay-previews.js" defer></script></body></html>`);
};
