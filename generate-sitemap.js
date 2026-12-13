// node generate-sitemap.js
// Uso: node generate-sitemap.js
// Jala la misma lista M3U que usa la web (via Apps Script) y regenera sitemap.xml completo
// + robots.txt, con el dominio detectado automaticamente (ver generate-radio-pages.js).
const fs = require('fs');
const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbxXQXBGSBjmw3BnPaQLMbswGpzq35YHX1RnL9ofJsv4xsocCo24byetAqMNpF9Vgpg3hw/exec';
// Dominio automatico: 1) variable SITE_URL del workflow, 2) archivo CNAME si existe,
// 3) repo de GitHub (owner.github.io/repo), 4) dominio final como ultimo recurso.
const SITE = (function(){ try{ var e=(typeof process!=='undefined'&&process.env&&process.env.SITE_URL)||''; if(e) return e.replace(/\/$/,''); if(fs.existsSync('CNAME')){ var c=fs.readFileSync('CNAME','utf8').trim(); if(c) return 'https://'+c; } if(process.env.GITHUB_REPOSITORY){ var p=process.env.GITHUB_REPOSITORY.split('/'); if(p.length===2) return 'https://'+p[0]+'.github.io/'+p[1]; } }catch(e){} return 'https://www.radiosmexico.com'; })();
function slugify(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9\s-]/g,'').trim().replace(/\s+/g,'-').replace(/-+/g,'-').toLowerCase();}

function roStateSlug(state){ try{ return state.toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,''); }catch(e){ return state.toString().toLowerCase().replace(/\s+/g,'-'); } }
async function main(){
  const res = await fetch(APPS_SCRIPT); const txt = await res.text();
  const lines = txt.split('\n'); const urls = new Set([SITE+'/', SITE+'/radios-mas-escuchadas']);
  const stateMap={}; const cityMap={};
  const seen={}; let pend=null;
  for(const raw of lines){ const line=raw.trim();
    if(line.startsWith('#EXTINF')){ const name=line.split(',').pop().trim(); const g=(line.match(/group-title="([^"]*)"/)||[])[1]||''; pend={name,group:g}; }
    else if(line.startsWith('http') && pend){ const city=pend.group.includes(' - ')?pend.group.split(' - ')[0].trim():''; let cand=slugify(pend.name)+(city?'-'+slugify(city):''); let f=cand; if(seen[cand]!==undefined){seen[cand]++; f=cand+'-'+seen[cand];} else seen[cand]=1; const stRaw=(pend.group||'').toString(); const st=stRaw.indexOf(' - ')>-1 ? stRaw.split(' - ')[stRaw.split(' - ').length-1].trim() : (stRaw.trim()||'MEXICO');
    const nrm=st.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
    if(!stateMap[nrm]) stateMap[nrm]={display: st, count:0}; stateMap[nrm].count++;
    if(stRaw.indexOf(' - ')>-1){ const cRaw=stRaw.split(' - ')[0].trim(); const cSlug=roStateSlug(cRaw+' '+st); if(!cityMap[cSlug]) cityMap[cSlug]={city:cRaw,state:st,count:0}; cityMap[cSlug].count++; }
    urls.add(SITE+'/radio/'+f); pend=null; }
  }
  for(const k of Object.keys(stateMap)){ urls.add(SITE+'/radios-mas-escuchadas-de-'+roStateSlug(stateMap[k].display)); }
  for(const k of Object.keys(stateMap)){ urls.add(SITE+'/radios-de-'+roStateSlug(stateMap[k].display)); }
  for(const k of Object.keys(cityMap)){ urls.add(SITE+'/radios-de-'+k); }
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].map(u=>`  <url><loc>${u}</loc></url>`).join('\n')+'\n</urlset>\n';
  fs.writeFileSync('sitemap.xml', xml);
  fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\nSitemap: '+SITE+'/sitemap.xml\n');
  console.log('sitemap.xml con', urls.size, 'URLs | robots.txt con', SITE);
}
main();
