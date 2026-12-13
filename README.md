# Radios Mexico - GitHub Pages (v41 - corregida)

## Que cambio en la v41
- **URLs automaticas**: las metas (canonical, og:url, og:image, twitter:image) usan `__SITE_URL__` en el repo. El workflow detecta el dominio solo: variable `SITE_URL` del repo > archivo CNAME > `owner.github.io/repo`, y hornea el dominio en index.html / 404.html. Si cambias de dominio, el workflow reemplaza el viejo por el nuevo. Si subes sin workflow, el JS del sitio corrige las metas en el navegador con `location.origin + RO_BASE`.
- **Filtros**: botones rectangulos de esquinas suaves, mas angostos, letra mas chica, y el conteo chiquito a un lado del nombre en tono suave (`Todas 2608`, `Jalisco 173`). Sin parentesis.
- **Reportes**: cooldown de 7 dias por radio (antes 3). Los reportes que fallan se guardan y se reintentan solos a los 3 segundos de abrir el sitio.
- **Limpieza**: fuera el respaldo por correo (FormSubmit + REPORT_EMAIL) y 9 funciones muertas. El reporte ahora es solo Apps Script -> Sheet. Los 7 comentarios HTML de secciones se quedaron.
- **Correccion**: la primera v41 tenia una llave huerfana (`; }`) que tumbaba todo el JS y dejaba la pagina vacia. Esta version ya pasa `node --check` en los 16 scripts.

## Archivos
- index.html = tu web
- 404.html = copia de index.html (truco SPA de GitHub Pages, NO lo borres)
- .nojekyll = para que GitHub no ignore archivos
- .github/workflows/generate-radio-pages.yml = genera paginas + sitemap en cada push
- generate-radio-pages.js = genera 1 pagina fija por radio en /radio/<slug>/ con sus OG
- generate-sitemap.js = regenera sitemap.xml + robots.txt con el dominio detectado
- sitemap.xml / robots.txt
- logo.png / og-image.jpg / favicon.ico

## Como subirlo
1. Sube TODOS estos archivos a la raiz del repo (no dentro de una carpeta)
2. GitHub > Settings > Pages > Branch: main, carpeta: / (root) > Save
3. Espera 1-2 min y abre https://TU-USUARIO.github.io/repositorio/ para probar
4. Prueba una radio directa: https://TU-USUARIO.github.io/repositorio/radio/amor-953-fm-cdmx
   Si abre la radio, ya quedo.

## Conectar tu dominio www.radiosmexico.com
1. En tu registrador / donde tienes el dominio, DNS:
   - CNAME www -> TU-USUARIO.github.io.
   - (Opcional apex) A @ -> 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
2. En GitHub > Settings > Pages > Custom domain: www.radiosmexico.com > Save
3. Activa "Enforce HTTPS" cuando aparezca.
4. En Search Console vuelve a inspeccionar: https://www.radiosmexico.com/radio/amor-953-fm-cdmx
   Ya debe dar 200, no 404. Luego pide "Solicitar indexacion".
5. En Search Console > Sitemaps, manda: https://www.radiosmexico.com/sitemap.xml

## IMPORTANTE: No apagues Blogger todavia
Deja Blogger prendido hasta que verifiques que GitHub Pages ya abre bien con tu dominio.
Cuando ya funcione, quita el dominio de Blogger para que no choque, o deja Blogger sin dominio custom.

## Regenerar sitemap / paginas cuando agregues radios
Manual: `node generate-radio-pages.js` y luego `node generate-sitemap.js`.
Automatico: el workflow corre solo en cada push. El generador borra primero todas las carpetas viejas de `/radio/` y las vuelve a crear desde la lista actual de Apps Script: si agregas una radio aparece, si la borras desaparece, si cambias link/logo/nombre/ciudad se regenera. Si cambia el nombre o la ciudad, cambia el slug y por lo tanto la URL; si solo cambia el link o el logo, la URL queda igual.

## Paginas por radio (preview al compartir)
Cada radio tiene su pagina fija en `/radio/<slug>/` con su propio `og:title`, `og:description` y `og:image` (su logo). Asi WhatsApp / Facebook ven el preview de ESA radio, no el del inicio.
