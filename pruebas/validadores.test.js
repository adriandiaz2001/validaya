/* node --test pruebas/     Valores inventados o de documentación oficial, nunca de personas reales. */
const test = require("node:test");
const assert = require("node:assert");
const V = require("../assets/validadores.js");

// [tipo, valor, estado esperado, sugerencia esperada (opcional)]
const CASOS = [
  // DNI y NIE: ejemplo y tabla del Ministerio del Interior
  ["dni", "12345678Z", "valido"], ["dni", "12.345.678-z", "valido"], ["dni", "00000000T", "valido"], ["dni", "1R", "valido"],
  ["dni", "12345678", "calculado", "12345678Z"], ["dni", "12345678A", "invalido", "12345678Z"], ["dni", "12345687Z", "invalido"],
  ["dni", "1234", "incompleto"], ["dni", "123456789Z", "invalido"], ["dni", "1234567OF", "invalido"],
  ["dni", "X1234567L", "valido"], ["dni", "X-01234567-L", "valido"], ["dni", "Y1234567X", "valido"], ["dni", "Z1234567R", "valido"],
  ["dni", "Y1234567", "calculado", "Y1234567X"], ["dni", "X1234567A", "invalido", "X1234567L"], ["dni", "K1234567L", "valido"],
  // CIF: claves de la Orden EHA/451/2008
  ["cif", "B12345674", "valido"], ["cif", "b-12345674", "valido"], ["cif", "Q1234567D", "valido"], ["cif", "G12345674", "valido"], ["cif", "G1234567D", "valido"],
  ["cif", "B12345678", "invalido", "B12345674"], ["cif", "B1234567D", "invalido", "B12345674"], ["cif", "Q12345674", "invalido", "Q1234567D"],
  ["cif", "A1234567", "calculado", "A12345674"], ["cif", "I12345674", "invalido"], ["cif", "B1234", "incompleto"],
  // IBAN: ejemplos del registro de SWIFT
  ["iban", "ES91 2100 0418 4502 0005 1332", "valido"], ["iban", "IBAN ES9121000418450200051332", "valido"],
  ["iban", "DE89370400440532013000", "valido"], ["iban", "FR1420041010050500013M02606", "valido"], ["iban", "GB29NWBK60161331926819", "valido"],
  ["iban", "PT50000201231234567890154", "valido"], ["iban", "NO9386011117947", "valido"], ["iban", "MT84MALT011000012345MTLCAST001S", "valido"],
  ["iban", "ES91 2100 0418 4502 0005 1323", "invalido", "ES91 2100 0418 4502 0005 1332"], ["iban", "ES92 2100 0418 4502 0005 1332", "invalido", "ES91 2100 0418 4502 0005 1332"],
  ["iban", "ES91 2100 0418 4502 0005 133", "incompleto"], ["iban", "ES91 2100 0418 4502 0005 13322", "invalido"], ["iban", "DE89370400440532013001", "invalido"],
  ["iban", "21000418450200051332", "calculado", "ES91 2100 0418 4502 0005 1332"], ["iban", "US12345678901234", "invalido"],
  // Seguridad Social
  ["nss", "28/12345678/40", "valido"], ["nss", "281234567840", "valido"], ["nss", "28 01234567 42", "valido"], ["nss", "28/12345678/41", "invalido"],
  ["nss", "2812345678", "calculado", "28/12345678/40"], ["nss", "28/12345687/40", "invalido", "28/12345678/40"], ["nss", "28123", "incompleto"], ["nss", "2812345678401", "invalido"],
  // Cuenta de cotización: 28 1234567 42 (DelphiAccess) y 23 1234567 50 (SoftJaén)
  ["cotizacion", "28/1234567/42", "valido"], ["cotizacion", "23/1234567/50", "valido"], ["cotizacion", "0111 28 1234567 42", "valido"],
  ["cotizacion", "28/1234567/40", "invalido", "28/1234567/42"], ["cotizacion", "281234567", "calculado", "28/1234567/42"], ["cotizacion", "281234567840", "invalido"],
  // CCC bancario
  ["ccc", "2100 0418 45 0200051332", "valido"], ["ccc", "2100 0418 45 0200051333", "invalido"], ["ccc", "2100 0481 45 0200051332", "invalido"],
  ["ccc", "2100 0418 45", "incompleto"], ["ccc", "ES9121000418450200051332", "valido"],
  // Catastro: ejemplo urbano de su web y referencias rústicas de su servicio de consulta
  ["catastro", "9872023VH5797S0001WX", "valido"], ["catastro", "9872023 VH5797S 0001 WX", "valido"], ["catastro", "13077A018000390000MS", "valido"],
  ["catastro", "22155A005000100000GM", "valido"], ["catastro", "9872023VH5797S0001WZ", "invalido", "9872023VH5797S0001WX"],
  ["catastro", "9872023VH5797S0001", "calculado", "9872023VH5797S0001WX"], ["catastro", "9872023VH5797S", "incompleto"],
  // NIF-IVA
  ["nifiva", "ESB12345674", "valido"], ["nifiva", "ES12345678Z", "valido"], ["nifiva", "ESX1234567L", "valido"], ["nifiva", "FR40303265045", "valido"],
  ["nifiva", "PT501964843", "valido"], ["nifiva", "PT501964834", "invalido"], ["nifiva", "ESB12345678", "invalido", "ESB12345674"],
  ["nifiva", "GR123456789", "invalido", "EL123456789"], ["nifiva", "GB123456789", "invalido"], ["nifiva", "B12345674", "invalido", "ESB12345674"], ["nifiva", "DE12", "incompleto"],
];
test("casos conocidos", () => {
  for (const [tipo, valor, estado, sugerencia] of CASOS) {
    const r = V.validar(valor, tipo);
    assert.strictEqual(r.estado, estado, `${tipo} ${valor}: ${r.estado} (${r.mensaje})`);
    assert.strictEqual(r.valido, estado === "valido");
    if (sugerencia) assert.strictEqual(r.sugerencia, sugerencia, valor);
  }
});

