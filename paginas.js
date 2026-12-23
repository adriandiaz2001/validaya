/*
 * Contenido de cada página. build.js lo convierte en HTML.
 *
 *   titulo       etiqueta <title> (mejor por debajo de 60 caracteres)
 *   ejemplos     [[texto del botón, valor]…], siempre inventados o de documentación oficial
 *   tarjeta      cómo se presenta en la portada y en «Otras herramientas»: [título, frase]
 *   relacionadas archivos que se enlazan al final, en orden
 *   actualizado  fecha del último cambio real de contenido (va al sitemap)
 */
const { PROVINCIAS, ENTIDADES, LONGITUD_IBAN, FORMATO_IVA, CONTROL_IVA, LETRAS_DNI, nombrePais } =
  require("./assets/validadores.js").datos;

const tabla = (cabecera, filas) =>
  `<div class="tabla-envoltorio"><table><thead><tr>${cabecera.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>` +
  filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;

/* Reparte una lista en varias columnas de pares para que la tabla no sea larguísima. */
function enColumnas(pares, columnas) {
  const alto = Math.ceil(pares.length / columnas);
  return Array.from({ length: alto }, (_, i) =>
    Array.from({ length: columnas }, (_, c) => pares[c * alto + i] || ["", ""]).flat());
}
const repetir = (cab, n) => Array.from({ length: n }, () => cab).flat();

const LETRAS = [...LETRAS_DNI].map((l, i) => [i, `<strong>${l}</strong>`]);
const CODIGOS_PROVINCIA = PROVINCIAS.map((p, i) => [String(i + 1).padStart(2, "0"), p]);
const BANCOS = Object.entries(ENTIDADES).sort(([a], [b]) => a.localeCompare(b)).map(([c, n]) => [`<code>${c}</code>`, n]);
const PAISES_IBAN = ["DE", "AD", "AT", "BE", "BG", "CY", "HR", "DK", "SK", "SI", "ES", "EE", "FI", "FR", "GR", "HU", "IE", "IT", "LV", "LT",
  "LU", "MT", "NL", "PL", "PT", "GB", "CZ", "RO", "SE", "CH"].map((c) => [`${nombrePais(c)} (${c})`, LONGITUD_IBAN[c]]);
const PAISES_IVA = Object.entries(FORMATO_IVA).map(([c, [, n, f]]) =>
  [n, `<code>${c}</code>`, f, c === "ES" ? "NIF completo" : CONTROL_IVA[c] ? "Formato y dígito de control" : "Formato"]);

const HOY = "2026-12-23";

