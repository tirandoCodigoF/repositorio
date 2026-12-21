// generate-radio-pages.js
// Genera 1 pagina fija por radio en /radio/<slug>/ con sus propias etiquetas OG.
// Asi WhatsApp / Facebook ven el preview de ESA radio, no el del inicio.
// Uso:  node generate-radio-pages.js
// - Lee la lista actual de tu Apps Script (la misma que usa el sitio).
// - Borra TODAS las carpetas viejas de /radio/ y las vuelve a crear desde cero.
//   Si agregas una radio -> aparece. Si la borras -> desaparece.
//   Si cambias link/logo/nombre/ciudad -> se regenera con los datos nuevos.
// - Actualiza sitemap.xml con home + todas las radios.
// - Si cambia el nombre o la ciudad, cambia el slug y por lo tanto la URL.
//   Si solo cambia el link o el logo, el slug y la URL quedan igual.
const fs = require('fs');
const path = require('path');
const M3U_URL = 'https://script.google.com/macros/s/AKfycbxXQXBGSBjmw3BnPaQLMbswGpzq35YHX1RnL9ofJsv4xsocCo24byetAqMNpF9Vgpg3hw/exec';
// Dominio automatico: 1) variable SITE_URL del workflow, 2) archivo CNAME si existe,
// 3) repo de GitHub (owner.github.io/repo), 4) dominio final como ultimo recurso.
const SITE = (function(){ try{ var e=(typeof process!=='undefined'&&process.env&&process.env.SITE_URL)||''; if(e) return e.replace(/\/$/,''); var fs0=require('fs'); if(fs0.existsSync('CNAME')){ var c=fs0.readFileSync('CNAME','utf8').trim(); if(c) return 'https://'+c; } if(process.env.GITHUB_REPOSITORY){ var p=process.env.GITHUB_REPOSITORY.split('/'); if(p.length===2) return 'https://'+p[0]+'.github.io/'+p[1]; } }catch(e){} return 'https://www.radiosmexico.com'; })();
function slugify(s){
  return s.toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9\s-]/g,'').trim().replace(/\s+/g,'-').replace(/-+/g,'-').toLowerCase();
}

