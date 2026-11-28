/**
 * ============================================================
 *  TiendaOnline CRM — Setup completo (MySQL y PostgreSQL)
 *  Ejecutar:
 *    node setup-db.js           (incluye datos demo)
 *    node setup-db.js --no-demo (solo estructura, config y admin)
 * ============================================================
 */
require('dotenv').config();
const { runSetup } = require('./src/db/installer');

const withDemo = !process.argv.includes('--no-demo');

(async () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   TiendaOnline CRM — Setup de Base de Datos  ║');
  console.log('╚══════════════════════════════════════════════╝');

  try {
    const cfg = await runSetup({ withDemo, ensureDb: true, silent: false });
    console.log('\n╔══════════════════════════════════════════════╗');
    console.log('║          ✅  SETUP COMPLETADO               ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  Motor:    ${cfg.client.toUpperCase().padEnd(33)}║`);
    console.log(`║  BD:       ${cfg.database.padEnd(33)}║`);
    console.log(`║  Admin:    ${cfg.adminEmail.padEnd(33)}║`);
    console.log(`║  Password: ${cfg.adminPassword.padEnd(33)}║`);
    console.log('╚══════════════════════════════════════════════╝\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error durante el setup:', err.message);
    console.error('   Verifica DB_CLIENT y credenciales en backend/.env.\n');
    process.exit(1);
  }
})();
