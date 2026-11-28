const bcrypt = require('bcryptjs');
const mysqlSchema = require('./schema-mysql');
const postgresSchema = require('./schema-postgres');

function getConfig() {
  const rawClient = (process.env.DB_CLIENT || 'mysql').toLowerCase().trim();
  const isPostgres = ['postgres', 'postgresql', 'pg'].includes(rawClient);
  return {
    client: isPostgres ? 'postgres' : 'mysql',
    isPostgres,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || (isPostgres ? 5432 : 3306),
    user: process.env.DB_USER || (isPostgres ? 'postgres' : 'root'),
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'tiendaonline_crm',
    dbUrl: process.env.DB_URL || process.env.DATABASE_URL || '',
    ssl: process.env.DB_SSL === 'true',
    adminEmail: process.env.ADMIN_EMAIL || 'admin@tiendaonline.com',
    adminPassword: process.env.ADMIN_PASSWORD || 'Admin123!',
  };
}

/**
 * Crea la base de datos destino si no existe (cuando no se usa DB_URL administrada).
 */
async function ensureDatabaseExists(cfg = getConfig()) {
  if (cfg.isPostgres) {
    if (cfg.dbUrl) return; // En Postgres cloud la BD ya viene creada en DB_URL
    const { Client } = require('pg');
    const sys = new Client({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: 'postgres',
      ssl: cfg.ssl ? { rejectUnauthorized: false } : false,
    });
    await sys.connect();
    try {
      const exists = await sys.query('SELECT 1 FROM pg_database WHERE datname = $1', [cfg.database]);
      if (exists.rowCount === 0) {
        const safeName = cfg.database.replace(/"/g, '""');
        await sys.query(`CREATE DATABASE "${safeName}"`);
      }
    } finally {
      await sys.end();
    }
    return;
  }

  const mysql = require('mysql2/promise');
  const root = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
  });
  try {
    const safeName = cfg.database.replace(/`/g, '``');
    await root.query(`CREATE DATABASE IF NOT EXISTS \`${safeName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally {
    await root.end();
  }
}

/**
 * Ejecuta creación de tablas, índices, configuración inicial, usuario admin y datos demo opcionales.
 * Completamente idempotente: seguro de ejecutar múltiples veces en MySQL y PostgreSQL.
 */
async function runSetup({ withDemo = true, ensureDb = true, silent = false } = {}) {
  const cfg = getConfig();
  const log = (msg) => { if (!silent) console.log(`  ✅ ${msg}`); };
  const step = (msg) => { if (!silent) console.log(`\n📌 ${msg}`); };

  if (ensureDb) {
    step(`Verificando base de datos (${cfg.client.toUpperCase()})...`);
    await ensureDatabaseExists(cfg);
    log(`Base de datos '${cfg.database}' lista`);
  }

  const db = require('../config/database');
  const schema = cfg.isPostgres ? postgresSchema : mysqlSchema;

  step('Creando/verificando tablas...');
  for (const ddl of schema.TABLES) {
    await db.query(ddl);
  }
  log(`${schema.TABLES.length} tablas verificadas`);

  step('Creando/verificando índices...');
  for (const idxSql of schema.INDEXES) {
    try {
      await db.query(idxSql);
    } catch {
      // En MySQL <8.0 CREATE INDEX sin IF NOT EXISTS puede lanzar si ya existe
    }
  }
  log('Índices listos');

  step('Insertando datos base...');
  const insUnidad = db.sql.insertIgnore('unidades_medida', ['nombre', 'abreviatura']);
  for (const [nombre, abrev] of [['Unidad', 'UND'], ['Kilogramo', 'KG'], ['Litro', 'LT'], ['Caja', 'CJ'], ['Paquete', 'PQT'], ['Metro', 'MT']]) {
    await db.query(insUnidad, [nombre, abrev]);
  }

  const insAlmacen = db.sql.insertIgnore('almacenes', ['nombre', 'es_principal', 'activo']);
  await db.query(insAlmacen, ['Almacén Principal', 1, 1]);

  const insAtributo = db.sql.insertIgnore('atributos', ['nombre', 'tipo']);
  for (const [nombre, tipo] of [['Color', 'color'], ['Talla', 'texto'], ['Capacidad', 'texto'], ['RAM', 'texto'], ['Peso', 'texto'], ['Material', 'texto'], ['Modelo', 'texto']]) {
    await db.query(insAtributo, [nombre, tipo]);
  }

  const insAttrVal = db.sql.insertIgnore('atributo_valores', ['atributo_id', 'valor', 'codigo_hex']);
  const [[atrColor]] = await db.query("SELECT id FROM atributos WHERE nombre = 'Color' LIMIT 1");
  if (atrColor) {
    const colores = [
      ['Negro', '#111827'], ['Blanco', '#F9FAFB'], ['Rojo', '#EF4444'],
      ['Azul', '#3B82F6'], ['Verde', '#10B981'], ['Amarillo', '#F59E0B'],
      ['Gris', '#6B7280'], ['Rosa', '#EC4899'], ['Morado', '#8B5CF6'],
    ];
    for (const [v, hex] of colores) {
      await db.query(insAttrVal, [atrColor.id, v, hex]);
    }
  }

  const insAttrSimple = db.sql.insertIgnore('atributo_valores', ['atributo_id', 'valor']);
  const [[atrTalla]] = await db.query("SELECT id FROM atributos WHERE nombre = 'Talla' LIMIT 1");
  if (atrTalla) {
    for (const t of ['XS', 'S', 'M', 'L', 'XL', 'XXL']) {
      await db.query(insAttrSimple, [atrTalla.id, t]);
    }
  }

  const [[atrRam]] = await db.query("SELECT id FROM atributos WHERE nombre = 'RAM' LIMIT 1");
  if (atrRam) {
    for (const r of ['4GB', '8GB', '16GB', '32GB', '64GB']) {
      await db.query(insAttrSimple, [atrRam.id, r]);
    }
  }

  const insCat = db.sql.insertIgnore('categorias', ['nombre', 'slug', 'descripcion', 'orden']);
  const catsBase = [
    ['Electrónica', 'electronica', 'Celulares, laptops, accesorios y tecnología', 1],
    ['Ropa y Vestimenta', 'ropa-vestimenta', 'Prendas de vestir para damas, caballeros y niños', 2],
    ['Calzado', 'calzado', 'Zapatillas, zapatos y sandalias', 3],
    ['Abarrotes', 'abarrotes', 'Productos básicos de alimentación y despensa', 4],
    ['Bebidas', 'bebidas', 'Agua, jugos, gaseosas y bebidas en general', 5],
    ['Pastelería y Panadería', 'pasteleria', 'Tortas, postres y panadería artesanal', 6],
    ['Salud y Farmacia', 'salud-farmacia', 'Vitaminas, cuidado personal y primeros auxilios', 7],
    ['Hogar y Decoración', 'hogar-decoracion', 'Artículos para el hogar y cocina', 8],
  ];
  for (const c of catsBase) {
    await db.query(insCat, c);
  }

  const insSubCat = db.sql.insertIgnore('categorias', ['nombre', 'slug', 'parent_id', 'orden']);
  const [[ropaRow]] = await db.query("SELECT id FROM categorias WHERE slug = 'ropa-vestimenta' LIMIT 1");
  if (ropaRow) {
    for (const [nom, sl, ord] of [
      ['Camisas y Polos', 'camisas-polos', 1],
      ['Pantalones y Jeans', 'pantalones-jeans', 2],
      ['Ropa Interior', 'ropa-interior', 3],
      ['Ropa de Niños', 'ropa-ninos', 4],
    ]) {
      await db.query(insSubCat, [nom, sl, ropaRow.id, ord]);
    }
  }

  const [[elecRow]] = await db.query("SELECT id FROM categorias WHERE slug = 'electronica' LIMIT 1");
  if (elecRow) {
    for (const [nom, sl, ord] of [
      ['Laptops y PC', 'laptops-pc', 1],
      ['Smartphones', 'smartphones', 2],
      ['Accesorios Tech', 'accesorios-tech', 3],
    ]) {
      await db.query(insSubCat, [nom, sl, elecRow.id, ord]);
    }
  }

  const insMarca = db.sql.insertIgnore('marcas', ['nombre', 'slug', 'activo']);
  for (const [nombre, slug] of [
    ['Samsung', 'samsung'], ['Apple', 'apple'], ['HP', 'hp'], ['Lenovo', 'lenovo'],
    ['Sony', 'sony'], ['JBL', 'jbl'], ['Nike', 'nike'], ['Adidas', 'adidas'],
    ['Gloria', 'gloria'], ['Alicorp', 'alicorp'], ['Costeño', 'costeno'], ['Primor', 'primor'],
  ]) {
    await db.query(insMarca, [nombre, slug, 1]);
  }

  const insCfg = db.sql.insertIgnore('configuracion', ['clave', 'valor', 'descripcion', 'tipo']);
  const configs = [
    ['tienda_nombre',          'Mi Tienda Online',        'Nombre de la tienda',            'texto'],
    ['tienda_moneda',          'USD',                     'Moneda principal (ISO 4217)',     'texto'],
    ['tienda_moneda_simbolo',  '$',                       'Símbolo de la moneda',           'texto'],
    ['tienda_pais',            'Ecuador',                 'País de operación',              'texto'],
    ['tienda_horario',         'Lun - Sáb 9:00 a 18:00',  'Horario de atención',            'texto'],
    ['impuesto_nombre',        'IVA',                     'Nombre del impuesto',            'texto'],
    ['impuesto_porcentaje',    '15',                      '% de impuesto por defecto',      'numero'],
    ['stock_alerta_minimo',    '5',                       'Stock mínimo para alertas',      'numero'],
    ['pedido_prefijo',         'PED',                     'Prefijo para números de pedido', 'texto'],
    ['compra_prefijo',         'OC',                      'Prefijo para órdenes de compra', 'texto'],
    ['tienda_email',           'info@tiendaonline.com',   'Email de contacto',              'texto'],
    ['tienda_telefono',        '+593 99 999 9999',        'Teléfono de contacto',           'texto'],
    ['tienda_logo',            '',                        'Ruta del logo',                 'texto'],
    ['tienda_favicon',         '',                        'Ruta del favicon',              'texto'],
    ['tienda_logo_modo',       'auto',                    'Modo visual del logo',          'texto'],
    ['tienda_logo_fondo',      'auto',                    'Fondo del logo en footer',      'texto'],
    ['tienda_tema',            'esmeralda',               'Paleta de color de la tienda',   'texto'],
    ['tienda_color_primario',  '#059669',                 'Color primario personalizado',   'texto'],
    ['tienda_color_boton',     '#059669',                 'Color de botones de acción',     'texto'],
    ['tienda_estilo_boton',    'redondeado',              'Estilo de botones de la tienda', 'texto'],
    ['tienda_nav_categorias',  '[]',                      'Categorías en barra superior',   'json'],
    ['tienda_redes_sociales',  '[]',                      'Redes sociales del footer',      'json'],
    ['tienda_politicas',       '[]',                      'Políticas legales de la tienda', 'json'],
  ];
  for (const c of configs) {
    await db.query(insCfg, c);
  }
  log('Catálogos y configuración inicial listos');

  step('Verificando usuario administrador...');
  const hash = await bcrypt.hash(cfg.adminPassword, 10);
  const adminSql = db.sql.upsert(
    'usuarios',
    ['nombre', 'email', 'password_hash', 'rol'],
    ['email'],
    ['password_hash']
  );
  await db.query(adminSql, ['Administrador', cfg.adminEmail, hash, 'admin']);
  log(`Usuario admin listo (${cfg.adminEmail})`);

  if (withDemo) {
    step('Insertando cliente y productos demo...');
    const hashCliente = await bcrypt.hash('Cliente123!', 10);
    const clienteSql = db.sql.upsert(
      'clientes',
      ['codigo', 'nombres', 'apellidos', 'email', 'password_hash', 'telefono', 'activo'],
      ['email'],
      ['password_hash']
    );
    await db.query(clienteSql, ['CLI-DEMO', 'Juan', 'García', 'cliente@demo.com', hashCliente, '999888777', 1]);

    const [[almacen]] = await db.query('SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1');
    const almacenId = almacen?.id || 1;

    const demoProd = [
      { nombre: 'Laptop HP 15.6" Core i5', slug: 'laptop-hp-156-core-i5', codigo: 'ELEC-001',
        categoria: 'Electrónica', marca: 'HP', precio_costo: 1800, precio_venta: 2499, precio_oferta: 2199,
        descripcion_corta: 'Laptop HP Core i5, 8GB RAM, 256GB SSD, pantalla 15.6"', destacado: 1, stock: 15 },
      { nombre: 'Smartphone Samsung Galaxy A54', slug: 'smartphone-samsung-a54', codigo: 'ELEC-002',
        categoria: 'Electrónica', marca: 'Samsung', precio_costo: 850, precio_venta: 1299, precio_oferta: null,
        descripcion_corta: 'Samsung Galaxy A54 5G, 128GB, cámara 50MP, batería 5000mAh', destacado: 1, stock: 30 },
      { nombre: 'Audífonos Bluetooth JBL Tune 510BT', slug: 'audifonos-jbl-tune-510bt', codigo: 'ELEC-003',
        categoria: 'Electrónica', marca: 'JBL', precio_costo: 120, precio_venta: 199, precio_oferta: 159,
        descripcion_corta: 'Audífonos inalámbricos JBL, 40h batería, plegables', destacado: 0, stock: 50 },
      { nombre: 'Arroz Costeño Extra 5kg', slug: 'arroz-costeno-extra-5kg', codigo: 'ABAR-001',
        categoria: 'Abarrotes', marca: 'Costeño', precio_costo: 18, precio_venta: 24.90, precio_oferta: null,
        descripcion_corta: 'Arroz Costeño Extra calidad superior, bolsa 5kg', destacado: 0, stock: 200 },
      { nombre: 'Aceite Vegetal Primor 1L', slug: 'aceite-vegetal-primor-1l', codigo: 'ABAR-002',
        categoria: 'Abarrotes', marca: 'Primor', precio_costo: 8, precio_venta: 11.50, precio_oferta: 9.90,
        descripcion_corta: 'Aceite vegetal Primor 100% vegetal, botella 1 litro', destacado: 0, stock: 150 },
      { nombre: 'Torta de Chocolate Premium', slug: 'torta-chocolate-premium', codigo: 'PAST-001',
        categoria: 'Pastelería y Panadería', marca: null, precio_costo: 45, precio_venta: 85, precio_oferta: null,
        descripcion_corta: 'Torta artesanal de chocolate, 12 porciones, pedido 24h anticipación', destacado: 1, stock: 10 },
      { nombre: 'Polo Cuello Redondo Clásico', slug: 'polo-cuello-redondo-clasico', codigo: 'VEST-001',
        categoria: 'Ropa y Vestimenta', marca: null, precio_costo: 18, precio_venta: 35, precio_oferta: 29,
        descripcion_corta: 'Polo algodón 100%, tallas S, M, L, XL, varios colores', destacado: 1, stock: 80 },
      { nombre: 'Zapatillas Running Air Sport', slug: 'zapatillas-running-air-sport', codigo: 'CALZ-001',
        categoria: 'Calzado', marca: 'Nike', precio_costo: 150, precio_venta: 299, precio_oferta: 249,
        descripcion_corta: 'Zapatillas deportivas running, suela amortiguadora, tallas 38-44', destacado: 1, stock: 40 },
    ];

    const insProdSql = db.sql.insertIgnore('productos', [
      'nombre', 'slug', 'codigo', 'categoria_id', 'marca_id', 'unidad_id',
      'precio_costo', 'precio_venta', 'precio_oferta', 'descripcion_corta', 'destacado', 'activo',
    ]);
    const insInvSql = db.sql.insertIgnore('inventario', ['producto_id', 'almacen_id', 'stock_actual', 'stock_minimo']);

    for (const p of demoProd) {
      const [[cat]] = await db.query('SELECT id FROM categorias WHERE nombre = ? LIMIT 1', [p.categoria]);
      const [[mar]] = p.marca
        ? await db.query('SELECT id FROM marcas WHERE nombre = ? LIMIT 1', [p.marca])
        : [[null]];
      const [[uni]] = await db.query("SELECT id FROM unidades_medida WHERE abreviatura = 'UND' LIMIT 1");

      const [ins] = await db.query(insProdSql, [
        p.nombre, p.slug, p.codigo, cat?.id || null, mar?.id || null, uni?.id || null,
        p.precio_costo, p.precio_venta, p.precio_oferta || null, p.descripcion_corta, p.destacado, 1,
      ]);

      if (ins.insertId) {
        await db.query(insInvSql, [ins.insertId, almacenId, p.stock, 5]);
        const [[inv]] = await db.query(
          'SELECT id FROM inventario WHERE producto_id = ? AND almacen_id = ? LIMIT 1',
          [ins.insertId, almacenId]
        );
        if (inv) {
          await db.query(
            `INSERT INTO movimientos_stock (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, observacion)
             VALUES (?, 'entrada', ?, 0, ?, 'Stock inicial setup')`,
            [inv.id, p.stock, p.stock]
          );
        }
      }
    }
    log('Productos y cliente demo listos');
  }

  return cfg;
}

/**
 * Auto-instalación al arrancar el servidor si la BD está vacía o faltan tablas.
 */
async function autoSetupIfNeeded() {
  if (process.env.AUTO_SETUP_DB !== 'true') return;
  const db = require('../config/database');
  try {
    const [[row]] = await db.query('SELECT COUNT(*) AS total FROM usuarios');
    if (Number(row?.total || 0) > 0) return;
  } catch (err) {
    // ER_NO_SUCH_TABLE (MySQL) o 42P01 undefined_table (PostgreSQL) → ejecutar setup
    if (err.code !== 'ER_NO_SUCH_TABLE' && err.code !== '42P01') {
      console.warn('⚠️ Auto-setup omitido por error de conexión:', err.message);
      return;
    }
  }

  console.log('🛠️  Primera ejecución detectada — ejecutando auto-setup de base de datos...');
  const withDemo = process.env.SEED_DEMO !== 'false';
  await runSetup({ withDemo, ensureDb: false, silent: false });
  console.log('✅ Auto-setup completado correctamente');
}

module.exports = { runSetup, autoSetupIfNeeded, ensureDatabaseExists };