test("detección automática", () => {
  for (const [tipo, valor, estado] of CASOS) {
    if (estado !== "valido") continue;
    const esperado = tipo === "ccc" && valor.startsWith("ES") ? "iban" : tipo;
    const r = V.validar(valor);
    assert.ok(r.valido, valor);
    assert.strictEqual(r.clave, esperado, valor);
  }
});

test("avisa cuando el documento es de otro tipo", () => {
  assert.strictEqual(V.validar("B12345674", "dni").otro, "cif");
  assert.strictEqual(V.validar("12345678Z", "cif").otro, "dni");
  assert.strictEqual(V.validar("28/1234567/42", "ccc").otro, "cotizacion");
  assert.strictEqual(V.validar("28/1234567/42", "nss").otro, "cotizacion");
});

test("cualquier cifra cambiada en un documento correcto se detecta", () => {
  for (const [tipo, valor] of [["dni", "12345678Z"], ["dni", "X1234567L"], ["cif", "B12345674"], ["iban", "ES9121000418450200051332"], ["nss", "281234567840"], ["cotizacion", "28123456742"], ["ccc", "21000418450200051332"]]) {
    for (let i = 0; i < valor.length; i++) {
      if (!/\d/.test(valor[i])) continue;
      for (let d = 0; d < 10; d++) {
        if (String(d) === valor[i]) continue;
        const malo = valor.slice(0, i) + d + valor.slice(i + 1);
        assert.ok(!V.validar(malo, tipo).valido, `${tipo} ${malo}`);
      }
    }
  }
});

test("espacios invisibles, textos raros y valores vacíos no rompen nada", () => {
  assert.ok(V.validar("\u200B12345678\u00A0Z\uFEFF").valido);
  for (const raro of ["", "   ", "<script>", "ñ", "😀", "ES", "E", "=1+1", "0".repeat(5000), "A".repeat(5000), "constructor"]) {
    for (const t of [undefined, "dni", "cif", "iban", "nss", "cotizacion", "ccc", "catastro", "nifiva"]) {
      assert.strictEqual(V.validar(raro, t).valido, false, raro.slice(0, 20) + " " + t);
    }
  }
});
