/* Interfaz de las herramientas: comprobación individual y por listas. */
(function () {
  "use strict";
  const V = window.Validadores;
  const tipo = document.body.dataset.tipo || "auto";
  const $ = (id) => document.getElementById(id);
  const PAGINA = {
    dni: ["DNI, NIE o NIF personal", "validar-dni-nie.html"], cif: ["CIF o NIF de empresa", "validar-cif.html"],
    iban: ["IBAN", "validar-iban.html"], nss: ["número de la Seguridad Social", "validar-numero-seguridad-social.html"],
    ccc: ["cuenta bancaria de 20 cifras", "convertir-ccc-a-iban.html"], cotizacion: ["código de cuenta de cotización", "validar-codigo-cuenta-cotizacion.html"],
    catastro: ["referencia catastral", "validar-referencia-catastral.html"], nifiva: ["NIF-IVA", "validar-nif-iva-intracomunitario.html"],
  };
  const MARCA = { valido: "✓", invalido: "✗", incompleto: "…", calculado: "=" };
  const ESTADO = { valido: "Correcto", invalido: "Incorrecto", incompleto: "Incompleto", calculado: "Sin control" };

  // En el móvil el menú se desliza: que se vea la página actual.
  const actual = document.querySelector('nav.menu [aria-current="page"]');
  if (actual) actual.parentNode.scrollLeft = actual.offsetLeft - actual.parentNode.offsetLeft - 40;

  function escapar(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function copiar(texto, boton) {
    let ok = true;
    try { await navigator.clipboard.writeText(texto); }
    catch (e) {
      const t = document.createElement("textarea");
      t.value = texto; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      ok = document.execCommand("copy"); t.remove(); boton.focus();
    }
    const antes = boton.dataset.texto || (boton.dataset.texto = boton.textContent);
    boton.textContent = ok ? "Copiado" : "No se pudo copiar";
    clearTimeout(boton._t);
    boton._t = setTimeout(() => { boton.textContent = antes; }, 1500);
  }

  /* --- Comprobación individual, en vivo --- */
  const entrada = $("entrada");
  const caja = $("resultado");
  const aviso = $("aviso");           // solo para lectores de pantalla: habla cuando se deja de escribir
  let espera, esperaAviso;

  function pintar(r) {
    caja.className = "resultado visible " + r.estado;
    const copiable = r.valido ? r.normalizado : r.sugerencia;
    let html = '<p class="veredicto"><span class="marca-estado" aria-hidden="true">' + MARCA[r.estado] + "</span> " + escapar(r.mensaje) + "</p>";
    if (r.otro) {
      html += "<p>Lo que has escrito sí es correcto como " + escapar(PAGINA[r.otro][0]) + '. <a href="' + PAGINA[r.otro][1] + '">Ir a esa herramienta</a></p>';
    } else if (r.pista) html += "<p>" + escapar(r.pista) + "</p>";
    if (copiable) {
      html += '<div class="valor">' + (r.estado === "invalido" ? "<span>Quedaría así:</span>" : "") + "<code>" + escapar(copiable) + '</code><button type="button" class="secundario pequeno" id="copiar">Copiar</button></div>';
    }
    const datos = [];
    if (r.tipo) datos.push(["Tipo", r.tipo]);
    (r.datos || []).concat(r.partes || []).forEach((d) => datos.push(d));
    if (datos.length && r.estado !== "incompleto") {
      html += "<dl>" + datos.map(([k, v]) => "<div><dt>" + escapar(k) + "</dt><dd>" + escapar(v) + "</dd></div>").join("") + "</dl>";
    }
    if (r.pasos && r.pasos.length) {
      html += "<details><summary>Ver el cálculo</summary><ol>" + r.pasos.map((p) => "<li>" + escapar(p) + "</li>").join("") + "</ol></details>";
    }
    caja.innerHTML = html;
    if (copiable) $("copiar").addEventListener("click", (e) => copiar(copiable, e.currentTarget));
  }

  function comprobar(ya) {
    clearTimeout(espera); clearTimeout(esperaAviso);
    const valor = entrada.value.trim();
    $("limpiar").hidden = !entrada.value;
    if (!valor) { caja.className = "resultado"; caja.innerHTML = ""; aviso.textContent = ""; return; }
    const r = V.validar(valor, tipo);
    // Lo correcto se dice al momento; el error espera a que se deje de escribir.
    if (ya || r.estado !== "invalido") pintar(r);
    else espera = setTimeout(() => pintar(r), 450);
    esperaAviso = setTimeout(() => { aviso.textContent = r.mensaje + (r.pista ? " " + r.pista : ""); }, ya ? 50 : 900);
  }

  if (entrada) {
    entrada.addEventListener("input", (e) => comprobar(e.inputType === "insertFromPaste"));
    $("form-individual").addEventListener("submit", (e) => { e.preventDefault(); comprobar(true); });
    $("limpiar").addEventListener("click", () => { entrada.value = ""; comprobar(true); entrada.focus(); });
    document.querySelectorAll("[data-ejemplo]").forEach((b) =>
      b.addEventListener("click", () => { entrada.value = b.dataset.ejemplo; comprobar(true); }));
    if (navigator.clipboard && navigator.clipboard.readText) {
      const pegar = $("pegar");
      pegar.hidden = false;
      pegar.addEventListener("click", async () => {
        try { entrada.value = (await navigator.clipboard.readText()).trim().split(/\r?\n/)[0].slice(0, 100); comprobar(true); }
        catch (e) { entrada.focus(); }   // permiso denegado: que pegue a mano
      });
    }
    // En el ordenador, listo para escribir; en el móvil no, porque el teclado taparía la página.
    if (window.matchMedia("(pointer: fine)").matches) entrada.focus({ preventScroll: true });
    if (entrada.value) comprobar(true);  // el navegador conserva el texto al volver atrás
  }

  /* --- Listas --- */
  const lote = $("lote");
  const MAX_FILAS = 500;               // en pantalla; el CSV y el portapapeles las llevan todas
  let filas = [];
  const esError = (f) => !f.r.valido;

  function comprobarLinea(linea) {
    // Si se pegan varias columnas de Excel, se usa la primera celda que sea un documento correcto.
    const celdas = linea.split("\t").map((c) => c.trim()).filter(Boolean);
    const buena = celdas.find((c) => V.validar(c, tipo).valido) ||
      celdas.find((c) => /\d{4}/.test(V.limpiar(c))) || celdas[0];
    return { entrada: buena, r: V.validar(buena, tipo) };
  }

  function validarLote() {
    filas = lote.value.split(/\r?\n/).filter((l) => l.trim()).map(comprobarLinea);
    const vistos = new Map();
    filas.forEach((f, i) => {
      f.n = i + 1;
      const clave = V.limpiar(f.r.normalizado || f.entrada);
      if (vistos.has(clave)) f.repetido = vistos.get(clave); else vistos.set(clave, f.n);
    });
    const errores = filas.filter(esError).length;
    const repetidos = filas.filter((f) => f.repetido).length;
    $("resumen-lote").textContent = filas.length
      ? filas.length + (filas.length === 1 ? " comprobado: " : " comprobados: ") + (filas.length - errores) + " correctos, " + errores + " por revisar" +
        (repetidos ? ", " + repetidos + (repetidos === 1 ? " repetido" : " repetidos") : "") + "."
      : "Pega al menos un valor, uno por línea.";
    $("acciones-lote").hidden = !filas.length;
    $("solo-errores").checked = false;
    pintarLote();
  }

  function pintarLote() {
    const elegidas = $("solo-errores").checked ? filas.filter((f) => esError(f) || f.repetido) : filas;
    if (!filas.length) { $("tabla-lote").innerHTML = ""; return; }
    $("tabla-lote").innerHTML = elegidas.length
      ? "<table><thead><tr><th>Línea</th><th>Valor</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>" +
        elegidas.slice(0, MAX_FILAS).map((f) =>
          "<tr><td>" + f.n + "</td><td><code>" + escapar(f.entrada) + "</code></td>" +
          '<td class="' + f.r.estado + '">' + ESTADO[f.r.estado] + "</td>" +
          "<td>" + escapar(f.r.mensaje) +
          (f.r.otro ? " Parece " + escapar(PAGINA[f.r.otro][0]) + "." : "") +
          (f.r.sugerencia ? " <code>" + escapar(f.r.sugerencia) + "</code>" : "") +
          (f.repetido ? " <em>Repetido: igual que la línea " + f.repetido + ".</em>" : "") + "</td></tr>"
        ).join("") + "</tbody></table>" +
        (elegidas.length > MAX_FILAS ? '<p class="nota">Se muestran las primeras ' + MAX_FILAS + " de " + elegidas.length + ". El CSV las incluye todas.</p>" : "")
      : '<p class="nota">No hay nada que revisar: todos son correctos y ninguno se repite.</p>';
  }

  const CABECERA = ["linea", "valor", "resultado", "tipo", "normalizado", "mensaje", "sugerencia", "repetido"];
  const celdasDe = (f) => [f.n, f.entrada, ESTADO[f.r.estado], f.r.tipo, f.r.normalizado, f.r.mensaje, f.r.sugerencia, f.repetido ? "línea " + f.repetido : ""]
    .map((c) => String(c == null ? "" : c).replace(/^([=+\-@])/, "'$1").replace(/[\t\r\n]+/g, " "));  // que Excel no lo tome por una fórmula
  function descargar() {
    const csv = [CABECERA].concat(filas.map(celdasDe)).map((f) => f.map((c) => '"' + c.replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "validacion-" + tipo + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  if (lote) {
    $("btn-lote").addEventListener("click", validarLote);
    $("descargar").addEventListener("click", descargar);
    $("solo-errores").addEventListener("change", pintarLote);
    $("copiar-lote").addEventListener("click", (e) =>
      copiar([CABECERA].concat(filas.map(celdasDe)).map((f) => f.join("\t")).join("\n"), e.currentTarget));
  }
})();
