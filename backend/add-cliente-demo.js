/**
 * Script rápido: agrega columna password_hash a clientes y crea cliente demo
 * Ejecutar: node add-cliente-demo.js
 */
require('dotenv').config();
const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function main() {
  const db = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME     || 'tiendaonline_crm',
    port:     parseInt(process.env.DB_PORT) || 3306,
    multipleStatements: true,
  });

  console.log('🔌 Conectado a MySQL...');

  // Verificar si la columna password_hash existe en clientes
  const [[colCheck]] = await db.query(`
    SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME   = 'clientes'
      AND COLUMN_NAME  = 'password_hash'
  `);

  if (!colCheck) {
    console.log('➕ Agregando columna password_hash a tabla clientes...');
    await db.query(`ALTER TABLE clientes ADD COLUMN password_hash VARCHAR(255) NULL AFTER email`);
    console.log('✅ Columna agregada');
  } else {
    console.log('✅ Columna password_hash ya existe');
  }

  // Crear cliente demo
  const hash = await bcrypt.hash('Cliente123!', 10);
  await db.query(`
    INSERT INTO clientes (codigo, nombres, apellidos, email, password_hash, telefono, activo)
    VALUES ('CLI-DEMO', 'Juan', 'García', 'cliente@demo.com', ?, '999888777', 1)
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), activo = 1`,
    [hash]
  );

  console.log('');
  console.log('══════════════════════════════════════════════');
  console.log('✅ CLIENTE DEMO CREADO');
  console.log('──────────────────────────────────────────────');
  console.log('  URL:         /tienda/login');
  console.log('  Email:       cliente@demo.com');
  console.log('  Contraseña:  Cliente123!');
  console.log('──────────────────────────────────────────────');
  console.log('  Admin panel: /admin/login');
  console.log('  Email:       admin@tiendaonline.com');
  console.log('  Contraseña:  Admin123!');
  console.log('══════════════════════════════════════════════');

  await db.end();
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });
