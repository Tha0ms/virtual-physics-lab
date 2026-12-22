// Makes the plain pages that search engines can read: one for each practical, one for each course, an index and a sitemap.
// Everything comes from the same files the lab uses. Run it after changing a practical:  node tools/build-pages.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { register } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), site = path.join(root, 'site'), at = (f) => pathToFileURL(path.join(site, f)).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s,c,n){ const v=${JSON.stringify(at('vendor/three/'))}; if(s==='three') return {url:v+'three.module.min.js',shortCircuit:true}; if(s.startsWith('three/addons/')) return {url:v+'addons/'+s.slice(13),shortCircuit:true}; return n(s,c); } export async function load(u,c,n){ return u.startsWith('file:')&&u.endsWith('.js')?n(u,{...c,format:'module'}):n(u,c); }`)}`);
// the practicals only need enough of a browser to be read
Object.assign(globalThis, { addEventListener() {}, location: { hostname: '', search: '', hash: '' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ getContext: () => null, style: {} }), body: { dataset: {} }, documentElement: { dataset: {} } } });
globalThis.window = globalThis;
const { byPracticalId } = await import(at('js/practicals/index.js')), { byId } = await import(at('js/apparatus/catalogue.js')), { TOPIC_LOOK, topicStyle, ALL_IDS, BOARDS, LEVELS, TOPIC_OF } = await import(at('js/practicals/specs.js')), { QUESTIONS } = await import(at('js/questions.js')), { hazardsFor, HAZARDS } = await import(at('js/practicals/safety.js')).catch(() => ({}));
const { sci } = await import(at('js/ui.js')), { groupsOf } = await import(at('js/graph.js'));
const results = JSON.parse(fs.readFileSync(path.join(root, 'tools/results.json'), 'utf8'));

// one set of readings for each practical, for exam papers when somebody hasn't taken their own
fs.writeFileSync(path.join(site, 'js/samples.js'), `// Made by tools/build-pages.mjs from tools/results.json. Readings from the lab, one set for each practical.\nexport const SAMPLES = ${JSON.stringify(Object.fromEntries(ALL_IDS.map((id) => { const keys = byPracticalId[id].table.columns.filter((c) => !c.calc).map((c) => c.key); return [id, results[id].data.map((r) => Object.fromEntries(keys.filter((k) => r[k] != null).map((k) => [k, String(r[k])])))]; }))).replace(/\],"/g, '],\n  "')};\n`);

