# Radios Mexico - GitHub Pages

## Qué es esto
Conversión de tu tema de Blogger a sitio estático. Misma web, mismo JS, mismo Apps Script.
Ya no da 404 en /radio/... porque GitHub Pages sirve 404.html (copia de index.html) y tu router JS abre la radio.

## Archivos
- index.html = tu web
- 404.html = copia de index.html (truco SPA de GitHub Pages, NO lo borres)
- CNAME = www.radiosmexico.com
- .nojekyll = para que GitHub no ignore archivos
- sitemap.xml = generado con home + radios INITIAL. Regeneralo completo con: node generate-sitemap.js
- robots.txt
- generate-sitemap.js = jala la lista M3U desde tu Apps Script y regenera sitemap.xml con TODAS las radios

## Cómo subirlo
1. En GitHub crea un repo nuevo, por ejemplo radiosmexico-web (puede ser público)
2. Sube TODOS estos archivos a la raíz del repo (no dentro de una carpeta)
3. GitHub > Settings > Pages > Branch: main, carpeta: / (root) > Save
4. Espera 1-2 min y abre https://TU-USUARIO.github.io/radiosmexico-web/ para probar
5. Prueba una radio directa: https://TU-USUARIO.github.io/radiosmexico-web/radio/amor-953-fm-cdmx
   Si abre la radio, ya quedó. Si no, avísame.

## Conectar tu dominio www.radiosmexico.com
1. En tu registrador / donde tienes el dominio, DNS:
   - CNAME www -> TU-USUARIO.github.io.
   - (Opcional apex) A @ -> 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
2. En GitHub > Settings > Pages > Custom domain: www.radiosmexico.com > Save
3. Activa "Enforce HTTPS" cuando aparezca.
4. En Search Console vuelve a inspeccionar: https://www.radiosmexico.com/radio/amor-953-fm-cdmx
   Ya debe dar 200, no 404. Luego pide "Solicitar indexación".
5. En Search Console > Sitemaps, manda: https://www.radiosmexico.com/sitemap.xml

## IMPORTANTE: No apagues Blogger todavía
Deja Blogger prendido hasta que verifiques que GitHub Pages ya abre bien con tu dominio.
Cuando ya funcione, quita el dominio de Blogger para que no choque, o deja Blogger sin dominio custom.

## Regenerar sitemap cuando agregues radios
node generate-sitemap.js
git add sitemap.xml && git commit -m "sitemap" && git push

## Paginas por radio (preview al compartir)

Cada radio tiene su pagina fija en `/radio/<slug>/` con su propio `og:title`, `og:description` y `og:image` (su logo).

- Manual: `node generate-radio-pages.js` y sube lo generado.
- Automatico: el workflow `.github/workflows/generate-radio-pages.yml` corre el generador cuando subes algo, cada lunes, o cuando lo lanzas a mano.
- El generador borra primero todas las carpetas viejas de `/radio/` y las vuelve a crear desde la lista actual de Apps Script: si agregas una radio aparece, si la borras desaparece, si cambias link/logo/nombre/ciudad se regenera. Si cambia el nombre o la ciudad, cambia el slug y por lo tanto la URL; si solo cambia el link o el logo, la URL queda igual.

## Workflow automatico (opcional, crear en GitHub)

Crea el archivo `.github/workflows/generate-radio-pages.yml` con este contenido, o corre `node generate-radio-pages.js` a mano:

```yaml
name: Generar paginas por radio
on:
  push:
    branches: [main]
  workflow_dispatch:
  schedule:
    - cron: '0 6 * * 1'
permissions:
  contents: write
jobs:
  generar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: node generate-radio-pages.js
      - run: |
          git config user.name "github-actions"
          git config user.email "github-actions@github.com"
          git add radio sitemap.xml
          git diff --cached --quiet || git commit -m "Generar paginas por radio [skip ci]"
          git push
```