function roStateSlug(state){
  try{ return state.toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,''); }catch(e){ return state.toString().toLowerCase().replace(/\s+/g,'-'); }
}
function stateOf(group){
  var g=(group||'').toString();
  if(g.indexOf(' - ')>-1){ var parts=g.split(' - '); return parts[parts.length-1].trim(); }
  return g.trim() || 'MEXICO';
}
function normState(s){ return s.toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase(); }
function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function getAttr(line, a){
  const i = line.indexOf(a + '=');
  if (i === -1) return '';
  const q = line.indexOf('"', i + a.length + 1);
  if (q === -1) return '';
  const r = line.indexOf('"', q + 1);
  if (r === -1) return '';
  return line.substring(q + 1, r);
}
function parseM3U(txt){
  const out = []; const lines = txt.split('\n'); let pend = null; const slugCount = {};
  for (const raw of lines){
    const line = raw.replace('\r','').trim(); if (!line) continue;
    if (line.indexOf('#EXTINF') === 0){
      pend = { name: line.split(',').pop().trim(), group: getAttr(line,'group-title'), logo: getAttr(line,'tvg-logo') };
    } else if (line.indexOf('http') === 0){
      if (!pend) pend = { name: 'Radio ' + (out.length + 1), group: '', logo: '' };
      let citySlug = '';
      if (pend.group && pend.group.indexOf(' - ') > -1){ const c = pend.group.split(' - ')[0].trim(); if (c) citySlug = slugify(c); }
      const base = slugify(pend.name);
      const cand = citySlug ? base + '-' + citySlug : base;
      let slug = cand;
      if (slugCount[cand] === undefined){ slugCount[cand] = 1; } else { slugCount[cand]++; slug = cand + '-' + slugCount[cand]; }
      out.push({ name: pend.name, group: pend.group, logo: pend.logo, url: line, slug });
      pend = null;
    }
  }
  return out;
}
function pageFor(st){
  const title = 'Escucha ' + st.name + ' en vivo' + (st.group ? ' - ' + st.group : '') + ' | RadiosMexico.com';
  const appTitle = 'Escuchar ' + st.name + ' en Vivo de ' + (st.group || 'Mexico') + ', Mexico';
  const city = st.group || 'Mexico';
  const appDesc = 'Escucha ' + st.name + ' (' + city + ') en vivo online gratis. Transmision en directo 24 horas, sin registro. ' + st.name + ' - radio de ' + city + ' Mexico online. ' + appTitle;
  const appUrl = SITE + '/radio/' + st.slug;
  const appKeys = st.name + ', ' + st.name + ' en vivo, ' + city + ' radio en vivo, radios mexico en vivo, ' + appTitle + ', Radios de mexico en vivo, RADIOS DE radio';
  const desc = 'Escucha ' + st.name + ' en vivo gratis online' + (st.group ? ' desde ' + st.group + '.' : '.') + ' Musica, noticias y mas, sin registro y sin app. Dale play y escucha radio en vivo desde tu celular o PC.';
  const url = SITE + '/radio/' + st.slug;
  const img = st.logo || (SITE + '/og-image.jpg');
  // La pagina es chiquita: trae las OG para WhatsApp/Facebook y
  // para el visitante carga la app completa (/index.html) conservando la URL /radio/<slug>,
  // asi el reproductor abre esa radio como siempre.
  return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8"/>\n<meta name="viewport" content="width=device-width,initial-scale=1"/>\n<title>' + esc(title) + '</title>\n'
    + '<meta name="description" content="' + esc(desc) + '"/>\n'
    + '<link rel="canonical" href="' + url + '"/>\n'
    + '<meta property="og:title" content="' + esc(title) + '"/>\n'
    + '<meta property="og:description" content="' + esc(desc) + '"/>\n'
    + '<meta property="og:type" content="website"/>\n'
    + '<meta property="og:url" content="' + url + '"/>\n'
    + '<meta property="og:site_name" content="RadiosMexico.com"/>\n'
    + '<meta property="og:image" content="' + esc(img) + '"/>\n'
    + '<meta property="og:image:alt" content="' + esc(st.name) + ' en vivo"/>\n'
    + '<meta name="twitter:card" content="summary_large_image"/>\n'
    + '<meta name="twitter:title" content="' + esc(title) + '"/>\n'
    + '<meta name="twitter:description" content="' + esc(desc) + '"/>\n'
    + '<meta name="twitter:image" content="' + esc(img) + '"/>\n'
    + '<meta name="robots" content="index, follow"/>'
    + '<link rel="icon" href="../../favicon.ico"/>\n'
    + '<link rel="apple-touch-icon" href="../../logo.png"/>\n'
    + '<script>try{document.documentElement.setAttribute("data-theme",localStorage.getItem("ro_theme_v2")||"light");}catch(e){document.documentElement.setAttribute("data-theme","light");}</script>' + '<style>body{margin:0;background:#f4f4f5;color:#111;font-family:system-ui,sans-serif}.ro-loader{position:fixed;inset:0;z-index:99999;background:#f4f4f5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}html[data-theme="dark"] body,html[data-theme="dark"] .ro-loader{background:radial-gradient(ellipse at center,#1e1e1e 0%,#131313 100%);color:#fff}@keyframes roFadeIn{from{opacity:0}to{opacity:1}}.ro-loader img{width:110px;height:110px;object-fit:contain;border-radius:22px;background:#ff5a00}.ro-loader .ro-spin{width:38px;height:38px;border:4px solid #ddd;border-top-color:#ff5a00;border-radius:50%;animation:roSpin .8s linear infinite}html[data-theme="dark"] .ro-loader .ro-spin{border-color:#2a2a2a;border-top-color:#ff5a00}@keyframes roSpin{to{transform:rotate(360deg)}}</style>\n</head>\n<body>\n'
    + '<div class="ro-loader"><img src="' + esc(img) + '" data-fb="../../logo.png" onerror="this.onerror=null;this.src=this.dataset.fb" alt=""/><div class="ro-spin"></div></div>\n'
    + '<h1>' + esc(st.name) + ' en vivo</h1>\n<p>' + esc(desc) + '</p>\n'
    + '<p><a href="../../">Escuchar en RadiosMexico.com</a></p>\n'
    + '<script>var RO_LOGO=' + JSON.stringify(img) + ';var RO_TITLE=' + JSON.stringify(appTitle) + ';var RO_DESC=' + JSON.stringify(appDesc) + ';var RO_URL=' + JSON.stringify(appUrl) + ';var RO_KEYS=' + JSON.stringify(appKeys) + ';var RO_IMG=' + JSON.stringify(img) + ';fetch("../../index.html").then(function(r){if(!r.ok){throw new Error("fetch index "+r.status);}return r.text();}).then(function(html){html=html.split("__RO_DEEP_LOGO__").join(RO_LOGO);html=html.split("__RO_DEEP_TITLE__").join(RO_TITLE);html=html.split("__RO_DEEP_DESC__").join(RO_DESC);html=html.split("__RO_DEEP_URL__").join(RO_URL);html=html.split("__RO_DEEP_KEYS__").join(RO_KEYS);html=html.split("__RO_DEEP_IMG__").join(RO_IMG);document.open();document.write(html);document.close();}).catch(function(){window.location.href="../../";});</script>\n'
    + '<noscript><a href="../../">Ir a RadiosMexico.com</a></noscript>\n</body>\n</html>\n';
}

