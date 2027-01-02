'use strict';

const $ = selector => document.querySelector(selector);
const websiteDOI = $('meta[name="citation_doi"]').content;
const licenseURL = $('link[rel="license"]').href;
const layers = ['quantum', 'genome', 'connectome'];
const paths = {
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16 16 5.1 5.1"/>',
  bookmark: '<path d="M5 4a1.6 1.6 0 0 1 1.6-1.6h10.8A1.6 1.6 0 0 1 19 4v17.5l-7-4.8-7 4.8Z"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="M2.5 12h19m-6.7-6.5 6.7 6.5-6.7 6.5"/>',
  left: '<path d="M21.5 12h-19m6.7-6.5L2.5 12l6.7 6.5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
  flower: '<path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z" fill="currentColor" stroke="none"/>',
};
const icon = (name, size = 22) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
const safe = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Localize displayed numbers while keeping links and bookmarks edition-independent.
const digits = value => lang === 'en' ? String(value) : String(value).replace(/[0-9]/g, d => '०१२३४५६७८९'[d]);
const pad = n => digits(String(n).padStart(2, '0'));
const layerName = key => t.layers[layers.indexOf(key)];
const chapterOf = entry => parseInt(entry.id, 10);
const entries = key => window.editions[lang][key];
const getEntry = (key, id) => layers.includes(key) && entries(key).find(s => s.id === id);
const chapterURL = (key, n) => `#/${key}/chapter/${n}`;
const entryURL = (key, entry) => `#/${key}/${entry.id}`;
const btn = (action, label, symbol, size = 21) => `<button type="button" class="icon-btn" data-action="${action}" aria-label="${label}" title="${label}">${icon(symbol,size)}</button>`;

function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem('qs:' + key)) ?? fallback; }
  catch { return fallback; }
}
function remember(key, value) {
  try { localStorage.setItem('qs:' + key, JSON.stringify(value)); }
  catch { notify(t.local); }
}
let messageTimer;
function notify(text) {
  const notice = $('#notice');
  clearTimeout(messageTimer);
  notice.textContent = text;
  notice.classList.add('show');
  messageTimer = setTimeout(() => notice.classList.remove('show'), 2400);
}

const preferred = stored('language','en');
let lang = typeof preferred === 'string' && Object.hasOwn(languages,preferred) ? preferred : 'en';
let t = copy[lang];
const bookmarksOnDevice = stored('bookmarks', []);
const saved = new Set(Array.isArray(bookmarksOnDevice) ? bookmarksOnDevice.filter(id =>
  typeof id === 'string' && /^(quantum|genome|connectome)\/(?:[1-9]|1[0-8])\.[1-6]$/.test(id)
) : []);
const dialog = $('#search');
const plate = $('#plate');
const main = $('#main');
let theme = 0;
// These are editorial pairings. Each link keeps the original book's numbering.
const threads = [
  ['6.2','10.4','11.1'],
  ['5.5','4.1','17.6'],
  ['1.1','1.1','3.3'],
  ['4.2','1.6','14.2'],
];

function brand() {
  return `<a class="brand" href="#/" aria-label="${t.title}"><img src="assets/mark.svg" width="44" height="44" alt="">${t.title}</a>`;
}