module.exports = [
  {
    archivo: "index.html",
    tipo: "auto",
    menu: "Inicio",
    actualizado: HOY,
    titulo: "Validar DNI, NIE, CIF, IBAN y Seguridad Social",
    descripcion: "Comprueba gratis si un DNI, NIE, CIF, IBAN o número de la Seguridad Social está bien escrito. Detecta el tipo, explica el error y no envía tus datos.",
    h1: "Validar DNI, NIE, CIF, IBAN y otros documentos españoles",
    entradilla: "Escribe o pega el número. Detectamos qué es, te decimos si está bien y, si no, qué falla.",
    etiqueta: "Documento o cuenta",
    placeholder: "DNI, NIE, CIF, IBAN, NUSS…",
    ejemplos: [["DNI", "12345678Z"], ["CIF", "B12345674"], ["IBAN", "ES91 2100 0418 4502 0005 1332"], ["Seguridad Social", "28/12345678/40"]],
    loteAyuda: "Pega una columna de Excel o una lista mezclada, un valor por línea. Cada uno se detecta y comprueba por separado.",
    contenido: `
<h2>Una herramienta para cada documento</h2>
{{TARJETAS}}
<h2>Qué se comprueba</h2>
<p>Estos números llevan una letra o unas cifras de control que se calculan a partir del resto. Si te equivocas en una cifra, el control casi siempre deja de cuadrar, y así se detecta el error antes de que devuelvan una transferencia, rechacen un alta o haya que rectificar una factura.</p>
${tabla(["Documento", "Longitud", "Control"], [
  ["DNI", "8 cifras y 1 letra", "La letra final"],
  ["NIE", "X, Y o Z, 7 cifras y 1 letra", "La letra final"],
  ["NIF de empresa (CIF)", "1 letra, 7 cifras y 1 carácter", "El último carácter"],
  ["IBAN español", "ES y 22 cifras", "Las 2 cifras tras ES y otras 2 dentro de la cuenta"],
  ["Nº de la Seguridad Social", "12 cifras", "Las 2 últimas"],
  ["Cuenta de cotización", "11 cifras", "Las 2 últimas"],
  ["Referencia catastral", "20 caracteres", "Las 2 últimas letras"],
])}
<h2>Si tienes una lista</h2>
<p>Copia la columna de tu hoja de cálculo y pégala en «Comprobar una lista». Puedes quedarte solo con los valores por revisar, ver cuáles están repetidos y llevarte el resultado a Excel, copiándolo o en CSV. Si pegas varias columnas a la vez, se usa la celda que contiene el documento.</p>`,
    faq: [
      ["¿Que un número sea correcto significa que existe?", "No. Significa que está bien construido. Ninguna herramienta pública puede decirte si un DNI, una cuenta o un número de afiliación existen de verdad ni de quién son."],
      ["¿Se envía o se guarda lo que escribo?", "No. Los cálculos se hacen en tu propio navegador. Puedes comprobarlo: abre la página, desconecta internet y verás que sigue funcionando."],
      ["¿Qué pasa si no sé qué tipo de número tengo?", "Escríbelo en esta página. El tipo se reconoce por la longitud y por las letras que lleva."],
    ],
  },
  {
    archivo: "validar-dni-nie.html",
    tipo: "dni",
    menu: "DNI y NIE",
    actualizado: HOY,
    tarjeta: ["DNI y NIE", "Comprueba la letra o calcúlala a partir del número."],
    relacionadas: ["validar-cif.html", "validar-numero-seguridad-social.html", "validar-nif-iva-intracomunitario.html"],
    titulo: "Validar NIE y DNI: comprobar y calcular la letra",
    descripcion: "Comprueba si un NIE o un DNI es correcto, o escribe solo el número y te damos la letra. Con la tabla oficial y el cálculo explicado paso a paso.",
    h1: "Validar un DNI o un NIE y calcular su letra",
    entradilla: "Escribe el número completo para comprobarlo, o sin la letra final para saber cuál es.",
    etiqueta: "DNI o NIE",
    placeholder: "12345678Z o X1234567L",
    ejemplos: [["DNI", "12345678Z"], ["NIE", "X1234567L"], ["Sin letra", "12345678"], ["Con error", "12345687Z"]],
    loteAyuda: "Un DNI o NIE por línea, con o sin puntos y guiones. Si alguno no tiene letra, te la damos.",
    contenido: `
<h2>Cómo saber si un NIE es válido</h2>
<p>El NIE es el número de identidad de las personas extranjeras en España. Tiene 9 caracteres: una <strong>X, Y o Z</strong>, <strong>7 cifras</strong> y una <strong>letra de control</strong>. Para comprobarlo:</p>
<ol>
<li>Cambia la letra inicial por un número: X = 0, Y = 1, Z = 2.</li>
<li>Divide el número de 8 cifras que queda entre 23 y quédate con el resto.</li>
<li>Busca ese resto en la tabla de abajo. La letra tiene que ser la del final del NIE.</li>
</ol>
<p>Por ejemplo, <code>X1234567</code> se convierte en 01234567. Entre 23 da de resto 19, que corresponde a la L: el NIE completo es <code>X1234567L</code>.</p>
<p>Algunos NIE antiguos aparecen con un cero de más, como <code>X-01234567-L</code>. Ese primer cero se quita; si lo escribes, lo quitamos nosotros.</p>
<h2>Cómo se calcula la letra del DNI</h2>
<p>Es la misma cuenta sin el primer paso: se divide el número entre 23 y el resto indica la letra. 12345678 entre 23 da de resto 14, así que la letra es la Z.</p>
${tabla(repetir(["Resto", "Letra"], 4), enColumnas(LETRAS, 4))}
<p>Las letras I, Ñ, O y U no se usan nunca. Si ves una de ellas al final de un DNI, está mal copiado.</p>
<h2>NIF que empiezan por K, L o M</h2>
<p>Hay personas que necesitan un NIF y no tienen DNI ni NIE. Hacienda les asigna uno que empieza por <strong>K</strong> (españoles menores de 14 años), <strong>L</strong> (españoles que viven en el extranjero) o <strong>M</strong> (extranjeros sin NIE). La letra final se calcula con las 7 cifras, igual que en un DNI, y también puedes comprobarlos aquí.</p>
<h2>Errores habituales</h2>
<ul>
<li><strong>Dos cifras cambiadas de orden.</strong> 12345687 en lugar de 12345678: la letra deja de cuadrar.</li>
<li><strong>Confundir el NIE con el número de soporte.</strong> El número de soporte de la tarjeta (TIE) empieza por E, y el del DNI lleva tres letras delante. Ninguno de los dos es el número de identidad.</li>
<li><strong>Una O en lugar de un cero.</strong> Es muy común en documentos escaneados. Lo detectamos y te proponemos el número arreglado.</li>
</ul>`,
    faq: [
      ["¿Puedo saber de quién es un DNI o un NIE?", "No. Aquí solo se comprueba que la letra encaja con el número. Que encaje tampoco garantiza que el documento exista o esté en vigor."],
      ["Mi DNI tiene menos de 8 cifras, ¿es válido?", "Sí. Los números más antiguos son más cortos y se completan con ceros a la izquierda. Puedes escribirlo sin ellos, seguido de la letra."],
      ["¿NIE y TIE son lo mismo?", "No. El NIE es el número y la TIE es la tarjeta física en la que aparece. El NIE no cambia aunque se renueve la tarjeta."],
      ["¿Sirve para el NIF de una empresa?", "No, el de las empresas (el antiguo CIF) se calcula de otra forma. Tienes su propio validador en el menú."],
    ],
    fuentes: [["Ministerio del Interior: cálculo del dígito de control del NIF/NIE", "https://www.interior.gob.es/opencms/es/servicios-al-ciudadano/tramites-y-gestiones/dni/calculo-del-digito-de-control-del-nif-nie/"]],
  },
  {
    archivo: "validar-cif.html",
    tipo: "cif",
    menu: "CIF",
    actualizado: HOY,
    tarjeta: ["CIF o NIF de empresa", "Comprueba el control y mira qué tipo de entidad es."],
    relacionadas: ["validar-nif-iva-intracomunitario.html", "validar-codigo-cuenta-cotizacion.html", "validar-iban.html"],
    titulo: "Validar CIF: comprobar el NIF de una empresa",
    descripcion: "Comprueba si el CIF o NIF de una empresa está bien escrito, calcula su carácter de control y mira qué tipo de entidad indica su letra (SL, SA, asociación…).",
    h1: "Validar el CIF o NIF de una empresa",
    entradilla: "Escríbelo completo para comprobarlo, o sin el último carácter para calcularlo. La primera letra te dice qué tipo de entidad es.",
    etiqueta: "CIF o NIF de empresa",
    placeholder: "B12345674",
    ejemplos: [["Sociedad limitada", "B12345674"], ["Organismo público", "Q1234567D"], ["Sin control", "A1234567"], ["Con error", "B12345678"]],
    loteAyuda: "Un NIF por línea. Sirve para revisar la cartera de clientes o proveedores antes de emitir facturas.",
    contenido: `
<h2>Qué indica la primera letra</h2>
<p>El NIF de una empresa tiene 9 caracteres: una letra según el tipo de entidad, 7 cifras y un carácter de control.</p>
${tabla(["Letra", "Tipo de entidad", "Control"], [
  ["A", "Sociedad anónima", "Número"], ["B", "Sociedad de responsabilidad limitada", "Número"],
  ["C", "Sociedad colectiva", "Número o letra"], ["D", "Sociedad comanditaria", "Número o letra"],
  ["E", "Comunidad de bienes, herencia yacente y otras entidades sin personalidad jurídica", "Número"],
  ["F", "Sociedad cooperativa", "Número o letra"], ["G", "Asociación o fundación", "Número o letra"],
  ["H", "Comunidad de propietarios", "Número"], ["J", "Sociedad civil", "Número o letra"],
  ["N", "Entidad extranjera", "Letra"], ["P", "Corporación local", "Letra"], ["Q", "Organismo público", "Letra"],
  ["R", "Congregación o institución religiosa", "Letra"], ["S", "Órgano de la Administración del Estado o autonómica", "Letra"],
  ["U", "Unión temporal de empresas", "Número o letra"], ["V", "Otros tipos", "Número o letra"],
  ["W", "Establecimiento permanente de una entidad no residente", "Letra"]])}
<h2>Cómo se calcula el carácter de control</h2>
<p>Con <code>B1234567</code> como ejemplo:</p>
<ol>
<li>Suma las cifras en posición par (2ª, 4ª y 6ª): 2 + 4 + 6 = 12.</li>
<li>Multiplica por 2 las que están en posición impar (1ª, 3ª, 5ª y 7ª). Si el resultado tiene dos cifras, súmalas: 2, 6, 10 → 1 y 14 → 5. En total, 14.</li>
<li>Suma los dos resultados: 12 + 14 = 26.</li>
<li>El control es lo que falta para la decena siguiente: 30 − 26 = <strong>4</strong>. El NIF completo es <code>B12345674</code>.</li>
</ol>
<p>Cuando el control es una letra se usa esta equivalencia: 1 = A, 2 = B, 3 = C, 4 = D, 5 = E, 6 = F, 7 = G, 8 = H, 9 = I y 0 = J.</p>
<h2>Antes de emitir una factura</h2>
<p>Un NIF bien formado puede ser el de otra empresa, así que comprueba también la razón social. Hacienda permite contrastar NIF y nombre en su sede electrónica, con certificado digital o Cl@ve. Si tu cliente es de otro país de la UE, lo que necesitas es su <a href="validar-nif-iva-intracomunitario.html">NIF-IVA</a>. Y si es autónomo, su NIF es su <a href="validar-dni-nie.html">DNI o NIE</a>.</p>`,
    faq: [
      ["¿CIF y NIF son lo mismo?", "Para una empresa, sí. Desde 2008 el nombre oficial es NIF, aunque mucha gente sigue diciendo CIF. El cálculo del control no cambió."],
      ["¿Me dice si la empresa existe o está activa?", "No. Solo indica si el número está bien construido. Para saber si existe, consulta el Registro Mercantil."],
      ["¿Las dos primeras cifras indican la provincia?", "En los NIF antiguos, sí. Desde julio de 2008 las siete cifras se asignan al azar, así que ya no sirven para saber de dónde es la empresa."],
      ["¿Puede cambiar el NIF de una empresa?", "Puede cambiar si cambia su forma jurídica, porque la primera letra depende de ella. Por ejemplo, una limitada que se transforma en anónima pasa de B a A."],
    ],
    fuentes: [["Orden EHA/451/2008, que regula el NIF de las personas jurídicas (BOE)", "https://www.boe.es/buscar/act.php?id=BOE-A-2008-3580"]],
  },
  {
    archivo: "validar-iban.html",
    tipo: "iban",
    menu: "IBAN",
    actualizado: HOY,
    tarjeta: ["IBAN", "Comprueba una cuenta de cualquier país y mira de qué banco es."],
    relacionadas: ["convertir-ccc-a-iban.html", "validar-cif.html", "validar-dni-nie.html"],
    titulo: "Validar IBAN: comprobar una cuenta y su banco",
    descripcion: "Comprueba un IBAN antes de hacer una transferencia: si falta una cifra, dónde está el error y a qué banco español pertenece. Sirve para cualquier país.",
    h1: "Validar un IBAN",
    entradilla: "Pégalo con o sin espacios. En las cuentas españolas te decimos el banco y en qué parte está el error.",
    etiqueta: "IBAN",
    placeholder: "ES91 2100 0418 4502 0005 1332",
    ejemplos: [["Español", "ES91 2100 0418 4502 0005 1332"], ["Alemán", "DE89 3704 0044 0532 0130 00"], ["Con dos cifras cambiadas", "ES91 2100 0418 4502 0005 1323"]],
    loteAyuda: "Un IBAN por línea. Sirve para revisar una remesa de recibos o de pagos antes de enviarla al banco.",
    contenido: `
<h2>Partes de un IBAN español</h2>
<p>Tiene 24 caracteres. Así se reparte <code>ES91 2100 0418 4502 0005 1332</code>:</p>
${tabla(["Parte", "Ejemplo", "Qué es"], [
  ["País", "<code>ES</code>", "España"], ["Control del IBAN", "<code>91</code>", "Protege todo el número"],
  ["Entidad", "<code>2100</code>", "El banco"], ["Oficina", "<code>0418</code>", "La sucursal"],
  ["Control de la cuenta", "<code>45</code>", "El 4 protege entidad y oficina; el 5, el número de cuenta"],
  ["Número de cuenta", "<code>0200051332</code>", "10 cifras"]])}
<h2>Por qué sabemos dónde está el error</h2>
<p>Un IBAN español lleva dos controles independientes. El internacional (norma ISO 13616) dice si hay algún fallo en el conjunto: se pasan los cuatro primeros caracteres al final, las letras se cambian por números y el resultado, dividido entre 97, debe dar resto 1. Los dos dígitos internos acotan el sitio: el primero falla si el error está en el banco o la oficina, y el segundo si está en el número de cuenta.</p>
<p>También probamos a intercambiar cifras vecinas, que es el error más común al copiar a mano. Si solo un cambio hace que todo cuadre, te lo enseñamos. Compáralo siempre con el original antes de usarlo.</p>
<h2>De qué banco es la cuenta</h2>
<p>Las cuatro cifras que siguen a los dígitos de control son el código de la entidad. Estas son algunas de las más habituales:</p>
${tabla(repetir(["Código", "Entidad"], 2), enColumnas(BANCOS, 2))}
<h2>Cuántos caracteres tiene un IBAN en cada país</h2>
${tabla(repetir(["País", "Caracteres"], 2), enColumnas(PAISES_IBAN, 2))}`,
    faq: [
      ["¿Un IBAN correcto garantiza que la cuenta existe?", "No. Indica que el número está bien construido. Solo el banco puede confirmar que la cuenta está abierta y quién es el titular."],
      ["¿Es seguro escribir aquí mi IBAN?", "Sí. El cálculo se hace en tu navegador y el número no se envía a ningún sitio."],
      ["¿Qué hago si el IBAN que me han dado es incorrecto?", "Pide que te lo manden otra vez, mejor copiado desde la aplicación del banco. No corrijas los dígitos de control a mano: lo normal es que el error esté en otra cifra."],
      ["¿El BIC o SWIFT es lo mismo?", "No. El BIC identifica al banco y tiene 8 u 11 caracteres. Para transferencias en euros dentro de la zona SEPA basta con el IBAN."],
    ],
    fuentes: [["Banco de España: registro de entidades", "https://www.bde.es/"], ["SWIFT: registro de formatos de IBAN", "https://www.swift.com/standards/data-standards/iban-international-bank-account-number"]],
  },
  {
    archivo: "validar-numero-seguridad-social.html",
    tipo: "nss",
    menu: "Seguridad Social",
    actualizado: HOY,
    tarjeta: ["Número de la Seguridad Social", "Comprueba un NUSS o NAF y sus dos dígitos de control."],
    relacionadas: ["validar-codigo-cuenta-cotizacion.html", "validar-dni-nie.html", "validar-iban.html"],
    titulo: "Validar número de la Seguridad Social (NUSS o NAF)",
    descripcion: "Comprueba si un número de la Seguridad Social (NUSS o NAF) es correcto, calcula sus dígitos de control y mira en qué provincia se asignó. Gratis y al momento.",
    h1: "Validar un número de la Seguridad Social",
    entradilla: "Escribe las 12 cifras del NUSS o NAF, con o sin barras. Con solo las 10 primeras te damos los dígitos de control.",
    etiqueta: "Número de la Seguridad Social",
    placeholder: "28/12345678/40",
    numerico: true,
    ejemplos: [["Correcto", "28/12345678/40"], ["Sin control", "28 12345678"], ["Con error", "28/12345687/40"]],
    loteAyuda: "Un número por línea. Sirve para revisar los datos de los trabajadores antes de tramitar las altas.",
    contenido: `
<h2>Qué significa cada cifra</h2>
${tabla(["Parte", "Ejemplo", "Qué es"], [
  ["2 primeras cifras", "<code>28</code>", "Provincia donde se asignó el número (28 es Madrid)"],
  ["8 siguientes", "<code>12345678</code>", "Número de la persona"],
  ["2 últimas", "<code>40</code>", "Dígitos de control"]])}
<p>La provincia es la del momento en que se asignó el número. No cambia aunque te mudes o trabajes en otro sitio.</p>
<h2>Cómo comprobar un NUSS a mano</h2>
<ol>
<li>Junta la provincia y el número: 28 y 12345678 forman 2812345678.</li>
<li>Divide entre 97 y quédate con el resto. En este caso, 40.</li>
<li>Compáralo con las dos últimas cifras. Si el resto tiene una sola cifra, se pone un cero delante.</li>
</ol>
<p>Hay una excepción: si las 8 cifras centrales empiezan por cero, es decir, si el número es menor de 10.000.000, ese primer cero se quita antes de juntarlo con la provincia. Por ejemplo, 28 y 01234567 forman 281234567, cuyo resto es 42. Es el paso que muchas hojas de cálculo olvidan, y hace que números correctos parezcan erróneos.</p>
<h2>NUSS, NAF y CCC: cuál es cuál</h2>
<ul>
<li><strong>NUSS</strong> (número de usuario de la Seguridad Social): identifica a la persona desde su primer contacto con el sistema, trabaje o no.</li>
<li><strong>NAF</strong> (número de afiliación): es el nombre que recibe cuando la persona empieza a trabajar. En la práctica son las mismas 12 cifras.</li>
<li><strong>CCC</strong> (código de cuenta de cotización): es el número de la <em>empresa</em> y tiene 11 cifras. Se comprueba en el <a href="validar-codigo-cuenta-cotizacion.html">validador de cuentas de cotización</a>.</li>
</ul>
<h2>Dónde encontrar tu número</h2>
<p>Aparece en la nómina, en el contrato de trabajo y en el informe de vida laboral. También puedes consultarlo en Import@ss, el portal de la Tesorería General de la Seguridad Social. No es lo mismo que el código de la tarjeta sanitaria, que asigna cada comunidad autónoma.</p>
<h2>Códigos de provincia</h2>
${tabla(repetir(["Código", "Provincia"], 2), enColumnas(CODIGOS_PROVINCIA, 2))}`,
    faq: [
      ["¿Cuántas cifras tiene el número de la Seguridad Social?", "Doce: dos de provincia, ocho de número y dos de control. Si el tuyo tiene once, puede que falte un cero o que sea la cuenta de cotización de una empresa."],
      ["Mi número sale incorrecto, ¿qué hago?", "Compáralo cifra a cifra con el informe de vida laboral, que es la referencia más fiable. Si lo tomaste de una hoja de cálculo, mira si se perdió el cero inicial de la provincia: pasa con los códigos del 01 al 09."],
      ["¿Puedo saber de quién es un número o si está de alta?", "No. Aquí solo se comprueba que las cifras encajan. Esos datos solo los tiene la Seguridad Social."],
      ["¿El número cambia al cambiar de trabajo?", "No. Es único y para toda la vida."],
    ],
    fuentes: [["Import@ss, portal de la Tesorería General de la Seguridad Social", "https://portal.seg-social.gob.es/"]],
  },
  {
    archivo: "validar-codigo-cuenta-cotizacion.html",
    tipo: "cotizacion",
    menu: "Cuenta de cotización",
    actualizado: HOY,
    tarjeta: ["Código de cuenta de cotización", "Comprueba el CCC de una empresa en la Seguridad Social."],
    relacionadas: ["validar-numero-seguridad-social.html", "validar-cif.html", "convertir-ccc-a-iban.html"],
    titulo: "Validar CCC de empresa: código cuenta de cotización",
    descripcion: "Comprueba si el código de cuenta de cotización (CCC) de una empresa en la Seguridad Social es correcto y calcula sus dos dígitos de control.",
    h1: "Validar un código de cuenta de cotización (CCC)",
    entradilla: "Es el número de la empresa en la Seguridad Social. Escribe sus 11 cifras, o las 15 si lleva delante el régimen.",
    etiqueta: "Código de cuenta de cotización",
    placeholder: "28/1234567/42",
    numerico: true,
    ejemplos: [["Correcto", "28/1234567/42"], ["Con régimen", "0111 28 1234567 42"], ["Sin control", "28 1234567"], ["Con error", "28/1234576/42"]],
    loteAyuda: "Un código por línea, con o sin el régimen delante.",
    contenido: `
<h2>Dos números distintos que se abrevian CCC</h2>
${tabla(["", "Cuenta de cotización", "Cuenta bancaria"], [
  ["Nombre completo", "Código de cuenta de cotización", "Código cuenta cliente"],
  ["Qué identifica", "A una empresa ante la Seguridad Social", "Una cuenta en un banco español"],
  ["Cifras", "11", "20"],
  ["Dónde se comprueba", "En esta página", `<a href="convertir-ccc-a-iban.html">Validar CCC bancario</a>`]])}
<h2>Cómo está formado</h2>
<p>En <code>28/1234567/42</code>, el 28 es la provincia (Madrid), 1234567 es el número de la cuenta y 42 son los dígitos de control. A veces se escribe con cuatro cifras más delante, que indican el régimen: <code>0111</code> es el Régimen General.</p>
<h2>Cómo se calculan los dígitos de control</h2>
<p>Se juntan la provincia y el número y se divide entre 97. El resto, con dos cifras, es el control: 281234567 entre 97 da de resto <strong>42</strong>. Es la misma operación que en el <a href="validar-numero-seguridad-social.html">número de afiliación</a> de los trabajadores, que tiene una cifra más.</p>
<h2>Quién lo tiene y dónde aparece</h2>
<p>Lo asigna la Tesorería General de la Seguridad Social cuando una empresa o un autónomo va a contratar a su primer trabajador. Una misma empresa puede tener varios: necesita uno en cada provincia donde tiene trabajadores. Lo encontrarás en las nóminas, junto a los datos de la empresa, en los contratos y en los recibos de liquidación de cotizaciones.</p>`,
    faq: [
      ["¿Un autónomo tiene código de cuenta de cotización?", "Solo si contrata a alguien. Para sus propias cuotas usa su número de afiliación, de 12 cifras."],
      ["¿Es lo mismo que el CIF?", "No. El CIF o NIF identifica a la empresa ante Hacienda y es único. La cuenta de cotización es de la Seguridad Social y puede haber varias por empresa."],
      ["¿Puedo saber de qué empresa es un código?", "No. Aquí solo se comprueba que está bien escrito."],
    ],
    fuentes: [["Seguridad Social: información para empresarios", "https://www.seg-social.es/"]],
  },
  {
    archivo: "convertir-ccc-a-iban.html",
    tipo: "ccc",
    menu: "CCC a IBAN",
    actualizado: HOY,
    tarjeta: ["CCC bancario a IBAN", "Comprueba una cuenta de 20 cifras y conviértela en IBAN."],
    relacionadas: ["validar-iban.html", "validar-codigo-cuenta-cotizacion.html", "validar-cif.html"],
    titulo: "Validar CCC bancario y convertirlo a IBAN",
    descripcion: "Comprueba una cuenta bancaria de 20 cifras (CCC) y conviértela en IBAN. Si hay un error, te decimos si está en la oficina o en el número de cuenta.",
    h1: "Validar un CCC bancario y convertirlo a IBAN",
    entradilla: "Escribe las 20 cifras de la cuenta. Si están bien, te damos el IBAN listo para copiar.",
    etiqueta: "Cuenta de 20 cifras",
    placeholder: "2100 0418 45 0200051332",
    numerico: true,
    ejemplos: [["Correcta", "2100 0418 45 0200051332"], ["Con error", "2100 0418 45 0200051333"]],
    loteAyuda: "Una cuenta por línea: convierte de una vez la columna de cuentas antiguas. El IBAN sale en la columna «normalizado» del CSV.",
    contenido: `
<h2>Comprobar los dígitos de control de un CCC</h2>
<p>El código cuenta cliente es el número de cuenta que se usaba en España antes del IBAN: 4 cifras de la entidad, 4 de la oficina, 2 de control y 10 de la cuenta. Cada dígito de control protege una mitad:</p>
<ol>
<li>El primero se calcula con <code>00</code>, la entidad y la oficina. El segundo, con las 10 cifras de la cuenta.</li>
<li>En ambos casos, cada cifra se multiplica por su peso: 1, 2, 4, 8, 5, 10, 9, 7, 3 y 6.</li>
<li>Se suma todo, se divide entre 11 y se resta el resto de 11. Si sale 11, el dígito es 0; si sale 10, es 1.</li>
</ol>
<p>En <code>2100 0418 45 0200051332</code>, la entidad y la oficina suman 95. 95 entre 11 da de resto 7, y 11 − 7 = <strong>4</strong>, el primer dígito de control.</p>
<h2>Pasar de CCC a IBAN</h2>
<p>El IBAN español es la misma cuenta con <code>ES</code> y dos cifras delante. Para calcularlas se escribe la cuenta seguida de <code>ES00</code>, se cambia la E por 14 y la S por 28, se divide entre 97 y se resta el resto de 98. Para la cuenta del ejemplo sale 91: <code>ES91 2100 0418 4502 0005 1332</code>.</p>
<p>La conversión no corrige errores: si la cuenta tiene una cifra mal, saldría un IBAN que parece bueno pero no lleva a ningún sitio. Por eso no lo calculamos hasta que los dígitos de control cuadran.</p>
<h2>¿Buscabas el CCC de una empresa?</h2>
<p>CCC también es el código de cuenta de cotización, el número de 11 cifras de una empresa en la Seguridad Social. Se comprueba en el <a href="validar-codigo-cuenta-cotizacion.html">validador de cuentas de cotización</a>.</p>`,
    faq: [
      ["¿Todavía sirve el número de cuenta de 20 cifras?", "Desde 2014, las transferencias y los recibos domiciliados usan el IBAN. El CCC sigue estando dentro: son las 20 últimas cifras."],
      ["Mi banco ya no existe, ¿sirve la conversión?", "El IBAN saldrá bien calculado, pero tras una fusión el banco puede haber cambiado las cuentas. Pide el número actual a la entidad que la absorbió."],
      ["¿Y si la cuenta no es española?", "Entonces no tiene CCC. Usa directamente su IBAN, que puedes comprobar en el validador de IBAN."],
    ],
    fuentes: [["Banco de España: portal del Cliente Bancario", "https://clientebancario.bde.es/"]],
  },
  {
    archivo: "validar-referencia-catastral.html",
    tipo: "catastro",
    menu: "Catastro",
    actualizado: HOY,
    tarjeta: ["Referencia catastral", "Comprueba las letras de control y separa sus partes."],
    relacionadas: ["validar-dni-nie.html", "validar-cif.html", "validar-iban.html"],
    titulo: "Validar referencia catastral urbana o rústica",
    descripcion: "Comprueba una referencia catastral de 20 caracteres, urbana o rústica: letras de control, parcela, polígono, municipio y cargo. Con el cálculo explicado.",
    h1: "Validar una referencia catastral",
    entradilla: "Escribe sus 20 caracteres. Comprobamos las dos letras finales y te decimos qué significa cada parte.",
    etiqueta: "Referencia catastral",
    placeholder: "9872023VH5797S0001WX",
    ejemplos: [["Urbana", "9872023VH5797S0001WX"], ["Rústica", "13077A018000390000MS"], ["Solo la parcela", "9872023VH5797S"], ["Con error", "9872032VH5797S0001WX"]],
    loteAyuda: "Una referencia por línea. Sirve para revisar una cartera de inmuebles antes de preparar contratos o declaraciones.",
    contenido: `
<h2>Partes de una referencia urbana</h2>
<p>Los pisos, locales y casas en suelo urbano llevan referencias como <code>9872023 VH5797S 0001 WX</code>:</p>
${tabla(["Caracteres", "Ejemplo", "Qué indica"], [
  ["1 a 7", "<code>9872023</code>", "La finca o parcela"], ["8 a 14", "<code>VH5797S</code>", "La hoja del plano donde está"],
  ["15 a 18", "<code>0001</code>", "El inmueble dentro de la finca (cargo): cada piso o garaje tiene el suyo"],
  ["19 y 20", "<code>WX</code>", "Las letras de control"]])}
<h2>Partes de una referencia rústica</h2>
<p>En las fincas rústicas los 14 primeros caracteres describen la ubicación. En <code>13077A018000390000MS</code>:</p>
${tabla(["Caracteres", "Ejemplo", "Qué indica"], [
  ["1 y 2", "<code>13</code>", "Provincia (Ciudad Real)"], ["3 a 5", "<code>077</code>", "Municipio, con el código del Catastro"],
  ["6", "<code>A</code>", "Sector o zona de concentración parcelaria"], ["7 a 9", "<code>018</code>", "Polígono"],
  ["10 a 14", "<code>00039</code>", "Parcela"], ["15 a 18", "<code>0000</code>", "Inmueble dentro de la parcela"],
  ["19 y 20", "<code>MS</code>", "Las letras de control"]])}
<p>Así puedes sacar el polígono y la parcela de una finca sin buscarlos en la escritura: escribe la referencia y te los separamos.</p>
<h2>Cómo se calculan las letras de control</h2>
<ol>
<li>La primera letra se calcula con los caracteres 1 a 7 y los 4 del cargo. La segunda, con los caracteres 8 a 14 y el mismo cargo.</li>
<li>Cada carácter se multiplica por su peso: 13, 15, 12, 5, 4, 17, 9, 21, 3, 7 y 1. Las letras valen lo que su posición en el alfabeto, con la Ñ incluida.</li>
<li>Se suma y se divide entre 23. El resto señala una letra de la serie <code>MQWERTYUIOPASDFGHJKLBZX</code>, empezando a contar en cero.</li>
</ol>
<p>Como cada letra protege una mitad, saber cuál falla ayuda a encontrar la errata. Si fallan las dos, mira primero el cargo.</p>
<h2>Dónde encontrar la referencia</h2>
<p>Está en el recibo del IBI, en la escritura y en la Sede Electrónica del Catastro, donde puedes buscar por dirección o, en rústica, por polígono y parcela.</p>`,
    faq: [
      ["Mi referencia tiene 14 caracteres, ¿está incompleta?", "Identifica la parcela entera, no un inmueble. Para un piso, un local o una finca concreta faltan los 4 caracteres del cargo y las 2 letras de control."],
      ["¿Una referencia correcta significa que el inmueble existe?", "No. Significa que las letras de control encajan. Los datos del inmueble se consultan en la Sede Electrónica del Catastro."],
      ["¿El garaje y el trastero tienen su propia referencia?", "Si están registrados como inmuebles independientes, sí: comparten los 14 primeros caracteres con la vivienda y cambia el cargo. Si son un anejo del piso, van con la misma referencia."],
    ],
    fuentes: [["Dirección General del Catastro: la referencia catastral", "https://www.catastro.hacienda.gob.es/es-ES/referencia_catastral.html"], ["Sede Electrónica del Catastro", "https://www.sedecatastro.gob.es/"]],
  },
  {
    archivo: "validar-nif-iva-intracomunitario.html",
    tipo: "nifiva",
    menu: "NIF-IVA",
    actualizado: HOY,
    tarjeta: ["NIF-IVA intracomunitario", "Comprueba el VAT de un cliente de otro país de la UE."],
    relacionadas: ["validar-cif.html", "validar-dni-nie.html", "validar-iban.html"],
    titulo: "Validar NIF-IVA intracomunitario (VAT europeo)",
    descripcion: "Comprueba el formato del NIF-IVA o VAT number de los 27 países de la UE, con una tabla por país, y qué hacer antes de facturar sin IVA.",
    h1: "Validar un NIF-IVA intracomunitario",
    entradilla: "Escribe el número con las dos letras del país delante. Es el primer filtro antes de confirmarlo en VIES.",
    etiqueta: "NIF-IVA o VAT number",
    placeholder: "ESB12345674 o PT501964843",
    ejemplos: [["Español", "ESB12345674"], ["Portugués", "PT501964843"], ["Francés", "FR40303265045"], ["Con error", "PT501964834"]],
    loteAyuda: "Un número por línea. Sirve para limpiar la lista de clientes europeos antes de pasarla por VIES.",
    contenido: `
<h2>Formato del NIF-IVA en cada país</h2>
<p>El número empieza por las dos letras del país. Grecia usa <code>EL</code> en lugar de GR, e Irlanda del Norte usa <code>XI</code> para las operaciones con bienes.</p>
${tabla(["País", "Prefijo", "Detrás del prefijo", "Qué comprobamos"], PAISES_IVA)}
<h2>Antes de facturar sin IVA</h2>
<ol>
<li><strong>Comprueba aquí el número.</strong> Descarta erratas y prefijos equivocados, de uno en uno o en lista.</li>
<li><strong>Confírmalo en VIES</strong>, el sistema de la Comisión Europea. Es el único que dice si está dado de alta como operador intracomunitario.</li>
<li><strong>Guarda el resultado de VIES con su fecha.</strong> Te servirá para justificar por qué no cobraste el IVA.</li>
</ol>
<p>Tu empresa también tiene que estar en el registro. En España se llama ROI (registro de operadores intracomunitarios) y el alta se pide con el modelo 036.</p>
<h2>Si VIES dice que no es válido</h2>
<p>Un número con el formato correcto puede no constar en VIES. Lo habitual es que la empresa no se haya dado de alta en el registro de su país, que el alta sea muy reciente o que la hayan dado de baja. Pide a tu cliente que lo aclare antes de emitir la factura sin IVA.</p>`,
    faq: [
      ["¿Qué diferencia hay entre el NIF y el NIF-IVA?", "En España el número es el mismo con ES delante. Pero tener NIF no basta: hay que estar dado de alta en el ROI para usarlo como NIF-IVA."],
      ["¿Por qué no consultáis VIES directamente?", "Porque habría que enviar el número a un servidor. Aquí todo se calcula en tu navegador, y la consulta oficial la haces tú en la web de la Comisión Europea."],
      ["¿Sirven los números del Reino Unido?", "No. Desde 2021 los números que empiezan por GB no valen para operaciones intracomunitarias. Solo se mantiene Irlanda del Norte, con XI y para bienes."],
    ],
    fuentes: [["VIES, Comisión Europea", "https://ec.europa.eu/taxation_customs/vies/"]],
  },
  {
    archivo: "privacidad.html",
    menu: null,
    actualizado: HOY,
    fueraDelSitemap: true,
    titulo: "Privacidad y cookies",
    descripcion: "Qué datos trata ValidaYa: lo que escribes en las herramientas no sale de tu navegador, y la medición de visitas no usa cookies.",
    h1: "Privacidad y cookies",
    soloContenido: true,
    contenido: null,   // lo compone build.js según lo que esté activado en SITIO
  },
];
