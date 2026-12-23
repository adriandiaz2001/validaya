/*
 * Generador del sitio estático. Uso:  node build.js
 * Crea la carpeta public/ lista para subir a cualquier hosting estático
 * (Cloudflare Pages, Netlify, GitHub Pages…).
 *
 * Para añadir una herramienta nueva: añade su validador en assets/validadores.js,
 * su nombre en PAGINA (assets/app.js) y una entrada en paginas.js.
 */
const fs = require("fs");
const path = require("path");

const SITIO = {
  nombre: "ValidaYa",                 // cámbialo por tu marca
  dominio: "https://adriandiaz2001.github.io/validaya",  // cámbialo cuando tengas dominio propio (sin barra final)
  // Verificación de Google Search Console (valor "content" de la etiqueta meta).
  googleVerificacion: "yjeCQCwLtQS9noOniXbXMMLj-XMVOPwtSoZI4ovUmWs",

  // Quién responde del sitio. Aparecen en la página de privacidad; vacíos = no se muestra el apartado.
  responsable: "",
  contacto: "",

  // Cloudflare Web Analytics (sin cookies). Vacío = sin analítica.
  cloudflareToken: "3c291aab1e2b4852966b18a9dcee2b85",

  // Cuando AdSense te apruebe, pega aquí tu id (ca-pub-XXXXXXXXXXXXXXXX). Vacío = sin anuncios.
  adsenseCliente: "",

  // Enlace de donaciones (Ko-fi, Buy Me a Coffee, GitHub Sponsors…). Vacío = no se muestra.
  donaciones: { url: "", texto: "☕ Invítame a un café" },

  // Recomendaciones de afiliado por herramienta (la clave es el "tipo" de la página).
  // Mientras "url" esté vacía, no se muestra nada. Se marcan como «Publicidad», como exige la ley (LSSI).
  afiliados: {
    cif:    { url: "", titulo: "¿Facturas a empresas?", texto: "Un programa de facturación valida los NIF de tus clientes y presenta los impuestos por ti.", boton: "Probar gratis" },
    nifiva: { url: "", titulo: "¿Vendes a otros países de la UE?", texto: "Un programa de facturación calcula el IVA intracomunitario y prepara el modelo 349.", boton: "Probar gratis" },
    iban:   { url: "", titulo: "¿Buscas una cuenta sin comisiones?", texto: "Cuentas para particulares y autónomos sin comisiones de mantenimiento.", boton: "Ver la cuenta" },
    ccc:    { url: "", titulo: "¿Buscas una cuenta sin comisiones?", texto: "Cuentas para particulares y autónomos sin comisiones de mantenimiento.", boton: "Ver la cuenta" },
    nss:    { url: "", titulo: "¿Contratas trabajadores?", texto: "Una gestoría online se encarga de altas, nóminas y seguros sociales por una cuota mensual.", boton: "Ver precios" },
  },
};

const PAGINAS = require("./paginas.js");

// Cambia cuando cambian los assets, para que nadie se quede con una versión antigua en caché.
const version = require("crypto").createHash("sha1").update(
  ["estilo.css", "validadores.js", "app.js"].map((f) => fs.readFileSync(path.join(__dirname, "assets", f), "utf8")).join("")
).digest("hex").slice(0, 8);

/* La página de privacidad solo menciona lo que está activado de verdad. */
function privacidad() {
  const hayAfiliados = Object.values(SITIO.afiliados).some((a) => a.url);
  return `
<h2>Lo que escribes</h2>
<p>Las herramientas funcionan íntegramente en tu navegador. Los números que escribes o pegas no se envían, no se guardan y no se registran en ningún servidor.</p>
<h2>Visitas</h2>
` + (SITIO.cloudflareToken
    ? `<p>Para saber cuántas visitas recibe cada página usamos Cloudflare Web Analytics, que no usa cookies ni identifica a los visitantes: ofrece datos agregados, como la página visitada, el país o el tipo de dispositivo. Nunca recoge lo que escribes en las herramientas.</p>`
    : `<p>No medimos las visitas.</p>`) + `
<p>La web está alojada en GitHub Pages. Como cualquier alojamiento, GitHub puede registrar la dirección IP de quien la visita por motivos de seguridad, según su <a href="https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">declaración de privacidad</a>.</p>
<h2>Cookies y publicidad</h2>
` + (SITIO.adsenseCliente
    ? `<p>Este sitio muestra anuncios de Google AdSense. Google y sus socios pueden usar cookies para mostrar anuncios basados en tus visitas a este y otros sitios. Antes de instalar ninguna cookie no necesaria te pediremos tu consentimiento, y puedes gestionar la publicidad personalizada en la <a href="https://adssettings.google.com" rel="nofollow">configuración de anuncios de Google</a>.</p>`
    : `<p>Este sitio no usa cookies ni muestra anuncios.</p>`) +
  (hayAfiliados
    ? `<p>Algunas recomendaciones, marcadas como «Publicidad», son enlaces de afiliado: si contratas el servicio a través de ellos, podemos recibir una comisión sin que te cueste nada más.</p>` : "") +
  (SITIO.responsable
    ? `<h2>Responsable</h2><p>${esc(SITIO.responsable)}${SITIO.contacto ? " · Contacto: " + esc(SITIO.contacto) : ""}.</p>` : "");
}