function pageForListing(o){
  const url = o.url;
  const img = o.img || (SITE + '/logo.png');
  const pre = o.prefix || '../../';
  return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8"/>\n<meta name="viewport" content="width=device-width,initial-scale=1"/>\n<title>' + esc(o.title) + '</title>\n'
    + '<meta name="description" content="' + esc(o.desc) + '"/>\n'
    + '<link rel="canonical" href="' + url + '"/>\n'
    + '<meta property="og:title" content="' + esc(o.title) + '"/>\n'
    + '<meta property="og:description" content="' + esc(o.desc) + '"/>\n'
    + '<meta property="og:type" content="website"/>\n'
    + '<meta property="og:url" content="' + url + '"/>\n'
    + '<meta property="og:site_name" content="RadiosMexico.com"/>\n'
    + '<meta property="og:image" content="' + esc(img) + '"/>\n'
    + '<meta property="og:image:alt" content="' + esc(o.h1) + '"/>\n'
    + '<meta name="twitter:card" content="summary_large_image"/>\n'
    + '<meta name="twitter:title" content="' + esc(o.title) + '"/>\n'
    + '<meta name="twitter:description" content="' + esc(o.desc) + '"/>\n'
    + '<meta name="twitter:image" content="' + esc(img) + '"/>\n'
    + '<meta name="robots" content="index, follow"/>'
    + '<link rel="icon" href="' + pre + 'favicon.ico"/>\n'
    + '<link rel="apple-touch-icon" href="' + pre + 'logo.png"/>\n'
    + '<script>try{document.documentElement.setAttribute("data-theme",localStorage.getItem("ro_theme_v2")||"light");}catch(e){document.documentElement.setAttribute("data-theme","light");}</script>' + '<style>body{margin:0;background:#f4f4f5;color:#111;font-family:system-ui,sans-serif}.ro-loader{position:fixed;inset:0;z-index:99999;background:#f4f4f5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}html[data-theme="dark"] body,html[data-theme="dark"] .ro-loader{background:radial-gradient(ellipse at center,#1e1e1e 0%,#131313 100%);color:#fff}@keyframes roFadeIn{from{opacity:0}to{opacity:1}}.ro-loader img{width:110px;height:110px;object-fit:contain;border-radius:22px;background:#ff5a00}.ro-loader .ro-spin{width:38px;height:38px;border:4px solid #ddd;border-top-color:#ff5a00;border-radius:50%;animation:roSpin .8s linear infinite}html[data-theme="dark"] .ro-loader .ro-spin{border-color:#2a2a2a;border-top-color:#ff5a00}@keyframes roSpin{to{transform:rotate(360deg)}}</style>\n</head>\n<body>\n'
    + '<div class="ro-loader"><img src="' + esc(img) + '" data-fb="' + pre + 'logo.png" onerror="this.onerror=null;this.src=this.dataset.fb" alt=""/><div class="ro-spin"></div></div>\n'
    + '<h1>' + esc(o.h1) + '</h1>\n<p>' + esc(o.desc) + '</p>\n'
    + '<p><a href="' + pre + '">Escuchar en RadiosMexico.com</a></p>\n'
    + '<script>var RO_LOGO=' + JSON.stringify(img) + ';var RO_TITLE=' + JSON.stringify(o.appTitle) + ';var RO_DESC=' + JSON.stringify(o.appDesc) + ';var RO_URL=' + JSON.stringify(url) + ';var RO_KEYS=' + JSON.stringify(o.keys) + ';var RO_IMG=' + JSON.stringify(img) + ';fetch("' + pre + 'index.html").then(function(r){if(!r.ok){throw new Error("fetch index "+r.status);}return r.text();}).then(function(html){html=html.split("__RO_DEEP_LOGO__").join(RO_LOGO);html=html.split("__RO_DEEP_TITLE__").join(RO_TITLE);html=html.split("__RO_DEEP_DESC__").join(RO_DESC);html=html.split("__RO_DEEP_URL__").join(RO_URL);html=html.split("__RO_DEEP_KEYS__").join(RO_KEYS);html=html.split("__RO_DEEP_IMG__").join(RO_IMG);document.open();document.write(html);document.close();}).catch(function(){window.location.href="' + pre + '";});</script>\n'
    + '<noscript><a href="' + pre + '">Ir a RadiosMexico.com</a></noscript>\n</body>\n</html>\n';
}