function chromeFor(route) {
  const active = route === 'about' ? 2 : !route ? 0 : route === 'bookmarks' ? -1 : 1;
  $('#masthead').innerHTML = `<a class="skip" href="#main">${t.skip}</a><div class="bar">
    ${brand()}
    <nav id="nav" aria-label="${t.menu}">${t.nav.map((label,i) => `<a href="#/${['','index','about'][i]}" ${i===active?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
    <div class="tools">
      <nav class="editions" aria-label="${t.language}">
        ${icon('globe',19)}
        ${Object.keys(languages).filter(code => code !== lang).map(code =>
          `<button type="button" lang="${code}" data-lang="${code}" title="${languages[code]}">${copy[code].readIn}</button>`).join('')}
      </nav>
      <div class="actions">
        ${btn('search',t.search,'search',22)}
        <a class="icon-btn marks" href="#/bookmarks" title="${t.marks}" aria-label="${t.marks}" ${route==='bookmarks'?'aria-current="page"':''}>${icon('bookmark',21)}</a>
        <button class="icon-btn burger" data-action="menu" aria-label="${t.menu}" aria-controls="nav" aria-expanded="false">${icon('menu')}</button>
      </div>
    </div>
  </div>`;
  $('#footer').innerHTML = `<p class="byline">
    ${brand()} <span>${t.footerBy} <a href="#/about">${t.author}</a> <span role="img" aria-label="${t.copyright}" title="${t.copyright}">©</span></span>
  </p>
  <div class="publication-links">
    <a class="doi" href="https://doi.org/${websiteDOI}" target="_blank" rel="noopener noreferrer" title="${t.zenodo}">
      <span lang="en"><span class="zenodo-label">Zenodo </span>DOI</span>
      <span class="doi-id" dir="ltr"><span class="doi-prefix">https://doi.org/</span>${websiteDOI}</span>
      ${icon('external',14)}<span class="sr">${t.zenodo}</span>
    </a>
    <a class="license" href="${licenseURL}" target="_blank" rel="license noopener noreferrer" title="${t.license}">
      <span lang="en">CC BY 4.0</span>${icon('external',14)}<span class="sr">${t.license}</span>
    </a>
  </div>`;
}

// The three petitions are epigraphs. Their order here follows the books.
const invocations = {
  quantum: 'असतो मा सद्गमय ।',
  genome: 'मृत्योर्मामृतं गमय ।',
  connectome: 'तमसो मा ज्योतिर्गमय ।',
};

function verseLabel(key) {
  return `<span class="petition">
    <span id="verse-${key}" lang="sa">${invocations[key]}</span>
    <span class="verse-tip" role="tooltip" id="tip-${key}" hidden><span>${t.invocationMeanings[key]}</span></span>
  </span>`;
}

function risingField() {
  return `<div class="rising-field">
    <canvas class="field-art" role="img" aria-label="${t.fieldDescription}"></canvas>
    ${layers.slice().reverse().map(key => `<div class="field-level ${key}" data-layer="${key}">
      <a class="invocation ${key}" href="#/${key}" aria-labelledby="label-${key} verse-${key}" aria-describedby="tip-${key}">
        <span class="layer-caption" id="label-${key}">${layerName(key)}</span>
        ${verseLabel(key)}
      </a>
    </div>`).join('')}
    <button type="button" class="field-toggle" data-pause="${t.pauseField}" data-play="${t.playField}"
            aria-label="${t.pauseField}" title="${t.pauseField}" hidden>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path class="pause" d="M4 3h2.5v10H4zm5.5 0H12v10H9.5z"/>
        <path class="play" d="M5 2.5 13 8l-8 5.5z"/>
      </svg>
    </button>
  </div>`;
}

function downloadBook(key, code = lang, compact = false) {
  const filename = `${key}-sutras-${code}.pdf`;
  const label = `${t.download} · ${t.books[layers.indexOf(key)]} · ${languages[code]}`;
  const text = compact ? `<span lang="${code}">${languages[code]}</span>` : t.download;
  return `<a class="book-download" href="downloads/${filename}" download="${filename}" hreflang="${code}"
    type="application/pdf" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${icon('download',17)}${text}</a>`;
}

function home() {
  return `<div class="hero">
    <div class="hero-text">
      <div lang="sa" class="title-sa embellished">क्वाण्टम् सूत्राणि</div>
      <h1>${t.title}</h1>
      <p>${t.tagline}</p>
    </div>
    ${risingField()}
  </div>
  <div class="layers shell">
    ${layers.map((key,i) => `<article class="layer-card ${key}">
      <div class="book-display" aria-hidden="true">
        <span class="book-stage">
          <span class="volume">
            <span class="book-back"></span>
            <span class="book-pages"></span>
            <span class="book-top"></span>
            <span class="book-foot"></span>
            <span class="book-spine"><span class="spine-title">${t.books[i]}${icon('flower')}<small>${t.author}</small></span></span>
            <span class="book-front"><img src="assets/covers/${key}-${lang}.jpg" alt="" width="1600" height="2560" fetchpriority="high"></span>
          </span>
        </span>
      </div>
      <div class="card-text">
        <div class="layer-no smallcaps">${t.layer} ${pad(i+1)} · ${t.layers[i]}</div>
        <h2>${t.subjects[i]}</h2>
        <a class="card-link" href="#/${key}" aria-label="${t.books[i]} · ${t.open}">${t.open} ${icon('right',21)}</a>
        ${downloadBook(key)}
      </div>
    </article>`).join('')}
  </div>
  <section class="threads shell">
    <div class="divider" aria-hidden="true"></div>
    <div class="thread-head">
      <span class="smallcaps">${t.related}</span>
      <div class="stepper"><span class="theme-count">${pad(theme+1)} / ${pad(threads.length)}</span>${btn('prev-theme',t.prevTheme,'left',19)}${btn('next-theme',t.nextTheme,'right',19)}</div>
    </div>
    <div class="thread-body" aria-live="polite">${threadBody()}</div>
  </section>`;
}

function threadBody() {
  return `<h2>${t.questions[theme]}</h2>
    <div class="parallels">${layers.map((key,i) => {
      const s = getEntry(key,threads[theme][i]);
      return `<a class="parallel ${key}" href="${entryURL(key,s)}">
        <span class="eyebrow">${layerName(key)} &nbsp;${digits(s.id)}</span>
        <span class="sa" lang="sa">${safe(s.sanskrit)}</span>
        <span class="meaning">${safe(s.translation)}</span>
        ${icon('right',19)}
      </a>`;
    }).join('')}</div>`;
}

function layerMenu(active) {
  return `<div class="layer-menu">${['index', ...layers].map(key => `<a href="#/${key}" class="${key}" ${active===key?'aria-current="page"':''}>${key==='index'?t.all:layerName(key)}</a>`).join('')}</div>`;
}

function indexPage() {
  return `<section class="inner shell">
    <div class="page-title"><h1>${t.nav[1]}</h1><p>${digits(324)} ${t.sutras} &nbsp; · &nbsp; ${digits(54)} ${t.chapters}</p></div>
    ${layerMenu('index')}
    <div class="index-grid">${layers.map(key => `
      <section class="${key}">
        <a class="index-title" href="#/${key}"><img alt="" width="104" height="70" src="assets/art/${key}.webp"><h2>${layerName(key)}</h2></a>
        ${entries(key).filter(s=>s.id.endsWith('.1')).map((s,i) =>
          `<a class="index-chapter" href="${chapterURL(key,i+1)}"><span class="num">${pad(i+1)}</span>${safe(s.chapter)}${icon('right',17)}</a>`).join('')}
      </section>`).join('')}
    </div>
  </section>`;
}

function markButton(key, s) {
  const id = key + '/' + s.id;
  const exists = saved.has(id);
  const text = exists ? t.remove : t.save;
  return `<button type="button" class="icon-btn save" data-save="${id}" aria-pressed="${exists}" title="${text}" aria-label="${text} · ${layerName(key)} ${digits(s.id)}">${icon('bookmark',20)}</button>`;
}

function row(key, s, source = false) {
  return `<div class="row ${key}">
    <a href="${entryURL(key,s)}">
      <span class="num">${digits(s.id)}</span>
      <span class="line-pair">
        ${source ? `<span class="eyebrow">${layerName(key)} · ${safe(s.chapter)}</span>` : ''}
        <span class="sa" lang="sa">${safe(s.sanskrit)}</span>
        <span>${safe(s.translation)}</span>
      </span>
    </a>
    ${markButton(key,s)}
  </div>`;
}

function chapter(key, number) {
  const rows = entries(key).slice((number-1)*6,number*6);
  const chapters = entries(key).filter(s => s.id.endsWith('.1'));
  return `<section class="inner narrow ${key}">
    <div class="page-title book-title">
      <img class="layer-image" src="assets/art/${key}.webp" alt="">
      <h1>${t.books[layers.indexOf(key)]}</h1>
      <button type="button" class="book-invocation embellished" aria-labelledby="verse-${key}" aria-describedby="tip-${key}">${verseLabel(key)}</button>
      <p>${digits(108)} ${t.sutras} &nbsp; · &nbsp; ${digits(18)} ${t.chapters}</p>
      ${downloadBook(key)}
    </div>
    ${layerMenu(key)}
    <div class="chapter-head">
      <div><p class="smallcaps">${t.chapter} ${pad(number)}</p><h2>${safe(rows[0].chapter)}</h2></div>
      <label class="picker">${icon('list',18)} <span>${t.contents}</span> ${icon('down',16)}
        <select aria-label="${t.choose}" id="select-chapter" data-layer="${key}">
          ${chapters.map((s,i) => `<option value="${i+1}" ${number===i+1?'selected':''}>${digits(i+1)}. ${safe(s.chapter)}</option>`).join('')}
        </select>
      </label>
    </div>
    ${chapterOpening(rows[0].opening)}
    <div class="entry-list">${rows.map(s => row(key,s)).join('')}</div>
    ${prevNext(number>1 && chapterURL(key,number-1),number<18 && chapterURL(key,number+1),t.chapter+' '+digits(number-1),t.chapter+' '+digits(number+1),'#/index',t.nav[1])}
  </section>`;
}

function prevNext(prev, next, prevLabel, nextLabel, center, centerLabel) {
  return `<div class="pager">
    ${prev ? `<a rel="prev" href="${prev}">${icon('left',19)}${prevLabel}</a>` : '<span></span>'}
    <a href="${center}" class="center-link" aria-label="${centerLabel}">${icon('list',18)}<span>${centerLabel}</span></a>
    ${next ? `<a rel="next" href="${next}">${nextLabel}${icon('right',19)}</a>` : '<span></span>'}
  </div>`;
}

function figure(part) {
  return `<figure>
    <button type="button" class="enlarge" data-action="enlarge" aria-haspopup="dialog" aria-label="${t.enlarge}" title="${t.enlarge}">
      <img src="${part.image}" width="${part.width}" height="${part.height}" alt="" loading="lazy" decoding="async">
      ${icon('expand',17)}
    </button>
    <figcaption>${safe(part.caption)}</figcaption>
  </figure>`;
}

function chapterOpening(opening) {
  if (!opening) return '';
  return `<details class="opening">
    <summary>${t.opening} ${icon('down',19)}</summary>
    <div class="prose">
      ${figure(opening)}
      <div>
        <h3><span lang="sa">${safe(opening.sanskrit)}</span> <span lang="sa-Latn">${safe(opening.roman)}</span></h3>
        ${opening.paragraphs.map(p=>`<p>${p}</p>`).join('')}
        ${opening.sources.length ? `<ol lang="en" aria-label="${t.sources}">${opening.sources.map(item=>`<li>${item}</li>`).join('')}</ol>` : ''}
      </div>
    </div>
  </details>`;
}

function showPlate(button) {
  const src = button.querySelector('img').getAttribute('src');
  const caption = button.closest('figure').querySelector('figcaption').textContent;
  plate.innerHTML = `<div class="plate-panel">
    <div class="plate-tools">
      <button type="button" data-action="zoom" aria-pressed="false">${t.zoomIn}</button>
      ${btn('close-plate',t.close,'close',22)}
    </div>
    <div class="plate-view" tabindex="0"><img src="${src}" alt=""></div>
    <p id="plate-caption">${safe(caption)}</p>
  </div>`;
  plate.showModal();
}

function zoomPlate() {
  const view = plate.querySelector('.plate-view');
  const zoomed = view.classList.toggle('zoomed');
  const toggle = plate.querySelector('[data-action="zoom"]');
  toggle.textContent = zoomed ? t.zoomOut : t.zoomIn;
  toggle.setAttribute('aria-pressed',zoomed);
  view.scrollTo((view.scrollWidth-view.clientWidth)/2,(view.scrollHeight-view.clientHeight)/2);
}

function reader(key, s) {
  const n = chapterOf(s);
  const all = entries(key);
  const index = all.indexOf(s);
  const prev = all[index-1], next = all[index+1];
  const link = chapterURL(key,n);
  const turn = prevNext(prev && entryURL(key,prev),next && entryURL(key,next),
    `${t.prev} ${digits(prev?.id)}`,`${t.next} ${digits(next?.id)}`,link,t.chapter+' '+digits(n));
  const sources = [...new Set([...s.sources, ...(s.closer?.sources || [])])];
  const matching = threads.find(group => group[layers.indexOf(key)] === s.id);
  return `<article class="reader narrow ${key}">
    <div class="reading-bar">
      <a href="${link}">${icon('left',19)}<span>${layerName(key)} &nbsp; / &nbsp; ${safe(s.chapter)}</span></a>
      <div class="read-tools">${markButton(key,s)}</div>
    </div>
    <div class="verse">
      <p class="smallcaps embellished">${t.sutra} ${digits(s.id)}</p>
      <h1 lang="sa">${safe(s.sanskrit)}</h1>
      <p lang="sa-Latn" class="roman">${safe(s.roman)}</p>
      <p class="translation">${safe(s.translation)}</p>
    </div>
    ${turn}
    <div class="prose">
      <details class="gloss" open><summary>${t.words} ${icon('down',20)}</summary>
        <dl>${s.words.map(([word,meaning])=>`<div><dt lang="sa-Latn">${safe(word)}</dt><dd>${safe(meaning)}</dd></div>`).join('')}</dl>
      </details>
      ${figure(s)}
      <h2>${t.commentary}</h2>
      ${s.paragraphs.map(p=>`<p>${p}</p>`).join('')}
      ${s.closer ? `<details class="closer">
        <summary><span><span class="smallcaps">${t.closer}</span>${safe(s.closer.title)}</span>${icon('down',20)}</summary>
        ${figure(s.closer)}
        ${s.closer.paragraphs.map(p=>`<p>${p}</p>`).join('')}
      </details>` : ''}
      ${sources.length ? `<details><summary>${t.sources} (${digits(sources.length)}) ${icon('down',20)}</summary>
        <ol lang="en">${sources.map(item=>`<li>${item}</li>`).join('')}</ol></details>` : ''}
    </div>
    ${turn}
    ${matching ? `<div class="pairings"><p class="smallcaps">${t.related}</p>${layers.map((k,i)=>k===key?'':row(k,getEntry(k,matching[i]),true)).join('')}</div>`:''}
  </article>`;
}

function bookmarks() {
  const items = [...saved].reverse().map(id => {
    const [key, num] = id.split('/');
    const s = getEntry(key,num);
    return s ? row(key,s,true) : '';
  }).join('');
  return `<section class="inner narrow"><div class="page-title"><h1>${t.marks}</h1></div>
    ${items ? `<div class="entry-list">${items}</div>` : `<div class="empty">
      ${icon('bookmark',34)}<h2>${t.none}</h2><p>${t.tips}</p><a href="#/index">${t.nav[1]}${icon('right',20)}</a>
    </div>`}</section>`;
}

function about() {
  const local = location.protocol === 'file:';
  return `<article class="inner narrow about">
    <div class="page-title"><h1>${t.about}</h1><p>${t.by}</p></div>
    <div class="prose"><p class="intro">${t.intro}</p><p>${t.story}</p></div>
    <div class="covers">${layers.map((key,i)=>`<a class="${key}" href="#/${key}"><img src="assets/covers/${key}-${lang}.jpg" alt="${t.books[i]}" loading="lazy"><span>${t.layers[i]}${icon('right',17)}</span></a>`).join('')}</div>
    <section class="prose book-files" aria-labelledby="pdf-title">
      <h2 id="pdf-title">${t.downloads}</h2>
      ${layers.map((key,i) => `<div class="download-row ${key}"><h3>${t.books[i]}</h3>
        ${['en','hi','ne'].map(code => downloadBook(key,code,true)).join('')}
      </div>`).join('')}
    </section>
    <div class="prose"><p class="theme-source">${t.themeSource} <cite lang="sa">बृहदारण्यकोपनिषद् १.३.२८</cite></p><h2>${t.reading}</h2><p>${t.guide}</p><p>${t.note}</p>
      <div class="guide-links">
        <a class="inline-link" href="#/quantum/18.5">${t.layers[0]} ${digits("18.5")} ${icon('right',21)}</a>
        <a class="inline-link" href="README.md" ${local ? 'target="_blank" rel="noopener"' : 'download="README.md"'}>${icon(local ? 'external' : 'download',19)} ${t.guideFile}</a>
      </div>
    </div>
  </article>`;
}

function normalize(text) {
  // Readers can search with a familiar spelling or omit the final halant.
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c\u200c\u200d]/g,'')
    .replace(/क्वा(?:ं|न्|ण्)टम्?/g, devanagariLayers[0])
    .replace(/ज[िी]नोम्?(?!ि)/g, devanagariLayers[1])
    .replace(/कनेक्टोम्?/g, devanagariLayers[2])
    .replace(/[०-९]/g,c=>String(c.charCodeAt(0)-0x0966)).replace(/\s+/g,' ').trim();
}

let corpus, results, limit;
function searchText(parts) {
  return normalize(parts.join(' ').replace(/<[^>]+>/g,'')
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'));
}
function searchIndex() {
  const records = [];
  for (const key of layers) {
    for (const s of entries(key)) {
      const chapter = [layerName(key), key, s.chapter];
      const {opening,closer} = s;
      if (opening) records.push({
        key, s, section:'opening',
        brief: searchText([...chapter, t.opening, opening.sanskrit, opening.roman]),
        body: searchText([opening.caption, ...opening.paragraphs, ...opening.sources])
      });
      const brief = searchText([s.id, ...chapter, s.sanskrit, s.roman, s.translation]);
      const mainText = searchText([...s.words.flat(), s.caption, ...s.paragraphs, ...s.sources]);
      const extra = closer && searchText([closer.title, closer.caption, ...closer.paragraphs, ...closer.sources]);
      records.push({key,s,brief,mainText,body:extra ? mainText + ' ' + extra : mainText});
    }
  }
  return records;
}

function resultLink({key,s,section}) {
  if (section === 'opening') {
    return `<a class="result ${key}" href="${chapterURL(key,chapterOf(s))}/opening">
      <span class="eyebrow">${layerName(key)} · ${t.chapter} ${digits(chapterOf(s))} · ${t.opening}</span>
      <span>${safe(s.chapter)}</span><span class="sa" lang="sa">${safe(s.opening.sanskrit)}</span>
    </a>`;
  }
  const extra = section === 'closer';
  return `<a class="result ${key}" href="${entryURL(key,s)}${extra?'/closer':''}">
      <span class="eyebrow">${layerName(key)} ${digits(s.id)} &nbsp; · &nbsp; ${safe(s.chapter)}${extra?' · '+t.closer:''}</span>
      <span>${safe(extra?s.closer.title:s.translation)}</span><span class="sa" lang="sa">${safe(s.sanskrit)}</span>
    </a>`;
}
function searchResults(more = false) {
  const query = normalize($('#query').value);
  if (!more) {
    limit = 24;
    if (!corpus) corpus = searchIndex();
    if (!query) {
      const suggestions = ['1.3','2.1','18.2'];
      results = layers.map((key,i)=>({key, s:getEntry(key,suggestions[i])}));
    } else {
      const terms = query.split(/\s+/);
      const number = terms.find(term=>/^\d{1,2}\.[1-6]$/.test(term));
      results = corpus.filter(({s,brief,body,section}) =>
        (!number || (!section && s.id === number)) && terms.every(term=>brief.includes(term) || body.includes(term))
      ).map(item=>({...item,
        section: item.section || (item.s.closer && terms.some(term =>
          !item.brief.includes(term) && !item.mainText.includes(term)) ? 'closer' : ''),
        score: (item.brief.includes(query) ? 3 : 0) +
        terms.filter(term=>item.brief.includes(term)).length + (item.body.includes(query)?1:0)
      })).sort((a,b)=>b.score-a.score);
    }
    $('#results').scrollTop = 0;
  } else limit += 24;
  $('#summary').textContent = query ? `${t.matches} · ${digits(results.length)}` : t.suggestions;
  $('#results').innerHTML = (results.slice(0,limit).map(resultLink).join('') || `<p>${t.empty}</p>`) +
    (limit<results.length ? `<button data-action="more" class="more">${t.more} ${icon('down',17)}</button>`:'');
  if (more) $('#results').children[limit-24]?.focus({preventScroll:true});
}

function showSearch() {
  dialog.innerHTML = `<div class="searchbox">
    <div class="query-box">
      <label id="search-title" for="query">${icon('search',23)}<span class="sr">${t.search}</span></label>
      <input type="search" id="query" placeholder="${t.placeholder}" autocomplete="off" autofocus>
      ${btn('close',t.close,'close')}
    </div>
    <div id="summary" class="smallcaps" role="status"></div>
    <div id="results"></div>
  </div>`;
  dialog.showModal();
  $('#query').focus();
  $('#query').oninput = () => searchResults();
  searchResults();
}


function hideVerseMeaning() {
  const tip = $('.verse-tip:not([hidden])');
  if (tip) tip.hidden = true;
}

function placeVerseMeaning(tip) {
  const anchor = tip.parentElement.getBoundingClientRect();
  const center = anchor.left + anchor.width / 2;
  const margin = tip.offsetWidth / 2 + 12;
  const x = Math.max(margin, Math.min(center, document.documentElement.clientWidth - margin));
  tip.style.setProperty('--shift', `${x-center}px`);
}

function bindVerseMeanings() {
  for (const verse of main.querySelectorAll('.invocation, .book-invocation')) {
    const tip = verse.querySelector('.verse-tip');
    const show = () => {
      hideVerseMeaning();
      tip.hidden = false;
      placeVerseMeaning(tip);
    };
    let touch = false;
    verse.onpointerenter = e => {
      touch = e.pointerType === 'touch';
      if (!touch) show();
    };
    verse.onpointerleave = e => {
      if (e.pointerType !== 'touch' && !verse.matches(':focus-visible')) tip.hidden = true;
    };
    verse.onfocus = () => { if (verse.matches(':focus-visible')) show(); };
    verse.onblur = () => { tip.hidden = true; };
    verse.onclick = e => {
      // A tap previews the meaning. A second tap follows the collection link.
      if (touch && e.detail && tip.hidden) {
        e.preventDefault();
        show();
      } else if (verse.tagName === 'BUTTON') {
        if (tip.hidden) show();
        else if (touch || !e.detail) tip.hidden = true;
      }
    };
  }
}
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.invocation, .book-invocation')) hideVerseMeaning();
});
window.addEventListener('resize', () => {
  const tip = $('.verse-tip:not([hidden])');
  if (tip) placeVerseMeaning(tip);
});

function showLinkedSection() {
  const [,key,sub,num,extra] = location.hash.split('/');
  if (!layers.includes(key)) return false;
  const detail = sub === 'chapter' && extra === 'opening' ? $('.opening')
    : num === 'closer' ? $('.closer') : null;
  if (!detail) return false;
  detail.open = true;
  detail.scrollIntoView({block:'start'});
  return true;
}

function render(moveFocus = true) {
  if (dialog.open) dialog.close();
  if (plate.open) plate.close();
  dialog.replaceChildren();
  $('#notice').classList.remove('show');
  let [,route,sub,num] = location.hash.split('/');
  let title = t.title, body;
  if (route === 'index') {
    title = t.nav[1];
    body = indexPage();
  } else if (route === 'about') {
    title = t.nav[2];
    body = about();
  } else if (route === 'bookmarks') {
    title = t.marks;
    body = bookmarks();
  } else if (layers.includes(route)) {
    const entry = getEntry(route,sub);
    const number = sub==='chapter' && Number.isInteger(+num) && +num>=1 && +num<=18 ? +num : 1;
    title = `${layerName(route)} ${entry ? digits(entry.id) : '· ' + entries(route)[(number-1)*6].chapter}`;
    body = entry ? reader(route,entry) : chapter(route,number);
  } else {
    route = '';
    body = home();
  }
  chromeFor(route);
  document.title = `${title} · ${route?t.title:t.author}`;
  main.innerHTML = body;
  document.body.classList.toggle('home',!route);
  document.documentElement.lang = lang;
  $('meta[name="description"]').content = t.tagline;
  bindVerseMeanings();
  if (moveFocus) {
    main.focus({preventScroll:true});
  }
  if (!showLinkedSection() && moveFocus) window.scrollTo(0,0);
}

function closeMenu() {
  $('#nav')?.classList.remove('expanded');
  $('.burger')?.setAttribute('aria-expanded','false');
}
document.addEventListener('focusin', event => {
  if ($('#nav.expanded') && !event.target.closest('#nav, .burger')) closeMenu();
});

function toggleMark(button) {
  const id = button.dataset.save;
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  notify(saved.has(id)? t.saved:t.removed);
  remember('bookmarks',[...saved]);
  if (location.hash === '#/bookmarks') {
    const next = button.closest('.row').nextElementSibling || button.closest('.row').previousElementSibling;
    const focus = next?.querySelector('.save').dataset.save;
    main.innerHTML = bookmarks();
    (focus ? $(`[data-save="${focus}"]`) : main).focus({preventScroll:true});
  } else {
    const label = saved.has(id)?t.remove:t.save;
    const [key,num] = id.split('/');
    button.setAttribute('aria-pressed',saved.has(id));
    button.setAttribute('aria-label',`${label} · ${layerName(key)} ${digits(num)}`);
    button.title = label;
  }
}

// The books share a paragraph order, but translated paragraphs wrap differently.
const readerBlocks = () => [...main.querySelectorAll(
  '.reader > :not(.prose), .reader .prose > :not(.closer), .reader .closer > *, ' +
  '.book-title, .book-title + .layer-menu, .chapter-head, .opening > summary, ' +
  '.opening figure, .opening h3, .opening .prose p, .opening .prose ol, .opening + .entry-list > .row, .entry-list + .pager'
)];

function captureReadingPosition() {
  const progress = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (!progress || !$('.reader, .opening')) return {progress};

  const edge = $('#masthead').getBoundingClientRect().bottom;
  const blocks = readerBlocks();
  const index = blocks.findIndex(el => el.getBoundingClientRect().bottom > edge);
  if (index < 0) return {progress};
  const rect = blocks[index].getBoundingClientRect();
  return {progress, index, gap: Math.max(0, rect.top - edge),
    fraction: Math.max(0, edge - rect.top) / rect.height};
}

function restoreReadingPosition(position) {
  if (!position.progress) return;
  const block = position.index == null ? null : readerBlocks()[position.index];
  if (!block) {
    window.scrollTo(0, position.progress * (document.documentElement.scrollHeight - window.innerHeight));
    return;
  }
  const rect = block.getBoundingClientRect();
  const edge = $('#masthead').getBoundingClientRect().bottom;
  window.scrollBy(0, rect.top - edge - position.gap + position.fraction * rect.height);
}

function readingState() {
  return {
    position: captureReadingPosition(),
    expanded: Array.from(main.querySelectorAll('details'), d=>d.open)
  };
}

function restoreReadingState(state) {
  if (!state?.position) return;
  main.querySelectorAll('details').forEach((d,i)=>{
    if (state.expanded[i] != null) d.open = state.expanded[i];
  });
  restoreReadingPosition(state.position);
}

// Load only the selected edition, including when opened from a local folder.
const pending = new Map();
function loadEdition(code) {
  if (window.editions?.[code]) return Promise.resolve(true);
  if (pending.has(code)) return pending.get(code);
  const request = new Promise(resolve=>{
    const script = document.createElement('script');
    script.src = `data/${code}.js`;
    script.onload = () => resolve(Boolean(window.editions?.[code]));
    script.onerror = () => resolve(false);
    document.head.append(script);
  }).finally(()=>pending.delete(code));
  pending.set(code, request);
  return request;
}

async function start() {
  document.documentElement.lang = lang;
  const startup = $('.startup');
  startup.innerHTML = `<img src="assets/mark.svg" width="54" height="54" alt="">
    <h1>${t.title}</h1><p role="status">${t.loading}</p>`;
  if (await loadEdition(lang)) {
    render(false);
  } else {
    startup.querySelector('p').textContent = t.loadError;
    startup.insertAdjacentHTML('beforeend', `<button type="button" data-action="retry">${t.retry}</button>`);
  }
}

let requestId = 0;
async function changeLanguage(code) {
  if (!Object.hasOwn(languages,code) || lang === code) return;
  const id = ++requestId;
  const target = $(`[data-lang="${code}"]`);
  target?.setAttribute('aria-busy','true');
  const loaded = await loadEdition(code);
  target?.removeAttribute('aria-busy');
  if (requestId !== id) return;
  if (!loaded) return notify(t.loadError);
  const previous = lang;
  const state = readingState();
  const restoreFocus = document.activeElement?.dataset.lang === code;
  lang = code;
  t = copy[lang];
  corpus = null;
  render(false);
  remember('language',code);
  if (restoreFocus) $(`[data-lang="${previous}"]`).focus({preventScroll:true});
  restoreReadingState(state);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  const link = event.target.closest('a');
  const action = button?.dataset.action;
  if (plate.open) {
    if (event.target===plate || action==='close-plate') plate.close();
    else if (action==='zoom' || event.target.closest('.plate-view img')) zoomPlate();
    return;
  }
  if (action==='retry') return start();
  if (action!=='menu') closeMenu();
  if (link?.classList.contains('skip')) {
    event.preventDefault();
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  if (link?.getAttribute('href')?.startsWith('#/') && !event.defaultPrevented) {
    if (dialog.open) dialog.close();
    if (link.hash===location.hash) {
      if (!showLinkedSection()) window.scrollTo(0,0);
    } else rememberPosition();
  }
  if (event.target===dialog) dialog.close();
  if (!button) return;
  if (button.dataset.save) return toggleMark(button);
  if (button.dataset.lang) return changeLanguage(button.dataset.lang);
  switch(action) {
    case 'menu':
      button.setAttribute('aria-expanded',$('#nav').classList.toggle('expanded'));
      if ($('#nav').classList.contains('expanded')) $('#nav a').focus();
      break;
    case 'search': showSearch(); break;
    case 'enlarge': showPlate(button); break;
    case 'close': dialog.close(); break;
    case 'more': searchResults(true); break;
    case 'prev-theme':
    case 'next-theme':
      theme = (theme + (action==='prev-theme' ? -1 : 1) + threads.length) % threads.length;
      $('.thread-body').innerHTML = threadBody();
      $('.theme-count').textContent = `${pad(theme+1)} / ${pad(threads.length)}`;
      break;
  }
});
document.addEventListener('change', event => {
  if (event.target.id==='select-chapter') {
    rememberPosition();
    location.hash = chapterURL(event.target.dataset.layer,event.target.value);
  }
});
document.addEventListener('keydown', e=>{
  if (!$('#nav') || plate.open) return;
  if (e.key==='Escape') {
    hideVerseMeaning();
    if (dialog.open) {
      e.preventDefault();
      dialog.close();
      return;
    }
    if ($('#nav').classList.contains('expanded')) $('.burger').focus();
    closeMenu();
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input,textarea')) return;
  if (!dialog.open && e.key==='/') {
    e.preventDefault();
    closeMenu();
    showSearch();
  } else if (!dialog.open && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    const link = $(`.pager a[rel="${e.key==='ArrowRight'?'next':'prev'}"]`);
    if (link) link.click();
  }
});
// A reader returning to a chapter or a comparison should land on the same line.
history.scrollRestoration = 'manual';
function rememberPosition() {
  history.replaceState(readingState(), '');
}
window.addEventListener('hashchange',()=>{
  if (!$('#nav')) return;
  render();
  restoreReadingState(history.state);
});
start();