/* ---------------- Plantilla ---------------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const enlace = (p) => (p.archivo === "index.html" ? "./" : p.archivo);
const urlDe = (p) => SITIO.dominio + "/" + (p.archivo === "index.html" ? "" : p.archivo);
const tarjetas = (paginas) => `<div class="herramientas">` + paginas.map((x) =>
  `<a class="tarjeta" href="${x.archivo}"><strong>${esc(x.tarjeta[0])}</strong><p>${esc(x.tarjeta[1])}</p></a>`).join("") + `</div>`;
// El nombre del sitio solo se añade si el título sigue cabiendo en los resultados de Google.
const tituloDe = (p) => (p.titulo.length + SITIO.nombre.length + 3 <= 60 ? `${p.titulo} | ${SITIO.nombre}` : p.titulo);

function plantilla(p) {
  const url = urlDe(p);
  const inicio = p.archivo === "index.html";
  const menu = PAGINAS.filter((x) => x.menu)
    .map((x) => `<a href="${enlace(x)}"${x.archivo === p.archivo ? ' aria-current="page"' : ""}>${x.menu}</a>`).join("");

  const datos = p.soloContenido ? [] : [{
    "@context": "https://schema.org", "@type": "WebApplication", name: p.h1, url,
    applicationCategory: "UtilitiesApplication", operatingSystem: "Cualquiera", inLanguage: "es-ES", description: p.descripcion,
    browserRequirements: "Requiere JavaScript", isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  }];
  if (inicio) datos.push({ "@context": "https://schema.org", "@type": "WebSite", name: SITIO.nombre, url, inLanguage: "es-ES" });
  else {
    datos.push({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO.dominio + "/" },
        { "@type": "ListItem", position: 2, name: p.h1, item: url },
      ],
    });
  }
  if (p.faq) {
    datos.push({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    });
  }

  const adsHead = SITIO.adsenseCliente
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITIO.adsenseCliente}" crossorigin="anonymous"></script>`
    : "";
  const af = SITIO.afiliados[p.tipo];
  const anuncio = (af && af.url
    ? `<aside class="tarjeta recomendado"><span class="etiqueta">Publicidad</span><strong>${esc(af.titulo)}</strong><p>${esc(af.texto)}</p><a class="boton" href="${esc(af.url)}" rel="sponsored noopener" target="_blank">${esc(af.boton)}</a></aside>`
    : "") +
    (SITIO.adsenseCliente ? `<div class="anuncio"><!-- Pega aquí el bloque de anuncio de AdSense --></div>` : "");
  const donar = SITIO.donaciones.url
    ? ` · <a href="${esc(SITIO.donaciones.url)}" rel="noopener" target="_blank">${esc(SITIO.donaciones.texto)}</a>`
    : "";
  const donarCaja = SITIO.donaciones.url && !p.soloContenido
    ? `<p class="privacidad">¿Te ha ahorrado trabajo? Las herramientas son gratis y sin registro. <a href="${esc(SITIO.donaciones.url)}" rel="noopener" target="_blank">${esc(SITIO.donaciones.texto)}</a></p>`
    : "";

  const herramienta = p.soloContenido ? "" : `
<form class="tarjeta" id="form-individual" autocomplete="off">
  <label for="entrada">${esc(p.etiqueta)}</label>
  <div class="fila">
    <input type="text" id="entrada" placeholder="${esc(p.placeholder)}" spellcheck="false" autocapitalize="characters" autocorrect="off" enterkeyhint="done"${p.numerico ? ' inputmode="numeric"' : ""}>
    <button type="submit">Comprobar</button>
    <button type="button" class="secundario" id="pegar" hidden>Pegar</button>
    <button type="button" class="secundario" id="limpiar" hidden>Borrar</button>
  </div>
  <div class="ejemplos"><span>Prueba con un ejemplo:</span>${p.ejemplos.map(([t, v]) => `<button type="button" class="ejemplo" data-ejemplo="${esc(v)}">${esc(t)}</button>`).join("")}</div>
  <div id="resultado" class="resultado"></div>
  <div id="aviso" class="oculto-visual" role="status"></div>
  <noscript><p class="resultado visible incompleto">Esta herramienta necesita JavaScript, porque los cálculos se hacen en tu navegador.</p></noscript>
  <p class="privacidad">🔒 Se calcula en tu navegador. No enviamos ni guardamos lo que escribes.</p>
</form>
${anuncio}
<section class="tarjeta" aria-labelledby="titulo-lote">
  <h2 id="titulo-lote" class="titulo-lote">Comprobar una lista</h2>
  <p class="privacidad" id="ayuda-lote">${esc(p.loteAyuda)}</p>
  <textarea id="lote" spellcheck="false" autocapitalize="off" autocomplete="off" aria-labelledby="titulo-lote" aria-describedby="ayuda-lote" placeholder="Pega aquí, uno por línea"></textarea>
  <div class="fila separada"><button type="button" id="btn-lote">Comprobar lista</button></div>
  <p class="resumen" id="resumen-lote" role="status"></p>
  <div class="acciones" id="acciones-lote" hidden>
    <label><input type="checkbox" id="solo-errores"> Solo errores y repetidos</label>
    <button type="button" id="copiar-lote" class="secundario pequeno">Copiar para Excel</button>
    <button type="button" id="descargar" class="secundario pequeno">Descargar CSV</button>
  </div>
  <div class="tabla-envoltorio" id="tabla-lote"></div>
  ${donarCaja}
</section>`;

  const faq = p.faq ? `<h2>Preguntas frecuentes</h2>` +
    p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("") : "";

  const contenido = (p.archivo === "privacidad.html" ? privacidad() : p.contenido)
    .replace("{{TARJETAS}}", tarjetas(PAGINAS.filter((x) => x.tarjeta)));
  const fuentes = p.fuentes ? `<p class="fuentes">Fuentes oficiales: ` +
    p.fuentes.map(([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`).join(" · ") + `.</p>` : "";
  const otras = p.relacionadas ? `<h2>Otras herramientas</h2>` +
    tarjetas(p.relacionadas.map((a) => PAGINAS.find((x) => x.archivo === a))) : "";

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloDe(p))}</title>
<meta name="description" content="${esc(p.descripcion)}">
${p.noindex ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${url}">`}
${SITIO.googleVerificacion ? `<meta name="google-site-verification" content="${esc(SITIO.googleVerificacion)}">` : ""}
<meta property="og:title" content="${esc(p.titulo)}">
<meta property="og:description" content="${esc(p.descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="${SITIO.nombre}">
<meta property="og:image" content="${SITIO.dominio}/assets/portada.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f6feb'/%3E%3Cpath d='M9 17l5 5 9-11' stroke='white' stroke-width='3.5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/estilo.css?v=${version}">
<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, "\\u003c")}</script>
${adsHead}
</head>
<body data-tipo="${p.tipo || ""}">
<header class="sitio"><div class="contenedor">
  <a class="marca" href="./">Valida<span>Ya</span></a>
  <nav class="menu" aria-label="Herramientas">${menu}</nav>
</div></header>
<main class="contenedor">
  <h1>${esc(p.h1)}</h1>
  ${p.entradilla ? `<p class="entradilla">${esc(p.entradilla)}</p>` : ""}
  ${herramienta}
  ${contenido}
  ${faq}
  ${fuentes}
  ${otras}
</main>
<footer><div class="contenedor">
  ${SITIO.nombre} · Herramientas gratuitas que funcionan en tu navegador · <a href="privacidad.html">Privacidad</a>${donar}<br>
  Comprobar la estructura de un documento no garantiza que exista ni identifica a su titular.
</div></footer>
${p.soloContenido ? "" : `<script defer src="assets/validadores.js?v=${version}"></script>\n<script defer src="assets/app.js?v=${version}"></script>`}
${SITIO.cloudflareToken ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${esc(SITIO.cloudflareToken)}"}'></script>` : ""}
</body>
</html>
`;
}

/* ---------------- Generación ---------------- */
const salida = path.join(__dirname, "public");
fs.rmSync(salida, { recursive: true, force: true });
fs.mkdirSync(path.join(salida, "assets"), { recursive: true });
for (const f of fs.readdirSync(path.join(__dirname, "assets"))) {
  fs.copyFileSync(path.join(__dirname, "assets", f), path.join(salida, "assets", f));
}
for (const p of PAGINAS) fs.writeFileSync(path.join(salida, p.archivo), plantilla(p));

// Página de error de GitHub Pages. Se sirve desde cualquier ruta, así que necesita una base absoluta.
const base = new URL(SITIO.dominio + "/").pathname;
fs.writeFileSync(path.join(salida, "404.html"), plantilla({
  archivo: "404.html", menu: null, noindex: true, soloContenido: true,
  titulo: "Página no encontrada", descripcion: "Esta página no existe.", h1: "Esta página no existe",
  entradilla: "Puede que la dirección esté mal escrita. Aquí tienes todas las herramientas:", contenido: "{{TARJETAS}}",
}).replace("<head>", `<head>\n<base href="${base}">`));

fs.writeFileSync(path.join(salida, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  PAGINAS.filter((p) => !p.fueraDelSitemap)
    .map((p) => `  <url><loc>${urlDe(p)}</loc><lastmod>${p.actualizado}</lastmod></url>`).join("\n") +
  `\n</urlset>\n`);
fs.writeFileSync(path.join(salida, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITIO.dominio}/sitemap.xml\n`);

console.log("Sitio generado en public/ (" + PAGINAS.length + " páginas)");