const HOME = 'https://ohmworklab.pages.dev', DAY = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), bare = (h) => String(h ?? '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/[\s,;:]+\S*$/, '')}…`), low = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const slugOf = (id) => byPracticalId[id].title.toLowerCase().normalize('NFKD').replace(/[–—]/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const url = (id) => `/practicals/${slugOf(id)}`;
/** RP7 is "Required Practical 7" to a student typing it into a search box. */
const named = ({ board, code }) => (board === 'AQA' ? code.replace(/^RP/, 'Required Practical ') : board === 'Edexcel' ? code.replace(/^CP ?/, 'Core Practical ') : code.replace(/^PAG ?/, 'PAG '));
const COURSE = { 'AQA|GCSE': ['aqa-gcse-physics-required-practicals', 'AQA GCSE Physics required practicals', 'required practicals'], 'AQA|A-level': ['aqa-a-level-physics-required-practicals', 'AQA A-level Physics required practicals', 'required practicals'], 'Edexcel|GCSE': ['edexcel-gcse-physics-core-practicals', 'Edexcel GCSE Physics core practicals', 'core practicals'], 'Edexcel|A-level': ['edexcel-a-level-physics-core-practicals', 'Edexcel A-level Physics core practicals', 'core practicals'], 'OCR|GCSE': ['ocr-gcse-physics-practicals-pag', 'OCR GCSE Physics practicals (PAGs)', 'practical activity groups'], 'OCR|A-level': ['ocr-a-level-physics-practicals-pag', 'OCR A-level Physics practicals (PAGs)', 'practical activity groups'] };
const courses = BOARDS.flatMap((b) => LEVELS.map((l) => ({ b, l, slug: COURSE[`${b}|${l}`][0], name: COURSE[`${b}|${l}`][1], kind: COURSE[`${b}|${l}`][2], list: ALL_IDS.flatMap((id) => byPracticalId[id].specs.filter((s) => s.board === b && s.level === l).map((s) => ({ id, code: s.code }))).sort((x, y) => x.code.localeCompare(y.code, 'en', { numeric: true })) })));

const index = fs.readFileSync(path.join(site, 'index.html'), 'utf8'), csp = index.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0].replace(/ 'sha256-[^']+'/, '');
function page(file, { title, about, crumbs, body, img = '/img/site/share.png', data = [], id }) {
  const here = `${HOME}/${file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`;
  const trail = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: u ? HOME + u : here })) };
  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  ${csp}
  <meta name="referrer" content="same-origin">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(cut(about, 158))}">
  <link rel="canonical" href="${here}">
  <meta name="theme-color" content="#ffc629">
  <link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/icon-180.png">
  <meta property="og:type" content="article"><meta property="og:site_name" content="Ohmwork Lab"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(cut(about, 158))}"><meta property="og:url" content="${here}"><meta property="og:image" content="${HOME}${img}"><meta name="twitter:card" content="summary_large_image">
  <link rel="preload" href="/vendor/font/atkinson-next.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/style.css">
  ${[trail, ...data].map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n  ')}
</head>
<body data-screen="start" class="plain-page" data-tone="${id ? TOPIC_LOOK[TOPIC_OF[id]][1] : 'green'}"${id ? ` data-practical="${id}"` : ''}>
  <a class="skip" href="#page">Skip to content</a>
  <header class="bar"><a class="brand" href="/" aria-label="Ohmwork Lab home"><img class="logo" src="/img/icon.svg" alt="" width="32" height="32"><span class="brand-name">Ohmwork Lab</span></a>
    <nav class="site-nav" aria-label="Main"><a href="/practicals/">Practicals</a><a href="/#/revise">Revise</a><a href="/#/progress">My progress</a></nav></header>
  <main id="page" tabindex="-1">${body}</main>
  <footer class="site-foot"><p><img src="/img/icon.svg" alt="" width="28" height="28">Ohmwork Lab is free and isn’t connected with AQA, Pearson Edexcel or OCR.</p><nav aria-label="Courses">${courses.map((c) => `<a href="/${c.slug}">${c.b} ${c.l}</a>`).join('')}<a href="/practicals/">All practicals</a><a href="/#/privacy">Privacy</a><a href="/#/terms">Terms</a></nav></footer>
  <script type="module" src="/js/landing.js"></script>
</body>
</html>
`;
  const out = path.join(site, file); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); urls.push(here);
}
const urls = [];
/** A reading as it should be written down: every number in a column to the same number of decimal places. */
const show = (v, c, rows) => {
  if (typeof v !== 'number') return esc(v ?? ''); if (!Number.isFinite(v)) return '';
  const dp = c.dp ?? Math.min(4, Math.max(...rows.map((r) => (typeof r[c.key] === 'number' ? (String(+r[c.key].toPrecision(4)).split('.')[1] || '').length : 0))));
  return Math.abs(v) > 0 && Math.abs(v) < 1e-3 && c.dp === undefined ? String(+v.toPrecision(3)) : v.toFixed(dp).replace('-', '−');
};
const trailHTML = (crumbs) => `<nav class="trail" aria-label="Breadcrumb">${crumbs.slice(0, -1).map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join('<span aria-hidden="true">/</span>')}</nav>`;

/** The results as a small graph, drawn the way an examiner wants it: labelled axes, crosses and a line of best fit. */
function graph(p, rows) {
  if (p.graph.split) return groupsOf(p.graph, rows, rows).map((o) => `<h3>${esc(o.name)}</h3>${plot(p, o.points, !!o.fit)}`).join('');
  return plot(p, rows.map((r) => [r[p.graph.x], r[p.graph.y]]));
}
function plot(p, all, straight = true) {
  const g = p.graph, pts = all.filter((q) => q.every(Number.isFinite)); if (pts.length < 3) return '';
  const W = 560, H = 360, L = 74, B = 58, nice = (lo, hi) => { const span = hi - lo || 1, raw = span / 5, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) * mag, a = Math.floor(lo / step + 1e-9) * step; let b = Math.ceil(hi / step - 1e-9) * step; return { a, b, step }; };
  const axis = (v) => { const lo = Math.min(...v), hi = Math.max(...v); return nice(lo >= 0 && lo < 0.6 * hi ? 0 : lo, hi <= 0 && hi > 0.6 * lo ? 0 : hi); };
  const X = axis(pts.map((q) => q[0])), Y = axis(pts.map((q) => q[1])), x = (v) => L + ((v - X.a) / (X.b - X.a)) * (W - L - 18), y = (v) => H - B - ((v - Y.a) / (Y.b - Y.a)) * (H - B - 18), t = (v) => String(+v.toPrecision(3)).replace('-', '−').replace(/e−?(\d+)/, (m, n) => `×10${m.includes('−') ? '⁻' : ''}${[...n].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`);
  const ticks = (a) => { const o = []; for (let i = 0; a.a + i * a.step <= a.b + a.step * 1e-6; i++) o.push(Math.abs(a.a + i * a.step) < a.step * 1e-6 ? 0 : a.a + i * a.step); return o; };
  const n = pts.length, mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n, sxx = pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0), sxy = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0), syy = pts.reduce((s, q) => s + (q[1] - my) ** 2, 0), m = sxy / sxx, r2 = syy ? sxy ** 2 / (sxx * syy) : 1, x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0])), line = (v) => my + m * (v - mx);
  const xl = bare(g.xLabel), yl = bare(g.yLabel);
  return `<figure class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph of ${esc(yl)} against ${esc(xl)}">${ticks(X).map((v) => `<line x1="${x(v).toFixed(1)}" y1="18" x2="${x(v).toFixed(1)}" y2="${H - B}" stroke="#e3e9ef"/><text x="${x(v).toFixed(1)}" y="${H - B + 20}" text-anchor="middle">${t(v)}</text>`).join('')}${ticks(Y).map((v) => `<line x1="${L}" y1="${y(v).toFixed(1)}" x2="${W - 18}" y2="${y(v).toFixed(1)}" stroke="#e3e9ef"/><text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${t(v)}</text>`).join('')}<path d="M${L} 18V${H - B}H${W - 18}" fill="none" stroke="#46566a" stroke-width="1.5"/>${straight && r2 > 0.97 ? `<line x1="${x(x0).toFixed(1)}" y1="${y(line(x0)).toFixed(1)}" x2="${x(x1).toFixed(1)}" y2="${y(line(x1)).toFixed(1)}" stroke="#1c5ec9" stroke-width="2"/>` : ''}${pts.map((q) => `<path d="M${(x(q[0]) - 5).toFixed(1)} ${(y(q[1]) - 5).toFixed(1)}l10 10m0-10l-10 10" stroke="#c8352b" stroke-width="2"/>`).join('')}<text x="${(L + W - 18) / 2}" y="${H - 12}" text-anchor="middle" class="ax">${esc(xl)}</text><text transform="translate(18 ${(H - B + 18) / 2}) rotate(-90)" text-anchor="middle" class="ax">${esc(yl)}</text></svg></figure>`;
}

for (const id of ALL_IDS) {
  const p = byPracticalId[id], r = results[id] || {}, rows = r.data || [], cols = (p.table?.columns || []).filter((c) => rows.some((x) => x[c.key] !== undefined && x[c.key] !== '' && x[c.key] !== null)), codes = p.specs.map((s) => `${s.board} ${s.level} ${named(s)}`), level = p.levels.join(' and ');
  const crumbs = [['Home', '/'], ['Practicals', '/practicals/'], [p.title]], iv = low(bare(p.variables.independent)), dv = low(bare(p.variables.dependent));
  const about = `${p.summary.replace(/\.$/, '')}: method, variables, example results, graph and exam questions${codes.length ? ` for ${codes.slice(0, 2).join(' and ')}` : ''}. Free to do in 3D.`;
  const near = ALL_IDS.filter((x) => x !== id && TOPIC_OF[x] === TOPIC_OF[id]).sort((a, b) => Number(byPracticalId[b].levels.join() === p.levels.join()) - Number(byPracticalId[a].levels.join() === p.levels.join())).slice(0, 6);
  const data = [{ '@context': 'https://schema.org', '@type': 'LearningResource', name: `${p.title} practical`, description: cut(about, 200), url: HOME + url(id), image: `${HOME}/img/p/${id}.webp`, inLanguage: 'en-GB', isAccessibleForFree: true, learningResourceType: ['Practical', 'Virtual lab', 'Practice questions'], educationalLevel: level, about: { '@type': 'Thing', name: TOPIC_OF[id] }, teaches: bare(p.aim), ...(p.specs.length ? { educationalAlignment: p.specs.map((s) => ({ '@type': 'AlignmentObject', alignmentType: 'educationalSubject', educationalFramework: `${s.board} ${s.level} Physics`, targetName: named(s) })) } : {}), provider: { '@type': 'Organization', name: 'Ohmwork Lab', url: `${HOME}/` } }];
  page(`practicals/${slugOf(id)}.html`, { id, title: `${cut(p.title, 46)} practical: method & results`, about, crumbs, img: '/img/site/share.png', data, body: `
    <article class="start"><div class="band"><div class="wrap">${trailHTML(crumbs)}<div class="start-top"><div><h1>${esc(p.title)} practical</h1>
      <ul class="codes">${p.specs.map((s) => `<li>${s.board} ${s.level} <b>${named(s)}</b></li>`).join('') || `<li>Extra practice for ${level}</li>`}</ul><p class="aim">${p.aim}</p>
      <div class="row"><a class="btn cta big" href="/#/practical/${id}/demo">Watch it done in 3D</a><a class="btn ghost big" href="/#/practical/${id}/guided">Do it yourself</a></div><p class="muted-on">Free, with no account needed.</p></div>
      <div class="start-pic"><img src="/img/p/${id}.webp" alt="The apparatus for the ${esc(low(p.title))} practical, set up in the 3D lab" width="800" height="600"></div></div></div></div>
    <div class="wrap words">
      <section><h2>The physics</h2>${p.theory}</section>
      <section><h2>Variables</h2><dl class="vars"><dt>Independent</dt><dd>${p.variables.independent}</dd><dt>Dependent</dt><dd>${p.variables.dependent}</dd><dt>Control</dt><dd>${p.variables.control.join('; ')}</dd></dl></section>
      <section><h2>Apparatus</h2><ul class="kit">${p.kit.map((k) => `<li><img src="/img/a/${k.id}.webp" alt="" loading="lazy"><span>${k.qty > 1 ? `${k.qty} × ` : ''}${esc(byId[k.id]?.name || k.id)}</span></li>`).join('')}</ul></section>
      <section><h2>Method</h2><ol class="method">${p.steps.map((s) => `<li><h3>${esc(s.title)}</h3>${s.text}</li>`).join('')}</ol><p class="muted">These are the steps in our 3D lab, so some describe what to click. In a real lab, follow your teacher’s instructions.</p></section>
      ${rows.length && cols.length ? `<section><h2>Example results</h2><p>One set of readings from our lab. Yours will be slightly different each time, as they are in a real one.</p><div class="table-wrap"><table class="data"><thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}</tr></thead><tbody>${rows.map((x) => `<tr>${cols.map((c) => `<td>${show(x[c.key], c, rows)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${p.graph ? graph(p, rows) : ''}${r.said ? `<p class="said">${sci(r.said)}</p>` : ''}</section>` : ''}
      <section><h2>Analysis</h2>${p.analysis}</section>
      <section><h2>Evaluation and sources of error</h2>${p.evaluation}</section>
      <section><h2>Risk assessment</h2><ul class="plain">${p.safety.map((s) => `<li>${s}</li>`).join('')}</ul></section>
      <section><h2>Exam-style questions</h2>${QUESTIONS[id].map((q, i) => `<div class="ask"><h3>${i + 1}. ${esc(q.q)} <span>(${q.points.length} mark${q.points.length === 1 ? '' : 's'})</span></h3><details><summary>Show the mark points</summary><ul class="plain">${q.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details></div>`).join('')}<p><a class="btn primary" href="/#/revise?p=${id}">Practise these and keep track</a></p></section>
      <section><h2>More ${esc(TOPIC_OF[id].toLowerCase())} practicals</h2><ul class="rv-list">${near.map((x) => `<li style="${topicStyle(TOPIC_OF[x])}"><a href="${url(x)}"><b>${esc(byPracticalId[x].title)}</b><span>${byPracticalId[x].levels.join(' and ')}</span></a></li>`).join('')}</ul></section>
    </div></article>` });
}
const rowsOf = (list) => `<ul class="course-list">${list.map(({ id, tag }) => `<li><a href="${url(id)}"><img src="/img/p/${id}.webp" alt="" loading="lazy" width="200" height="150"><span>${tag ? `<em>${esc(tag)}</em>` : ''}<b>${esc(byPracticalId[id].title)}</b>${esc(byPracticalId[id].summary)}</span></a></li>`).join('')}</ul>`;
for (const c of courses) {
  const crumbs = [['Home', '/'], ['Practicals', '/practicals/'], [c.name]], uniq = [...new Set(c.list.map((x) => x.id))], about = `All ${uniq.length} ${c.name.replace(/ \(PAGs\)/, '')} on Ohmwork Lab: the method, variables, example results, graphs and exam questions, with each one free to do in 3D.`;
  page(`${c.slug}.html`, { title: `${c.name}: methods, results & questions`, about, crumbs, data: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: c.name, itemListElement: uniq.map((id, i) => ({ '@type': 'ListItem', position: i + 1, name: byPracticalId[id].title, url: HOME + url(id) })) }], body: `
    <article class="start"><div class="band"><div class="wrap">${trailHTML(crumbs)}<h1>${esc(c.name)}</h1><p class="aim">Every practical below has its method, variables, example results, graph, sources of error and exam-style questions. You can also do each one in a free 3D lab.</p><div class="row"><a class="btn cta big" href="/#/practicals?board=${c.b}&amp;level=${encodeURIComponent(c.l)}">Open them in the lab</a><a class="btn ghost big" href="/#/revise">Practise exam questions</a></div></div></div>
    <div class="wrap words"><section><h2>${uniq.length} ${c.kind}</h2>${rowsOf(uniq.map((id) => ({ id, tag: c.list.filter((x) => x.id === id).map((x) => named({ board: c.b, code: x.code })).join(', ') })))}<p class="muted">The numbering comes from published summaries of the ${c.b} specification. Check the specification itself for the official list.</p></section>
    <section><h2>Other courses</h2><ul class="rv-list">${courses.filter((x) => x !== c).map((x) => `<li><a href="/${x.slug}"><b>${esc(x.name)}</b></a></li>`).join('')}</ul></section></div></article>` });
}
{
  const crumbs = [['Home', '/'], ['Practicals']], topics = [...new Set(ALL_IDS.map((i) => TOPIC_OF[i]))];
  page('practicals/index.html', { title: `${ALL_IDS.length} GCSE & A-level physics practicals: methods and results`, about: `${ALL_IDS.length} GCSE and A-level physics practicals for AQA, Edexcel and OCR, with methods, example results, graphs and exam questions. Do them all free in a 3D lab.`, crumbs, body: `
    <article class="start"><div class="band"><div class="wrap">${trailHTML(crumbs)}<h1>GCSE and A-level physics practicals</h1><p class="aim">Methods, variables, example results, graphs and exam questions for ${ALL_IDS.length} practicals. Each one is free to do in 3D.</p></div></div>
    <div class="wrap words"><section><h2>By course</h2><ul class="rv-list">${courses.map((c) => `<li><a href="/${c.slug}"><b>${esc(c.name)}</b><span>${new Set(c.list.map((x) => x.id)).size} practicals</span></a></li>`).join('')}</ul></section>${topics.map((t) => `<section><h2>${esc(t)}</h2>${rowsOf(ALL_IDS.filter((i) => TOPIC_OF[i] === t).map((id) => ({ id, tag: byPracticalId[id].levels.join(' and ') })))}</section>`).join('')}</div></article>` });
}
fs.writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[`${HOME}/`, ...urls].map((u) => `  <url><loc>${u}</loc><lastmod>${DAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(site, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${HOME}/sitemap.xml\n`);
console.log(urls.length, 'pages; longest title', Math.max(...ALL_IDS.map((i) => `${cut(byPracticalId[i].title, 46)} practical: method & results`.length)), '; slugs unique', new Set(ALL_IDS.map(slugOf)).size === ALL_IDS.length);