// Radios fijas de respaldo: agrega o quita nombres aqui y se actualizan solas
const FIJAS = ["Joya 93.7 FM", "Alfa 91.3 FM", "La Mejor 92.5 FM", "Los 40 102.7 FM", "La Ke Buena 92.9 FM", "La Z 107.3 FM", "Exa FM 104.9 FM", "Amor 95.3 FM", "Mix FM 106.5 FM", "Radio Disney 92.1 FM", "Universal 88.1 FM", "W Radio 900 AM 96.9 FM", "Beat 100.9 FM", "Oye 89.7 FM", "La Lupe 99.9 FM", "La Invasora 94.5 FM", "La Caliente 94.1 FM", "El Fonógrafo 690 AM", "Radio Fórmula 104.1 FM 1500 AM", "Imagen Radio 90.5 FM"];
function normName(s){ return (s||'').toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(); }
function updateInitial(stations){
  const byName = {};
  for (const st of stations){ if (!byName[normName(st.name)]) byName[normName(st.name)] = st; }
  for (const fname of ['index.html','404.html']){
    const file = path.join(__dirname, fname);
    if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, 'utf8');
    const m = html.match(/var INITIAL=\[([\s\S]*?)\n\];/);
    if (!m) continue;
    const oldByName = {};
    for (const line of m[1].split('\n')){
      const nm = (line.match(/name:"([^"]*)"/) || [])[1];
      if (nm) oldByName[normName(nm)] = line.trim().replace(/,$/,'');
    }
    const lines = [];
    for (const name of FIJAS){
      const st = byName[normName(name)];
      const oldLine = oldByName[normName(name)] || '';
      if (!st){ if (oldLine) lines.push(oldLine); continue; }
      const bg = (oldLine.match(/bg:"([^"]*)"/) || [])[1] || '#14532D';
      const slug = (oldLine.match(/slug:"([^"]*)"/) || [])[1] || st.slug;
      lines.push(JSON.stringify({name:st.name, group:st.group, logo:st.logo, url:st.url, bg:bg, cat:st.group, slug:slug}));
    }
    if (!lines.length) continue;
    html = html.replace(m[0], 'var INITIAL=[\n' + lines.join(',\n') + '\n];');
    fs.writeFileSync(file, html);
    console.log(fname + ': fijas actualizadas (' + lines.length + ')');
  }
}

