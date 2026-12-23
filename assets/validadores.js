/*
 * Validadores de documentos españoles. Todo se ejecuta en el navegador: no se envía nada.
 *
 * Cada validador devuelve:
 *   estado       "valido" | "invalido" | "incompleto" (aún faltan caracteres) | "calculado" (solo faltaba el control)
 *   valido       true solo si estado === "valido"
 *   tipo         qué documento es (null si el formato no se reconoce)
 *   normalizado  el valor limpio y agrupado como se suele escribir
 *   mensaje      el resultado en una frase
 *   sugerencia   valor con el control correcto, si se puede calcular
 *   pista        posible causa del error, si se reconoce
 *   partes       [[nombre, valor]…]     datos  [[nombre, valor]…]     pasos  [frase…]
 */
(function (global) {
  "use strict";

  /* Quita espacios (también los invisibles que arrastran Excel, Word o un PDF) y separadores. */
  function limpiar(s) {
    return String(s == null ? "" : s).toUpperCase()
      .replace(/[\s\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, "")
      .replace(/[-\u2010-\u2015\u2212.\/_,;:'"’]/g, "");
  }

  function resultado(estado, tipo, normalizado, mensaje, extra) {
    return Object.assign({ estado, valido: estado === "valido", tipo, normalizado, mensaje }, extra || {});
  }
  const cuantos = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);
  const dos = (n) => String(n).padStart(2, "0");
  const miles = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
  function agrupar(s) { return s.replace(/(.{4})/g, "$1 ").trim(); }

  /* Letras tecleadas donde va una cifra: O por 0, I o L por 1. Devuelve el valor arreglado o null. */
  function arreglarLetras(v, desde, hasta) {
    const fin = hasta < 0 ? v.length + hasta : hasta;
    const medio = v.slice(desde, fin);
    const nuevo = medio.replace(/O/g, "0").replace(/[IL]/g, "1");
    return nuevo !== medio && /^\d+$/.test(nuevo) ? v.slice(0, desde) + nuevo + v.slice(fin) : null;
  }
  const PISTA_LETRAS = "Hay una letra (O, I o L) donde debería ir una cifra (0 o 1).";

  /* Si intercambiar dos cifras vecinas hace que todo cuadre, casi seguro que ese es el error. */
  function pistaIntercambio(v, desde, esValido) {
    const encontrados = [];
    for (let i = desde; i < v.length - 1; i++) {
      if (v[i] === v[i + 1] || !/\d\d/.test(v.slice(i, i + 2))) continue;
      const w = v.slice(0, i) + v[i + 1] + v[i] + v.slice(i + 2);
      if (esValido(w)) encontrados.push(w);
    }
    return encontrados.length === 1 ? encontrados[0] : null;
  }

  /* ---------- DNI / NIE / NIF especiales (K, L, M) ---------- */
  const LETRAS_DNI = "TRWAGMYFPDXBNJZSQVHLCKE";
  const NIF_ESPECIAL = {
    K: "español menor de 14 años sin DNI",
    L: "español residente en el extranjero sin DNI",
    M: "extranjero sin NIE",
  };

  function validarDniNie(entrada) {
    let v = limpiar(entrada);
    if (/^X0\d{7}[A-Z]?$/.test(v)) v = "X" + v.slice(2);     // NIE antiguo con un cero de más
    let m, tipo, inicial = "", cifras, letra;

    if ((m = v.match(/^(\d{1,8})([A-Z]?)$/))) {
      if (!m[2] && m[1].length < 8) {
        const n = m[1].padStart(8, "0");
        return resultado("incompleto", "DNI", v,
          "Llevas " + cuantos(m[1].length, "cifra", "cifras") + " de 8.",
          { pista: "Si tu DNI es antiguo y no tiene más cifras, se completa con ceros: sería " + n + LETRAS_DNI[parseInt(n, 10) % 23] + "." });
      }
      tipo = "DNI"; cifras = m[1].padStart(8, "0"); letra = m[2];
    } else if ((m = v.match(/^([XYZ])(\d{7})([A-Z]?)$/))) {
      tipo = "NIE"; inicial = m[1]; cifras = m[2]; letra = m[3];
    } else if ((m = v.match(/^([KLM])(\d{7})([A-Z]?)$/))) {
      tipo = "NIF especial (" + m[1] + ")"; inicial = m[1]; cifras = m[2]; letra = m[3];
    } else {
      const arreglado = arreglarLetras(v, /^[XYZKLM]/.test(v) ? 1 : 0, -1);
      if (arreglado && validarDniNie(arreglado).valido) {
        return resultado("invalido", null, v, "Tiene una letra donde debería haber una cifra.",
          { pista: PISTA_LETRAS, sugerencia: arreglado });
      }
      if (/^[XYZKLM]\d{0,6}$/.test(v)) {
        return resultado("incompleto", /^[XYZ]/.test(v) ? "NIE" : "NIF especial", v,
          "Llevas " + cuantos(v.length - 1, "cifra", "cifras") + " de 7 después de la " + v[0] + ".");
      }
      let motivo = "";
      if ((m = v.match(/^(\d+)[A-Z]?$/)) && m[1].length > 8) motivo = "Tiene " + m[1].length + " cifras y un DNI tiene 8. ";
      else if ((m = v.match(/^[XYZ](\d+)[A-Z]?$/))) motivo = "Tiene " + cuantos(m[1].length, "cifra", "cifras") + " y un NIE lleva 7 después de la letra inicial. ";
      return resultado("invalido", null, v,
        motivo + "Un DNI son 8 cifras y una letra; un NIE empieza por X, Y o Z, sigue con 7 cifras y acaba en letra.");
    }

    const base = tipo === "NIE" ? "XYZ".indexOf(inicial) + cifras : cifras;
    const resto = parseInt(base, 10) % 23;
    const esperada = LETRAS_DNI[resto];
    const correcto = inicial + cifras + esperada;
    const extra = { pasos: [], datos: [] };
    if (tipo === "NIE") extra.pasos.push("La " + inicial + " inicial se cambia por un " + "XYZ".indexOf(inicial) + ": queda " + base + ".");
    extra.pasos.push(parseInt(base, 10) + " dividido entre 23 da de resto " + resto + ".");
    extra.pasos.push("En la tabla oficial, al resto " + resto + " le corresponde la letra " + esperada + ".");
    if (NIF_ESPECIAL[inicial]) extra.datos.push(["Corresponde a", NIF_ESPECIAL[inicial]]);

    if (!letra) {
      return resultado("calculado", tipo, inicial + cifras, "La letra es la " + esperada + ".",
        Object.assign(extra, { sugerencia: correcto }));
    }
    if (letra === esperada) return resultado("valido", tipo, correcto, tipo + " correcto.", extra);
    if ("IÑOU".includes(letra)) extra.pista = "La letra " + letra + " no se usa nunca en un DNI ni en un NIE.";
    else extra.pista = "Si estás seguro de la letra " + letra + ", el error está en alguna cifra: revísalas.";
    return resultado("invalido", tipo, inicial + cifras + letra,
      "La letra no corresponde a ese número: sería la " + esperada + ", no la " + letra + ".",
      Object.assign(extra, { sugerencia: correcto }));
  }

  /* ---------- CIF / NIF de personas jurídicas ---------- */
  // Claves de los artículos 3 a 5 de la Orden EHA/451/2008 (modificada por la HAP/5/2016).
  const TIPOS_CIF = {
    A: "Sociedad anónima", B: "Sociedad de responsabilidad limitada", C: "Sociedad colectiva",
    D: "Sociedad comanditaria", E: "Comunidad de bienes, herencia yacente u otra entidad sin personalidad jurídica",
    F: "Sociedad cooperativa", G: "Asociación o fundación", H: "Comunidad de propietarios", J: "Sociedad civil",
    N: "Entidad extranjera", P: "Corporación local", Q: "Organismo público",
    R: "Congregación o institución religiosa", S: "Órgano de la Administración del Estado o autonómica",
    U: "Unión temporal de empresas", V: "Otro tipo de entidad", W: "Establecimiento permanente de entidad no residente"
  };
  const LETRAS_CONTROL_CIF = "JABCDEFGHI";

  function validarCif(entrada) {
    const v = limpiar(entrada);
    const m = v.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J]?)$/);
    if (!m) {
      const arreglado = arreglarLetras(v, 1, -1);
      if (arreglado && validarCif(arreglado).valido) {
        return resultado("invalido", null, v, "Tiene una letra donde debería haber una cifra.",
          { pista: PISTA_LETRAS, sugerencia: arreglado });
      }
      if (/^[ABCDEFGHJNPQRSUVW]\d{0,6}$/.test(v)) {
        return resultado("incompleto", "CIF · " + TIPOS_CIF[v[0]], v,
          "Llevas " + cuantos(v.length - 1, "cifra", "cifras") + " de 7 después de la " + v[0] + ".");
      }
      let motivo = "";
      if (/^[IKLMOTXYZÑ]\d/.test(v)) motivo = "Ningún NIF de empresa empieza por " + v[0] + ". ";
      else if (/^\d/.test(v)) motivo = "Falta la letra inicial. ";
      else if (v.length !== 9) motivo = "Tiene " + cuantos(v.length, "carácter", "caracteres") + " y debería tener 9. ";
      return resultado("invalido", null, v,
        motivo + "El NIF de una empresa es una letra (A, B, G…), 7 cifras y un carácter de control.");
    }
    const [, letraTipo, cifras, control] = m;

    let pares = 0, impares = 0;
    const dobles = [];
    for (let i = 0; i < 7; i++) {
      const d = parseInt(cifras[i], 10);
      if (i % 2 === 0) {           // posiciones impares (1ª, 3ª, 5ª, 7ª): se duplican
        const x = d * 2, s = Math.floor(x / 10) + (x % 10);
        impares += s; dobles.push(s);
      } else pares += d;           // posiciones pares: se suman tal cual
    }
    const suma = pares + impares;
    const digito = (10 - (suma % 10)) % 10;
    const letra = LETRAS_CONTROL_CIF[digito];

    let admitidos;
    // Los antiguos números de no residentes (00…) llevan letra; desde 2008 las cifras son aleatorias y pueden empezar por 00.
    if ("PQRSNW".includes(letraTipo)) admitidos = [letra];
    else if (cifras.startsWith("00")) admitidos = [String(digito), letra];
    else if ("ABEH".includes(letraTipo)) admitidos = [String(digito)];
    else admitidos = [String(digito), letra];

    const tipo = "CIF · " + TIPOS_CIF[letraTipo];
    const extra = {
      sugerencia: letraTipo + cifras + admitidos[0],
      pasos: [
        "Cifras en posición par: " + [1, 3, 5].map((i) => cifras[i]).join(" + ") + " = " + pares + ".",
        "Cifras en posición impar, duplicadas y sumando sus dígitos: " + dobles.join(" + ") + " = " + impares + ".",
        "Total: " + suma + ". Lo que falta hasta la decena siguiente es " + digito + ", que como letra es la " + letra + ".",
      ],
    };
    if (!control) {
      return resultado("calculado", tipo, v, "El carácter de control es " + admitidos.join(" o ") + ".", extra);
    }
    if (admitidos.includes(control)) {
      delete extra.sugerencia;
      return resultado("valido", tipo, v, "NIF de empresa correcto.", extra);
    }
    if (control === letra || control === String(digito)) {
      extra.pista = "El cálculo cuadra, pero este tipo de entidad lleva el control en forma de " + (/\d/.test(control) ? "letra" : "número") + ".";
    } else extra.pista = "Si has copiado bien el último carácter, el error está en alguna de las 7 cifras.";
    return resultado("invalido", tipo, v,
      "El carácter de control no corresponde: debería ser " + admitidos.join(" o ") + ", no " + control + ".", extra);
  }

  /* ---------- IBAN (cualquier país) + cuenta española ---------- */
  // Longitudes del registro de IBAN de SWIFT (ISO 13616).
  const LONGITUD_IBAN = {
    AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BI: 27, BR: 29, BY: 28, CH: 21,
    CR: 22, CY: 28, CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FK: 18, FO: 18,
    FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HN: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23,
    IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, LY: 25, MC: 27,
    MD: 24, ME: 22, MK: 19, MN: 20, MR: 27, MT: 31, MU: 30, NI: 28, NL: 18, NO: 15, OM: 23, PK: 24, PL: 28,
    PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, RU: 33, SA: 24, SC: 31, SD: 18, SE: 24, SI: 19, SK: 24, SM: 27,
    SO: 23, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20, YE: 30
  };
  // Código de entidad del Banco de España → nombre comercial (las más habituales).
  const ENTIDADES = {
    "0019": "Deutsche Bank", "0049": "Banco Santander", "0061": "Banca March", "0073": "Openbank",
    "0075": "Banco Popular, hoy Banco Santander", "0078": "Banca Pueyo", "0081": "Banco Sabadell", "0128": "Bankinter",
    "0182": "BBVA", "0186": "Banco Mediolanum", "0234": "Banco Caminos", "0237": "Cajasur",
    "0487": "BMN, hoy CaixaBank", "1465": "ING", "1491": "Triodos Bank", "1544": "Andbank", "1563": "N26",
    "1576": "bunq", "1583": "Revolut", "2038": "Bankia, hoy CaixaBank", "2045": "Caixa Ontinyent",
    "2048": "Liberbank, hoy Unicaja", "2056": "Colonya", "2080": "ABANCA", "2085": "Ibercaja", "2095": "Kutxabank",
    "2100": "CaixaBank", "2103": "Unicaja", "3025": "Caixa d'Enginyers", "3035": "Laboral Kutxa",
    "3058": "Cajamar", "3183": "Arquia Banca"
  };
  let nombresPais = null;
  try { nombresPais = new Intl.DisplayNames(["es"], { type: "region" }); } catch (e) { /* navegador antiguo */ }
  function nombrePais(codigo) {
    try { return (nombresPais && nombresPais.of(codigo)) || codigo; } catch (e) { return codigo; }
  }

  function aNumeros(s) {
    return s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  }
  function mod97(numerico) {
    let r = 0;
    for (let i = 0; i < numerico.length; i++) r = (r * 10 + (numerico.charCodeAt(i) - 48)) % 97;
    return r;
  }
  const PESOS_CCC = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
  function digitoCcc(diez) {
    let s = 0;
    for (let i = 0; i < 10; i++) s += parseInt(diez[i], 10) * PESOS_CCC[i];
    const d = 11 - (s % 11);
    return d === 11 ? 0 : d === 10 ? 1 : d;
  }
  const controlCcc = (c) => String(digitoCcc("00" + c.slice(0, 8))) + String(digitoCcc(c.slice(10)));
  const controlIban = (pais, bban) => dos(98 - mod97(aNumeros(bban + pais + "00")));
  function datosCuenta(c) {
    const extra = { partes: [["Entidad", c.slice(0, 4)], ["Oficina", c.slice(4, 8)], ["Control", c.slice(8, 10)], ["Cuenta", c.slice(10)]] };
    if (ENTIDADES[c.slice(0, 4)]) extra.datos = [["Banco", ENTIDADES[c.slice(0, 4)]]];
    return extra;
  }
  /* Dice cuál de los dos dígitos internos falla, que indica dónde está la errata. */
  function pistaCcc(dc, ok) {
    if (dc[0] !== ok[0] && dc[1] !== ok[1]) return "Fallan los dos dígitos: revisa la cuenta entera, puede que falte o sobre una cifra y el resto se haya desplazado.";
    return dc[0] !== ok[0]
      ? "Falla el primer dígito, que controla la entidad y la oficina: el error está en las 8 primeras cifras de la cuenta."
      : "Falla el segundo dígito, que controla el número de cuenta: el error está en las 10 últimas cifras.";
  }
  const ibanEsCorrecto = (v) => controlCcc(v.slice(4)) === v.slice(12, 14) && mod97(aNumeros(v.slice(4) + v.slice(0, 4))) === 1;

  function validarIban(entrada) {
    let v = limpiar(entrada);
    if (v.startsWith("IBAN")) v = v.slice(4);
    if (v === "" || /^[A-Z]$/.test(v)) return resultado("incompleto", "IBAN", v, "Empieza por el código del país, por ejemplo ES.");
    const pais = v.slice(0, 2);
    const longitud = LONGITUD_IBAN[pais];

    if (/^\d+$/.test(v)) {
      if (v.length === 20) {
        const r = convertirCcc(v);
        return r.valido
          ? resultado("calculado", "CCC → IBAN", v, "Es una cuenta antigua de 20 cifras (CCC). Su IBAN es " + r.normalizado + ".",
            { sugerencia: r.normalizado, partes: r.partes, datos: r.datos })
          : r;
      }
      return resultado(v.length < 20 ? "incompleto" : "invalido", null, v,
        "Falta el código del país. Un IBAN español empieza por ES y tiene 22 cifras detrás; llevas " + v.length + ".");
    }
    if (!/^[A-Z]{2}[A-Z0-9]*$/.test(v)) {
      return resultado("invalido", null, v, "Un IBAN empieza por dos letras del país (ES, PT, FR…) y solo lleva letras sin tilde y números.");
    }
    if (!longitud) {
      return resultado("invalido", null, v, "«" + pais + "» no es un país que use IBAN. Las cuentas españolas empiezan por ES.");
    }
    const tipo = "IBAN de " + nombrePais(pais);
    if (pais === "ES" && !/^\d*$/.test(v.slice(2))) {
      const arreglado = arreglarLetras(v, 2, v.length);
      return resultado("invalido", tipo, agrupar(v), "Un IBAN español solo lleva números después de «ES».",
        arreglado && arreglado.length === 24 && ibanEsCorrecto(arreglado) ? { pista: PISTA_LETRAS, sugerencia: agrupar(arreglado) } : {});
    }
    if (v.length < longitud) {
      return resultado("incompleto", tipo, agrupar(v),
        "Faltan " + cuantos(longitud - v.length, "carácter", "caracteres") + ": llevas " + v.length + " de " + longitud + ".");
    }
    if (v.length > longitud) {
      return resultado("invalido", tipo, agrupar(v),
        "Sobran " + cuantos(v.length - longitud, "carácter", "caracteres") + ": un IBAN de " + nombrePais(pais) + " tiene " + longitud + " y este tiene " + v.length + ".");
    }
    if (!/^\d{2}$/.test(v.slice(2, 4))) {
      return resultado("invalido", tipo, agrupar(v), "Después del código del país van dos cifras de control.");
    }

    const bban = v.slice(4);
    const correctos = controlIban(pais, bban);
    const okIban = mod97(aNumeros(bban + v.slice(0, 4))) === 1;
    const extra = pais === "ES" ? datosCuenta(bban) : {};
    extra.pasos = [
      "Se pasan al final los cuatro primeros caracteres: " + agrupar(bban + v.slice(0, 4)) + ".",
      "Se cambian las letras por números (A = 10, B = 11… Z = 35).",
      "El número resultante, dividido entre 97, da de resto " + mod97(aNumeros(bban + v.slice(0, 4))) + ". Tiene que dar 1.",
    ];

    if (pais === "ES") {
      const dc = bban.slice(8, 10), dcOk = controlCcc(bban);
      extra.pasos.push("Dígitos de control internos de la cuenta: tiene " + dc + " y el cálculo da " + dcOk + ".");
      if (okIban && dc === dcOk) return resultado("valido", tipo, agrupar(v), "IBAN correcto.", extra);
      const cambio = pistaIntercambio(v, 2, ibanEsCorrecto);
      if (cambio) {
        return resultado("invalido", tipo, agrupar(v), "Los dígitos de control no cuadran.",
          Object.assign(extra, { pista: "Parece que hay dos cifras cambiadas de orden. Compara con el original si es este:", sugerencia: agrupar(cambio) }));
      }
      if (dc !== dcOk) {
        return resultado("invalido", tipo, agrupar(v),
          "Los dígitos de control internos de la cuenta (" + dc + ") no cuadran: hay alguna cifra mal escrita.",
          Object.assign(extra, { pista: pistaCcc(dc, dcOk) }));
      }
      return resultado("invalido", tipo, agrupar(v),
        "La cuenta cuadra, pero los dos dígitos que siguen a «ES» no: deberían ser " + correctos + ".",
        Object.assign(extra, { sugerencia: agrupar(pais + correctos + bban) }));
    }

    if (okIban) return resultado("valido", tipo, agrupar(v), "IBAN correcto.", extra);
    extra.pista = "Hay algún carácter mal escrito. Pide el IBAN de nuevo antes de corregirlo a mano.";
    return resultado("invalido", tipo, agrupar(v), "Los dígitos de control no corresponden a esa cuenta.", extra);
  }

  /* ---------- Número de la Seguridad Social (NUSS / NAF) ---------- */
  const PROVINCIAS = ("Álava,Albacete,Alicante,Almería,Ávila,Badajoz,Illes Balears,Barcelona,Burgos,Cáceres,Cádiz,Castellón," +
    "Ciudad Real,Córdoba,A Coruña,Cuenca,Girona,Granada,Guadalajara,Gipuzkoa,Huelva,Huesca,Jaén,León,Lleida,La Rioja,Lugo," +
    "Madrid,Málaga,Murcia,Navarra,Ourense,Asturias,Palencia,Las Palmas,Pontevedra,Salamanca,Santa Cruz de Tenerife," +
    "Cantabria,Segovia,Sevilla,Soria,Tarragona,Teruel,Toledo,Valencia,Valladolid,Bizkaia,Zamora,Zaragoza,Ceuta,Melilla").split(",");
  function datosProvincia(codigo) {
    const nombre = PROVINCIAS[parseInt(codigo, 10) - 1];
    return nombre ? [["Provincia de alta", nombre]] : [];
  }
  function baseNss(prov, num) {
    return parseInt(num, 10) < 10000000 ? parseInt(prov, 10) * 10000000 + parseInt(num, 10) : parseInt(prov + num, 10);
  }
  const nssCorrecto = (v) => baseNss(v.slice(0, 2), v.slice(2, 10)) % 97 === parseInt(v.slice(10), 10);

  function validarNss(entrada) {
    const v = limpiar(entrada).replace(/^(NUSS|NAF)/, "");
    const m = v.match(/^(\d{2})(\d{8})(\d{2})?$/);
    if (!m) {
      const arreglado = v.length === 12 && arreglarLetras(v, 0, 12);
      if (arreglado && nssCorrecto(arreglado)) {
        return resultado("invalido", null, v, "Tiene una letra donde debería haber una cifra.",
          { pista: PISTA_LETRAS, sugerencia: arreglado });
      }
      if (/^\d{0,11}$/.test(v)) {
        const extra = v.length === 11 && validarCotizacion(v).valido
          ? { pista: "Con 11 cifras y ese control parece un código de cuenta de cotización, que es el número de la empresa, no el del trabajador." } : {};
        return resultado("incompleto", "Nº Seguridad Social", v, "Llevas " + cuantos(v.length, "cifra", "cifras") + " de 12.", extra);
      }
      return resultado("invalido", null, v,
        (/^\d+$/.test(v) ? "Tiene " + v.length + " cifras y debería tener 12: " : "Solo puede llevar números. Son 12 cifras: ") +
        "2 de provincia, 8 de número y 2 de control.");
    }
    const [, prov, num, control] = m;
    const base = baseNss(prov, num);
    const esperado = dos(base % 97);
    const escribir = (c) => prov + "/" + num + "/" + c;
    const extra = {
      partes: [["Provincia", prov], ["Número", num], ["Control", control || esperado]],
      datos: datosProvincia(prov),
      pasos: [
        parseInt(num, 10) < 10000000
          ? "El número central es menor de 10.000.000, así que se calcula " + parseInt(prov, 10) + " × 10.000.000 + " + miles(parseInt(num, 10)) + " = " + miles(base) + "."
          : "Se juntan la provincia y el número: " + prov + num + ".",
        "Se divide entre 97 y se toma el resto: " + esperado + ". Esos son los dos dígitos de control.",
      ],
    };
    const tipo = "Nº Seguridad Social";
    if (!control) {
      return resultado("calculado", tipo, prov + "/" + num, "Los dígitos de control son " + esperado + ".",
        Object.assign(extra, { sugerencia: escribir(esperado) }));
    }
    if (control === esperado) return resultado("valido", tipo, escribir(control), "Número de la Seguridad Social correcto.", extra);

    const cambio = pistaIntercambio(v, 0, nssCorrecto);
    if (cambio) {
      extra.pista = "Puede que haya dos cifras cambiadas de orden. Compara con el original si es este:";
      extra.sugerencia = cambio.slice(0, 2) + "/" + cambio.slice(2, 10) + "/" + cambio.slice(10);
    } else {
      extra.pista = "Si has copiado bien los dos últimos, el error está en alguna de las 10 primeras cifras.";
      extra.sugerencia = escribir(esperado);
    }
    return resultado("invalido", tipo, escribir(control),
      "Los dígitos de control no corresponden: para ese número serían " + esperado + ", no " + control + ".", extra);
  }

  /* ---------- Código de cuenta de cotización de empresa (11 cifras, o 15 con el régimen delante) ---------- */
  const REGIMENES = { "0111": "Régimen General", "0138": "Empleados de hogar", "0163": "Sistema especial agrario" };
  function validarCotizacion(entrada) {
    const v = limpiar(entrada);
    const m = v.match(/^(\d{4})?(\d{2})(\d{7})(\d{2})$/) || (/^\d{9}$/.test(v) ? [v, undefined, v.slice(0, 2), v.slice(2), ""] : null);
    if (!m) {
      if (/^\d{12}$/.test(v) && nssCorrecto(v)) {
        return resultado("invalido", null, v, "Tiene 12 cifras: es un número de afiliación de un trabajador, no una cuenta de cotización.");
      }
      if (/^\d{0,14}$/.test(v)) {
        return resultado("incompleto", "Cuenta de cotización", v,
          v.length < 11 ? "Llevas " + cuantos(v.length, "cifra", "cifras") + " de 11." : "Llevas " + v.length + " cifras: son 11, o 15 si pones delante las 4 del régimen.");
      }
      return resultado("invalido", null, v,
        (/^\d+$/.test(v) ? "Tiene " + v.length + " cifras. " : "Solo puede llevar números. ") +
        "El código de cuenta de cotización tiene 11: 2 de provincia, 7 de número y 2 de control. Con el régimen delante son 15.");
    }
    const [, regimen, prov, num, control] = m;
    const base = parseInt(prov + num, 10);
    const esperado = dos(base % 97);
    const escribir = (c) => (regimen ? regimen + " " : "") + prov + "/" + num + (c ? "/" + c : "");
    const extra = {
      partes: (regimen ? [["Régimen", regimen]] : []).concat([["Provincia", prov], ["Número", num], ["Control", control || esperado]]),
      datos: (REGIMENES[regimen] ? [["Régimen", REGIMENES[regimen]]] : [])
        .concat(PROVINCIAS[parseInt(prov, 10) - 1] ? [["Provincia", PROVINCIAS[parseInt(prov, 10) - 1]]] : []),
      pasos: ["Se juntan la provincia y el número: " + prov + num + ".",
        "Se divide entre 97 y se toma el resto: " + esperado + ". Esos son los dos dígitos de control."],
    };
    const tipo = "Cuenta de cotización";
    if (control === esperado) return resultado("valido", tipo, escribir(control), "Código de cuenta de cotización correcto.", extra);
    extra.sugerencia = escribir(esperado);
    if (!control) return resultado("calculado", tipo, escribir(""), "Los dígitos de control son " + esperado + ".", extra);
    return resultado("invalido", tipo, escribir(control),
      "Los dígitos de control no corresponden: para ese número serían " + esperado + ", no " + control + ".", extra);
  }

  /* ---------- CCC (cuenta de 20 dígitos) → IBAN ---------- */
  const cccCorrecto = (v) => controlCcc(v) === v.slice(8, 10);
  function convertirCcc(entrada) {
    let v = limpiar(entrada).replace(/^IBAN/, "");
    if (/^ES\d{22}$/.test(v)) {
      const r = validarIban(v);
      return r.valido ? resultado("valido", "IBAN", r.normalizado, "Ya es un IBAN, y es correcto. No hace falta convertirlo.",
        { partes: r.partes, datos: r.datos }) : r;
    }
    if (!/^\d{20}$/.test(v)) {
      const arreglado = v.length === 20 && arreglarLetras(v, 0, 20);
      if (arreglado && cccCorrecto(arreglado)) {
        return resultado("invalido", null, v, "Tiene una letra donde debería haber una cifra.", { pista: PISTA_LETRAS, sugerencia: arreglado });
      }
      if (/^\d{0,19}$/.test(v)) {
        const extra = v.length === 11 && validarCotizacion(v).valido
          ? { pista: "Con 11 cifras parece un código de cuenta de cotización de la Seguridad Social, que también se abrevia CCC pero no es bancario." } : {};
        return resultado("incompleto", "CCC", v, "Llevas " + cuantos(v.length, "cifra", "cifras") + " de 20.", extra);
      }
      return resultado("invalido", null, v,
        (/^\d+$/.test(v) ? "Tiene " + v.length + " cifras y debería tener 20: " : "Solo puede llevar números. Son 20 cifras: ") +
        "entidad (4), oficina (4), control (2) y cuenta (10).");
    }
    const dc = v.slice(8, 10), dcOk = controlCcc(v);
    const extra = datosCuenta(v);
    const escribir = (c) => c.slice(0, 4) + " " + c.slice(4, 8) + " " + c.slice(8, 10) + " " + c.slice(10);
    if (dc !== dcOk) {
      const cambio = pistaIntercambio(v, 0, cccCorrecto);
      if (cambio) Object.assign(extra, { pista: "Puede que haya dos cifras cambiadas de orden. Compara con el original si es esta:", sugerencia: escribir(cambio) });
      else extra.pista = pistaCcc(dc, dcOk);
      return resultado("invalido", "CCC", escribir(v),
        "Los dígitos de control (" + dc + ") no cuadran: hay alguna cifra mal escrita. No la conviertas hasta corregirla.", extra);
    }
    const iban = agrupar("ES" + controlIban("ES", v) + v);
    extra.pasos = [
      "Los dígitos de control " + dc + " coinciden con el cálculo, así que la cuenta está bien escrita.",
      "Se escribe la cuenta seguida de ES00 y se cambian las letras por números (E = 14, S = 28).",
      "98 menos el resto de dividir entre 97 da " + iban.slice(2, 4) + ": son los dígitos que van detrás de ES.",
    ];
    return resultado("valido", "CCC → IBAN", iban, "Cuenta correcta. Su IBAN es " + iban + ".", extra);
  }

  /* ---------- Referencia catastral (20 caracteres) ---------- */
  const ALFABETO_CATASTRO = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789";
  const PESOS_CATASTRO = [13, 15, 12, 5, 4, 17, 9, 21, 3, 7, 1];
  const LETRAS_CATASTRO = "MQWERTYUIOPASDFGHJKLBZX";
  function letraCatastro(once) {
    let s = 0;
    for (let i = 0; i < 11; i++) {
      const c = once[i];
      s += PESOS_CATASTRO[i] * (/\d/.test(c) ? parseInt(c, 10) : ALFABETO_CATASTRO.indexOf(c) + 1);
    }
    return LETRAS_CATASTRO[s % 23];
  }

  function validarReferenciaCatastral(entrada) {
    const v = limpiar(entrada);
    const tipo = "Referencia catastral";
    const esRustica = (p) => /^\d{5}[A-Z]\d{8}$/.test(p);
    if (/^[0-9A-ZÑ]{14}$/.test(v)) {
      const cargo = esRustica(v) ? "0000" : "0001";
      return resultado("incompleto", tipo, v,
        "Has escrito solo la parcela (14 caracteres). Para un inmueble concreto faltan 4 del cargo y 2 de control.",
        { pista: "Si la parcela tiene un único inmueble, el cargo suele ser " + cargo + ": la referencia sería " + v + cargo +
          letraCatastro(v.slice(0, 7) + cargo) + letraCatastro(v.slice(7) + cargo) + ". Confírmalo en la Sede del Catastro." });
    }
    if (/^[0-9A-ZÑ]{0,19}$/.test(v) && v.length !== 18) {
      return resultado("incompleto", tipo, v, "Llevas " + cuantos(v.length, "carácter", "caracteres") + " de 20.");
    }
    if (!/^[0-9A-ZÑ]{18}([A-Z]{2})?$/.test(v)) {
      return resultado("invalido", null, v,
        (v.length === 20 ? "Los dos últimos caracteres tienen que ser letras. " : v.length > 20 ? "Tiene " + v.length + " caracteres. " : "Hay caracteres que no puede llevar. ") +
        "La referencia catastral tiene 20: 14 de la parcela, 4 del inmueble (cargo) y 2 letras de control.");
    }
    const parcela = v.slice(0, 14), cargo = v.slice(14, 18), control = v.slice(18);
    const esperado = letraCatastro(v.slice(0, 7) + cargo) + letraCatastro(v.slice(7, 14) + cargo);
    const rustica = esRustica(parcela);
    const escribir = (c) => (parcela + " " + cargo + " " + c).trim();
    const extra = {
      datos: [["Clase", rustica ? "rústica" : "urbana"]],
      partes: (rustica
        ? [["Provincia", parcela.slice(0, 2)], ["Municipio", parcela.slice(2, 5)], ["Sector", parcela[5]], ["Polígono", parcela.slice(6, 9)], ["Parcela", parcela.slice(9)]]
        : [["Finca o parcela", parcela.slice(0, 7)], ["Hoja del plano", parcela.slice(7)]])
        .concat([["Inmueble (cargo)", cargo], ["Control", control || esperado]]),
      pasos: [
        "Primera letra: se calcula con " + v.slice(0, 7) + " y el cargo " + cargo + ", y sale " + esperado[0] + ".",
        "Segunda letra: se calcula con " + v.slice(7, 14) + " y el cargo " + cargo + ", y sale " + esperado[1] + ".",
      ],
    };
    if (control === esperado) return resultado("valido", tipo, escribir(control), "Referencia catastral correcta.", extra);
    if (!control) {
      return resultado("calculado", tipo, escribir(""), "Las letras de control son " + esperado + ".",
        Object.assign(extra, { sugerencia: parcela + cargo + esperado }));
    }
    if (control[0] !== esperado[0] && control[1] === esperado[1]) extra.pista = "Solo falla la primera letra: el error está en los 7 primeros caracteres o en la propia letra.";
    else if (control[0] === esperado[0]) extra.pista = "Solo falla la segunda letra: el error está entre los caracteres 8 y 14 o en la propia letra.";
    else extra.pista = "Fallan las dos letras: revisa sobre todo el cargo (caracteres 15 a 18), que interviene en ambas.";
    return resultado("invalido", tipo, escribir(control),
      "Las letras de control no corresponden: serían " + esperado + ", no " + control + ".",
      Object.assign(extra, { sugerencia: parcela + cargo + esperado }));
  }

  /* ---------- NIF-IVA intracomunitario ---------- */
  // país: [patrón, nombre, descripción del formato]
  const FORMATO_IVA = {
    DE: [/^[1-9]\d{8}$/, "Alemania", "9 cifras, sin empezar por 0"],
    AT: [/^U\d{8}$/, "Austria", "U y 8 cifras"],
    BE: [/^[01]\d{9}$/, "Bélgica", "10 cifras, la primera 0 o 1"],
    BG: [/^\d{9,10}$/, "Bulgaria", "9 o 10 cifras"],
    CZ: [/^\d{8,10}$/, "Chequia", "8, 9 o 10 cifras"],
    CY: [/^\d{8}[A-Z]$/, "Chipre", "8 cifras y una letra"],
    HR: [/^\d{11}$/, "Croacia", "11 cifras"],
    DK: [/^\d{8}$/, "Dinamarca", "8 cifras"],
    SK: [/^\d{10}$/, "Eslovaquia", "10 cifras"],
    SI: [/^\d{8}$/, "Eslovenia", "8 cifras"],
    ES: [/^[0-9A-Z]\d{7}[0-9A-Z]$/, "España", "el NIF: 9 caracteres"],
    EE: [/^\d{9}$/, "Estonia", "9 cifras"],
    FI: [/^\d{8}$/, "Finlandia", "8 cifras"],
    FR: [/^[0-9A-HJ-NP-Z]{2}\d{9}$/, "Francia", "2 caracteres y 9 cifras"],
    EL: [/^\d{9}$/, "Grecia", "9 cifras"],
    HU: [/^\d{8}$/, "Hungría", "8 cifras"],
    IE: [/^(\d{7}[A-W][A-I]?|\d[A-Z+*]\d{5}[A-W])$/, "Irlanda", "7 cifras y 1 o 2 letras"],
    XI: [/^(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/, "Irlanda del Norte", "9 o 12 cifras"],
    IT: [/^\d{11}$/, "Italia", "11 cifras"],
    LV: [/^\d{11}$/, "Letonia", "11 cifras"],
    LT: [/^(\d{9}|\d{12})$/, "Lituania", "9 o 12 cifras"],
    LU: [/^\d{8}$/, "Luxemburgo", "8 cifras"],
    MT: [/^\d{8}$/, "Malta", "8 cifras"],
    NL: [/^\d{9}B\d{2}$/, "Países Bajos", "9 cifras, una B y 2 cifras"],
    PL: [/^\d{10}$/, "Polonia", "10 cifras"],
    PT: [/^[1-9]\d{8}$/, "Portugal", "9 cifras, sin empezar por 0"],
    RO: [/^\d{2,10}$/, "Rumanía", "de 2 a 10 cifras"],
    SE: [/^\d{10}01$/, "Suecia", "12 cifras, acabadas en 01"],
  };
  function luhn(s) {
    let t = 0;
    for (let i = 0; i < s.length; i++) {
      let d = +s[s.length - 1 - i];
      if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
      t += d;
    }
    return t % 10 === 0;
  }
  // Países cuyo control se comprueba además del formato. true = cuadra.
  const CONTROL_IVA = {
    BE: (n) => 97 - (parseInt(n.slice(0, 8), 10) % 97) === parseInt(n.slice(8), 10),
    DE: (n) => {
      let p = 10;
      for (let i = 0; i < 8; i++) { let s = (+n[i] + p) % 10; if (s === 0) s = 10; p = (s * 2) % 11; }
      return (11 - p) % 10 === +n[8];
    },
    // El SIREN lleva su propio control, salvo en Mónaco (000…). La clave solo se calcula si es numérica.
    FR: (n) => (n.slice(2, 5) === "000" || luhn(n.slice(2))) &&
      (!/^\d{2}/.test(n) || mod97(n.slice(2) + "12") === parseInt(n.slice(0, 2), 10)),
    // Las cifras 8 a 10 son la oficina provincial que lo asignó.
    IT: (n) => luhn(n) && n.slice(0, 7) !== "0000000" && /^(0(0[1-9]|[1-9]\d)|100|120|121|888|999)$/.test(n.slice(7, 10)),
    PT: (n) => {
      let s = 0;
      for (let i = 0; i < 8; i++) s += +n[i] * (9 - i);
      return ((11 - (s % 11)) % 11) % 10 === +n[8];
    },
  };

  function validarNifIva(entrada) {
    const v = limpiar(entrada);
    if (/^[A-Z]{0,2}$/.test(v) && (v.length < 2 || FORMATO_IVA[v])) {
      return resultado("incompleto", "NIF-IVA", v, v.length < 2 ? "Empieza por las dos letras del país (ES, FR, DE…)." : "Ahora escribe el número: " + FORMATO_IVA[v][2] + ".");
    }
    const m = v.match(/^([A-Z]{2})([0-9A-Z+*]*)$/);
    if (!m) {
      const local = v.length === 9 && (validarDniNie(v).valido || validarCif(v).valido);
      return resultado("invalido", null, v, local
        ? "Es un NIF español correcto, pero le falta el prefijo del país para ser un NIF-IVA."
        : "Falta el código del país. Un NIF-IVA empieza por dos letras (ES, FR, DE…) seguidas del número fiscal.",
      local ? { sugerencia: "ES" + v } : {});
    }
    const [, pais, numero] = m;
    if (pais === "GR") {
      return resultado("invalido", null, v, "Grecia usa el prefijo EL, no GR.", { sugerencia: "EL" + numero });
    }
    if (pais === "GB") {
      return resultado("invalido", null, v, "Reino Unido ya no está en la UE: los números GB no valen para operaciones intracomunitarias. Solo Irlanda del Norte (XI), y solo para bienes.");
    }
    if (!FORMATO_IVA[pais]) {
      return resultado("invalido", null, v, "«" + pais + "» no es el prefijo de ningún país de la Unión Europea.");
    }
    const [patron, nombre, formato] = FORMATO_IVA[pais];
    const tipo = "NIF-IVA de " + nombre;
    if (pais === "ES") {
      const r = /^[ABCDEFGHJNPQRSUVW]/.test(numero) ? validarCif(numero) : validarDniNie(numero);
      const extra = { pista: r.pista, pasos: r.pasos };
      if (r.sugerencia) extra.sugerencia = "ES" + r.sugerencia;
      if (!r.valido) {
        return resultado(r.estado, tipo, v, (r.estado === "invalido" ? "El NIF que va detrás de «ES» no es correcto. " : "") + r.mensaje, extra);
      }
      return resultado("valido", tipo + " · " + r.tipo, "ES" + r.normalizado,
        "Formato y NIF correctos.", { pasos: r.pasos, pista: "Falta confirmar en VIES que está dado de alta en el registro de operadores intracomunitarios (ROI)." });
    }
    if (!patron.test(numero)) {
      const corto = /^\d*$/.test(numero) && numero.length < (parseInt((formato.match(/\d+/) || [0])[0], 10));
      return resultado(corto ? "incompleto" : "invalido", tipo, v,
        "El número de " + nombre + " lleva " + formato + " después de «" + pais + "».");
    }
    if (CONTROL_IVA[pais] && !CONTROL_IVA[pais](numero)) {
      return resultado("invalido", tipo, v, "El formato es el de " + nombre + ", pero el dígito de control no cuadra: hay algún número mal escrito.");
    }
    return resultado("valido", tipo, v,
      (CONTROL_IVA[pais] ? "Formato y dígito de control correctos" : "Formato correcto") + " para " + nombre + ".",
      { pista: "Falta confirmar en VIES que el número está dado de alta antes de facturar sin IVA." });
  }

  /* ---------- Detección automática ---------- */
  function detectar(entrada) {
    const v = limpiar(entrada);
    if (!v) return null;
    if (v.startsWith("IBAN")) return "iban";
    if (/^\d+$/.test(v)) {
      if (v.length <= 8) return "dni";
      if (v.length === 11 || v.length === 15) return "cotizacion";
      if (v.length === 10 || v.length === 12) return "nss";
      return v.length === 9 ? "dni" : "ccc";
    }
    const pais = v.slice(0, 2);
    if (/^[A-Z]{2}\d{2}/.test(v) && LONGITUD_IBAN[pais] === v.length) return "iban";
    const iva = FORMATO_IVA[pais];
    if (iva && iva[0].test(v.slice(2)) && !/^ES\d+$/.test(v)) return "nifiva";
    if (LONGITUD_IBAN[pais] && /^[A-Z]{2}\d{2}/.test(v)) return "iban";     // a medio escribir
    if (/^[A-Z]{2}[0-9A-Z+*]{2,13}$/.test(v) && (iva || pais === "GR")) return "nifiva";
    if (/^[A-Z]{2}(\d{2}[A-Z0-9]*|\d)?$/.test(v)) return "iban";
    if (/^\d[0-9A-ZÑ]{9,}$/.test(v) && !/^\d+[A-Z]$/.test(v)) return "catastro";
    if (/^[ABCDEFGHJNPQRSUVW]\d/.test(v)) return "cif";
    return "dni";
  }

  const VALIDADORES = {
    dni: validarDniNie, cif: validarCif, iban: validarIban, nss: validarNss, cotizacion: validarCotizacion,
    ccc: convertirCcc, catastro: validarReferenciaCatastral, nifiva: validarNifIva,
  };

  /*
   * Valida con el tipo pedido. Si no encaja pero el valor es un documento correcto de otro tipo
   * (un CIF escrito en la página del DNI), lo indica en `otro`.
   */
  function validar(entrada, tipo) {
    if (!limpiar(entrada)) return resultado("incompleto", null, "", "Escribe un documento para comprobarlo.");
    const auto = !tipo || tipo === "auto";
    const t = auto ? detectar(entrada) : tipo;
    const r = VALIDADORES[t](entrada);
    if (auto && r.estado === "incompleto" && /^\d{9,19}$/.test(limpiar(entrada))) {
      const n = limpiar(entrada).length;
      return resultado("incompleto", null, r.normalizado,
        "Llevas " + n + " cifras. Son 12 en un número de la Seguridad Social y 20 en una cuenta bancaria antigua.");
    }
    if (!auto && !r.valido && r.estado !== "calculado") {
      const d = detectar(entrada);
      if (d && d !== t && VALIDADORES[d](entrada).valido) r.otro = d;
    }
    r.clave = t;
    return r;
  }

  global.Validadores = {
    validar, detectar, validarDniNie, validarCif, validarIban, validarNss, validarCotizacion,
    convertirCcc, validarReferenciaCatastral, validarNifIva, limpiar,
    datos: { PROVINCIAS, ENTIDADES, LONGITUD_IBAN, FORMATO_IVA, CONTROL_IVA, LETRAS_DNI, nombrePais },
  };
  if (typeof module !== "undefined") module.exports = global.Validadores;
})(typeof window !== "undefined" ? window : globalThis);
