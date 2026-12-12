// node generate-sitemap.js
// Uso: node generate-sitemap.js
// Jala la misma lista M3U que usa la web (via Apps Script) y regenera sitemap.xml completo.
const fs = require('fs');
const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbxXQXBGSBjmw3BnPaQLMbswGpzq35YHX1RnL9ofJsv4xsocCo24byetAqMNpF9Vgpg3hw/exec';
function slugify(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9\s-]/g,'').trim().replace(/\s+/g,'-').replace(/-+/g,'-').toLowerCase();}
async function main(){
  const res = await fetch(APPS_SCRIPT); const txt = await res.text();
  const lines = txt.split('\n'); const urls = new Set(['https://www.radiosmexico.com/','https://www.radiosmexico.com/mis-favoritos','https://www.radiosmexico.com/radios-mas-escuchadas']);
  const seen={}; let pend=null;
  for(const raw of lines){ const line=raw.trim();
    if(line.startsWith('#EXTINF')){ const name=line.split(',').pop().trim(); const g=(line.match(/group-title="([^"]*)"/)||[])[1]||''; pend={name,group:g}; }
    else if(line.startsWith('http') && pend){ const city=pend.group.includes(' - ')?pend.group.split(' - ')[0].trim():''; let cand=slugify(pend.name)+(city?'-'+slugify(city):''); let f=cand; if(seen[cand]!==undefined){seen[cand]++; f=cand+'-'+seen[cand];} else seen[cand]=1; urls.add('https://www.radiosmexico.com/radio/'+f); pend=null; }
  }
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].map(u=>`  <url><loc>${u}</loc></url>`).join('\n')+'\n</urlset>\n';
  fs.writeFileSync('sitemap.xml', xml); console.log('sitemap.xml con', urls.size, 'URLs');
}
main();