async function main(){
  const res = await fetch(M3U_URL);
  if (!res.ok) throw new Error('No se pudo leer la lista M3U, HTTP ' + res.status);
  const txt = await res.text();
  const stations = parseM3U(txt);
  fs.writeFileSync(path.join(__dirname, 'respaldo.m3u8'), txt);
  updateInitial(stations);
  console.log('Radios en la lista:', stations.length);
  const radioDir = path.join(__dirname, 'radio');
  fs.rmSync(radioDir, { recursive: true, force: true });
  fs.mkdirSync(radioDir, { recursive: true });
  const listingRe = /^(radios-mas-escuchadas|radios-mas-escuchadas-de-.+|radios-de-.+)$/;
  for (const e of fs.readdirSync(__dirname, { withFileTypes: true })){
    if (e.isDirectory() && listingRe.test(e.name)){
      fs.rmSync(path.join(__dirname, e.name), { recursive: true, force: true });
    }
  }
  const radiosDir = path.join(__dirname, 'radios');
  fs.rmSync(radiosDir, { recursive: true, force: true });
  fs.mkdirSync(radiosDir, { recursive: true });
  const urls = [SITE + '/'];
  for (const st of stations){
    const dir = path.join(radioDir, st.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), pageFor(st));
    urls.push(SITE + '/radio/' + st.slug);
  }
  const stateMap = {}; const cityMap = {};
  for (const st of stations){
    const stateRaw = stateOf(st.group);
    const nrm = normState(stateRaw);
    if (!stateMap[nrm]) stateMap[nrm] = { display: stateRaw.trim(), count: 0 };
    stateMap[nrm].count++;
    if (st.group && st.group.indexOf(' - ') > -1){
      const cityRaw = st.group.split(' - ')[0].trim();
      const cSlug = roStateSlug(cityRaw + ' ' + stateRaw);
      if (!cityMap[cSlug]) cityMap[cSlug] = { city: cityRaw, state: stateRaw.trim(), count: 0 };
      cityMap[cSlug].count++;
    }
  }
  // 0) /radios/ NO se genera: sin index.html, GitHub Pages sirve 404.html y el JS lo cae a / igual que /radio/
  // si quedo un index.html viejo (v49), se borra solo para que deje de redireccionar
  try{ fs.unlinkSync(path.join(radiosDir, 'index.html')); }catch(e){}
  const masDir = path.join(radiosDir, 'mas-escuchadas');
  fs.mkdirSync(masDir, { recursive: true });
  fs.writeFileSync(path.join(masDir, 'index.html'), pageForListing({
    title: 'Radios mas escuchadas en vivo - Top 50 | RadiosMexico.com',
    appTitle: 'Radios mas escuchadas en Vivo de Mexico',
    desc: 'Escucha las 50 radios mas escuchadas de Mexico en vivo online gratis. Musica, noticias, pop, banda y mas. Transmision en directo 24 horas, sin registro.',
    appDesc: 'Escucha las 50 radios mas escuchadas de Mexico en vivo online gratis. Musica, noticias, pop, banda y mas. Transmision en directo 24 horas, sin registro.',
    h1: 'Radios mas escuchadas en vivo',
    url: SITE + '/radios/mas-escuchadas',
    keys: 'radios mas escuchadas, radios mas escuchadas en vivo, top radios mexico, radios de mexico en vivo',
    img: SITE + '/logo.png'
  }));
  urls.push(SITE + '/radios/mas-escuchadas');
  for (const k of Object.keys(stateMap)){
    const s = stateMap[k];
    const slug = roStateSlug(s.display);
    const top = Math.min(50, s.count);
    const dir = path.join(radiosDir, 'mas-escuchadas-' + slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), pageForListing({
      title: 'Radios mas escuchadas de ' + s.display + ' en Vivo - Top ' + top + ' | RadiosMexico.com',
      appTitle: 'Radios mas escuchadas de ' + s.display + ' en Vivo',
      desc: 'Escucha las ' + top + ' radios mas escuchadas de ' + s.display + ' en vivo online gratis. Musica, noticias, pop, banda y mas. Transmision en directo 24 horas, sin registro.',
      appDesc: 'Escucha las ' + top + ' radios mas escuchadas de ' + s.display + ' en vivo online gratis. Musica, noticias, pop, banda y mas. Transmision en directo 24 horas, sin registro.',
      h1: 'Radios mas escuchadas de ' + s.display + ' en vivo',
      url: SITE + '/radios/mas-escuchadas-' + slug,
      keys: 'radios mas escuchadas de ' + s.display + ', radios de ' + s.display + ' en vivo, top radios ' + s.display,
      img: SITE + '/logo.png'
    }));
    urls.push(SITE + '/radios/mas-escuchadas-' + slug);
  }
  // 2b) /radios-de-<estado>/ (todas las radios de un estado; el sitio distingue estado de ciudad por el slug)
  for (const k of Object.keys(stateMap)){
    const s = stateMap[k];
    const slug = roStateSlug(s.display);
    const dir = path.join(radiosDir, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), pageForListing({
      title: 'Radios de ' + s.display + ' en Vivo - ' + s.count + ' Estaciones Gratis | RadiosMexico.com',
      appTitle: 'Radios de ' + s.display + ' en Vivo',
      desc: 'Escucha ' + s.count + ' radios de ' + s.display + ' en vivo online gratis. Las mejores estaciones de ' + s.display + ', Mexico - musica, noticias y entretenimiento 24h sin registro. Radios de ' + s.display + ' EN VIVO.',
      appDesc: 'Escucha ' + s.count + ' radios de ' + s.display + ' en vivo online gratis. Las mejores estaciones de ' + s.display + ', Mexico - musica, noticias y entretenimiento 24h sin registro. Radios de ' + s.display + ' EN VIVO.',
      h1: 'Radios de ' + s.display + ' en vivo',
      url: SITE + '/radios/' + slug,
      keys: 'radios de ' + s.display + ', radios de ' + s.display + ' en vivo, radios ' + s.display + ' en vivo',
      img: SITE + '/logo.png'
    }));
    urls.push(SITE + '/radios/' + slug);
  }
  for (const slug of Object.keys(cityMap)){
    const c = cityMap[slug];
    const dir = path.join(radiosDir, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), pageForListing({
      title: 'Radios de ' + c.city + ' ' + c.state + ' en Vivo - ' + c.count + ' Estaciones Gratis | RadiosMexico.com',
      appTitle: 'Radios de ' + c.city + ' ' + c.state + ' en Vivo',
      desc: 'Escucha ' + c.count + ' radios de ' + c.city + ' ' + c.state + ' en vivo online gratis. Las mejores estaciones de ' + c.city + ', ' + c.state + ', Mexico - musica, noticias, pop, banda y mas. Radios de ' + c.city + ' ' + c.state + ' EN VIVO 24 horas sin registro.',
      appDesc: 'Escucha ' + c.count + ' radios de ' + c.city + ' ' + c.state + ' en vivo online gratis. Las mejores estaciones de ' + c.city + ', ' + c.state + ', Mexico - musica, noticias, pop, banda y mas. Radios de ' + c.city + ' ' + c.state + ' EN VIVO 24 horas sin registro.',
      h1: 'Radios de ' + c.city + ' ' + c.state + ' en vivo',
      url: SITE + '/radios/' + slug,
      keys: 'radios de ' + c.city + ', radios de ' + c.city + ' ' + c.state + ' en vivo, radios ' + c.state,
      img: SITE + '/logo.png'
    }));
    urls.push(SITE + '/radios/' + slug);
  }
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => '  <url><loc>' + u + '</loc></url>').join('\n') + '\n</urlset>\n';
  fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap);
  console.log('Paginas generadas:', stations.length, 'radios |', Object.keys(stateMap).length, 'estados |', Object.keys(cityMap).length, 'ciudades | sitemap.xml actualizado');
}
main().catch(function(e){ console.error(e); process.exit(1); });
