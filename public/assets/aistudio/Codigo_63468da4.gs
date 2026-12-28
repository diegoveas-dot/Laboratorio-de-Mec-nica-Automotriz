/** Laboratorio de Mecánica Automotriz · Base v0.1
 * Crear un proyecto de Apps Script independiente del de Refrigeración.
 * Archivo HTML: Index. Uso local: basta abrir Index.html, sin este archivo.
 */
var ACCOUNTS_PROP_KEY = 'LCEJC_AUTO_ACCOUNTS_V1';
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Laboratorio de Mecánica Automotriz')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
function gasGetAccounts() {
  return PropertiesService.getScriptProperties().getProperty(ACCOUNTS_PROP_KEY);
}
function gasSaveAccounts(serializedAccounts) {
  if (typeof serializedAccounts !== 'string' || serializedAccounts.length > 10000) throw new Error('Formato inválido.');
  var accounts = JSON.parse(serializedAccounts);
  if (!Array.isArray(accounts) || accounts.length !== 3) throw new Error('Se requieren tres cuentas.');
  var expected = ['tercero', 'cuarto', 'docente'];
  for (var i = 0; i < expected.length; i++) {
    var matches = accounts.filter(function(a) { return a && a.user === expected[i] && typeof a.hash === 'string' && /^[a-f0-9]{64}$/i.test(a.hash); });
    if (matches.length !== 1) throw new Error('Cuenta inválida.');
  }
  PropertiesService.getScriptProperties().setProperty(ACCOUNTS_PROP_KEY, serializedAccounts);
  return true;
}
