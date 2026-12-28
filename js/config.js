/**
 * ============================================================================
 * KONFIGURASI BACKEND GOOGLE APPS SCRIPT (GAS API)
 * ============================================================================
 * Setelah melakukan Deploy Web App pada Google Apps Script:
 *   - Execute as: Me (email Anda)
 *   - Who has access: Anyone (Siapa saja)
 * Salin URL Web App berakhiran "/exec" lalu tempel di GAS_API_URL di bawah ini.
 */
window.APP_CONFIG = {
  GAS_API_URL: "https://script.google.com/macros/s/PASTE_DEPLOYMENT_ID_ANDA/exec",
  REQUEST_TIMEOUT_MS: 60000
};
