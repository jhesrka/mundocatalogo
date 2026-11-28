/**
 * ============================================================
 *  TiendaOnline CRM — Setup completo de base de datos MySQL
 *  Ejecutar: node setup-db.js
 * ============================================================
 */

require('dotenv').config();
const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASS = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'tiendaonline_crm';

const log  = (msg) => console.log(`  ✅ ${msg}`);
const warn = (msg) => console.log(`  ⚠️  ${msg}`);
const step = (msg) => console.log(`\n📌 ${msg}`);

async function run() {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   TiendaOnline CRM — Setup de Base de Datos  ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  // --- Conectar sin especificar BD para poder crearla ---
  const root = await mysql.createConnection({
    host: DB_HOST, port: DB_PORT, user: DB_USER, password: DB_PASS,
    multipleStatements: true,
  });

  step('Creando base de datos...');
  await root.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await root.query(`USE \`${DB_NAME}\``);
  log(`Base de datos '${DB_NAME}' lista`);

  step('Creando tablas...');

  // ── Categorías ──────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS categorias (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre      VARCHAR(120) NOT NULL,
      slug        VARCHAR(120) NOT NULL UNIQUE,
      descripcion TEXT,
      imagen_url  VARCHAR(500),
      parent_id   INT UNSIGNED NULL,
      orden       INT UNSIGNED DEFAULT 0,
      activo      TINYINT(1) DEFAULT 1,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_id) REFERENCES categorias(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`);
  log('Tabla categorias');

  // ── Marcas ───────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS marcas (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre      VARCHAR(120) NOT NULL UNIQUE,
      slug        VARCHAR(120) NOT NULL UNIQUE,
      logo_url    VARCHAR(500),
      descripcion TEXT,
      activo      TINYINT(1) DEFAULT 1,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla marcas');

  // ── Unidades de medida ───────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS unidades_medida (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre      VARCHAR(60) NOT NULL,
      abreviatura VARCHAR(15) NOT NULL
    ) ENGINE=InnoDB`);
  log('Tabla unidades_medida');

  // ── Usuarios ─────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre        VARCHAR(150) NOT NULL,
      email         VARCHAR(200) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      rol           ENUM('admin','vendedor','almacenero','supervisor') DEFAULT 'vendedor',
      foto_url      VARCHAR(500),
      activo        TINYINT(1) DEFAULT 1,
      ultimo_acceso TIMESTAMP NULL,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla usuarios');

  // ── Productos ────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS productos (
      id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      codigo            VARCHAR(60) NOT NULL UNIQUE,
      codigo_barras     VARCHAR(60) UNIQUE,
      nombre            VARCHAR(250) NOT NULL,
      slug              VARCHAR(250) NOT NULL UNIQUE,
      descripcion       TEXT,
      descripcion_corta VARCHAR(500),
      categoria_id      INT UNSIGNED NOT NULL,
      marca_id          INT UNSIGNED,
      unidad_id         INT UNSIGNED,
      precio_costo      DECIMAL(12,2) DEFAULT 0.00,
      precio_venta      DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      precio_oferta     DECIMAL(12,2),
      impuesto_pct      DECIMAL(5,2) DEFAULT 0.00,
      tiene_variantes   TINYINT(1) DEFAULT 0,
      imagen_principal  VARCHAR(500),
      peso_kg           DECIMAL(8,3),
      requiere_receta   TINYINT(1) DEFAULT 0,
      es_perecedero     TINYINT(1) DEFAULT 0,
      activo            TINYINT(1) DEFAULT 1,
      destacado         TINYINT(1) DEFAULT 0,
      created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (categoria_id) REFERENCES categorias(id),
      FOREIGN KEY (marca_id)     REFERENCES marcas(id)         ON DELETE SET NULL,
      FOREIGN KEY (unidad_id)    REFERENCES unidades_medida(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`);
  log('Tabla productos');

  // ── Imágenes de productos ────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS producto_imagenes (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      producto_id INT UNSIGNED NOT NULL,
      url         VARCHAR(500) NOT NULL,
      alt_text    VARCHAR(250),
      orden       INT UNSIGNED DEFAULT 0,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  log('Tabla producto_imagenes');

  // ── Atributos ────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS atributos (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre     VARCHAR(100) NOT NULL UNIQUE,
      tipo       ENUM('texto','numero','color','booleano') DEFAULT 'texto',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);

  await root.query(`
    CREATE TABLE IF NOT EXISTS atributo_valores (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      atributo_id INT UNSIGNED NOT NULL,
      valor       VARCHAR(200) NOT NULL,
      codigo_hex  VARCHAR(10),
      FOREIGN KEY (atributo_id) REFERENCES atributos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  log('Tablas atributos y atributo_valores');

  // ── Variantes de producto ────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS producto_variantes (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      producto_id   INT UNSIGNED NOT NULL,
      sku_variante  VARCHAR(100) NOT NULL UNIQUE,
      codigo_barras VARCHAR(100),
      precio_costo  DECIMAL(12,2),
      precio_venta  DECIMAL(12,2),
      precio_oferta DECIMAL(12,2),
      imagen_url    VARCHAR(500),
      activo        TINYINT(1) DEFAULT 1,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);

  await root.query(`
    CREATE TABLE IF NOT EXISTS variante_atributos (
      variante_id       INT UNSIGNED NOT NULL,
      atributo_valor_id INT UNSIGNED NOT NULL,
      PRIMARY KEY (variante_id, atributo_valor_id),
      FOREIGN KEY (variante_id)       REFERENCES producto_variantes(id) ON DELETE CASCADE,
      FOREIGN KEY (atributo_valor_id) REFERENCES atributo_valores(id)   ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  log('Tablas producto_variantes y variante_atributos');

  // ── Almacenes ────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS almacenes (
      id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      nombre       VARCHAR(150) NOT NULL,
      direccion    VARCHAR(300),
      telefono     VARCHAR(30),
      es_principal TINYINT(1) DEFAULT 0,
      activo       TINYINT(1) DEFAULT 1,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla almacenes');

  // ── Inventario ───────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS inventario (
      id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      producto_id  INT UNSIGNED,
      variante_id  INT UNSIGNED,
      almacen_id   INT UNSIGNED NOT NULL,
      stock_actual DECIMAL(12,3) DEFAULT 0,
      stock_minimo DECIMAL(12,3) DEFAULT 0,
      stock_maximo DECIMAL(12,3),
      ubicacion    VARCHAR(100),
      updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (producto_id) REFERENCES productos(id)          ON DELETE CASCADE,
      FOREIGN KEY (variante_id) REFERENCES producto_variantes(id) ON DELETE CASCADE,
      FOREIGN KEY (almacen_id)  REFERENCES almacenes(id)
    ) ENGINE=InnoDB`);
  log('Tabla inventario');

  // ── Movimientos de stock ─────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS movimientos_stock (
      id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      inventario_id   INT UNSIGNED NOT NULL,
      tipo            ENUM('entrada','salida','ajuste','devolucion','transferencia') NOT NULL,
      cantidad        DECIMAL(12,3) NOT NULL,
      stock_anterior  DECIMAL(12,3) NOT NULL,
      stock_nuevo     DECIMAL(12,3) NOT NULL,
      precio_unitario DECIMAL(12,2),
      referencia_tipo VARCHAR(50),
      referencia_id   INT UNSIGNED,
      observacion     TEXT,
      usuario_id      INT UNSIGNED,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inventario_id) REFERENCES inventario(id)
    ) ENGINE=InnoDB`);
  log('Tabla movimientos_stock');

  // ── Clientes ─────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      codigo           VARCHAR(30) UNIQUE,
      tipo             ENUM('persona','empresa') DEFAULT 'persona',
      nombres          VARCHAR(150),
      apellidos        VARCHAR(150),
      razon_social     VARCHAR(200),
      ruc_nit_dni      VARCHAR(30) UNIQUE,
      email            VARCHAR(200) UNIQUE,
      telefono         VARCHAR(30),
      telefono2        VARCHAR(30),
      direccion        VARCHAR(300),
      ciudad           VARCHAR(100),
      pais             VARCHAR(100) DEFAULT 'Ecuador',
      fecha_nacimiento DATE,
      genero           ENUM('M','F','otro'),
      foto_url         VARCHAR(500),
      notas            TEXT,
      password_hash    VARCHAR(255),
      activo           TINYINT(1) DEFAULT 1,
      created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla clientes');

  // ── Pedidos ──────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      numero          VARCHAR(30) NOT NULL UNIQUE,
      cliente_id      INT UNSIGNED,
      usuario_id      INT UNSIGNED,
      almacen_id      INT UNSIGNED,
      estado          ENUM('borrador','confirmado','en_proceso','enviado','entregado','cancelado','devuelto') DEFAULT 'borrador',
      tipo_venta      ENUM('tienda','online','telefono','delivery') DEFAULT 'tienda',
      subtotal        DECIMAL(12,2) DEFAULT 0.00,
      descuento_pct   DECIMAL(5,2) DEFAULT 0.00,
      descuento_monto DECIMAL(12,2) DEFAULT 0.00,
      impuesto_monto  DECIMAL(12,2) DEFAULT 0.00,
      costo_envio     DECIMAL(12,2) DEFAULT 0.00,
      total           DECIMAL(12,2) DEFAULT 0.00,
      moneda          VARCHAR(5) DEFAULT 'USD',
      metodo_pago     ENUM('efectivo','tarjeta','transferencia','yape','plin','credito','otro') DEFAULT 'efectivo',
      estado_pago     ENUM('pendiente','pagado','parcial','anulado') DEFAULT 'pendiente',
      direccion_envio TEXT,
      notas           TEXT,
      fecha_entrega   DATE,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)  ON DELETE SET NULL,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)  ON DELETE SET NULL,
      FOREIGN KEY (almacen_id) REFERENCES almacenes(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`);
  log('Tabla pedidos');

  // ── Detalle de pedidos ───────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS pedido_items (
      id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      pedido_id       INT UNSIGNED NOT NULL,
      producto_id     INT UNSIGNED,
      variante_id     INT UNSIGNED,
      nombre_producto VARCHAR(300) NOT NULL,
      sku             VARCHAR(100),
      cantidad        DECIMAL(12,3) NOT NULL,
      precio_unitario DECIMAL(12,2) NOT NULL,
      descuento_pct   DECIMAL(5,2) DEFAULT 0.00,
      precio_final    DECIMAL(12,2) NOT NULL,
      impuesto_pct    DECIMAL(5,2) DEFAULT 0.00,
      subtotal        DECIMAL(12,2) NOT NULL,
      FOREIGN KEY (pedido_id)   REFERENCES pedidos(id)            ON DELETE CASCADE,
      FOREIGN KEY (producto_id) REFERENCES productos(id)          ON DELETE SET NULL,
      FOREIGN KEY (variante_id) REFERENCES producto_variantes(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`);
  log('Tabla pedido_items');

  // ── Proveedores ──────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS proveedores (
      id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      codigo          VARCHAR(30) UNIQUE,
      nombre          VARCHAR(200) NOT NULL,
      ruc_nit         VARCHAR(30),
      email           VARCHAR(200),
      telefono        VARCHAR(30),
      direccion       VARCHAR(300),
      contacto_nombre VARCHAR(150),
      notas           TEXT,
      activo          TINYINT(1) DEFAULT 1,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla proveedores');

  // ── Órdenes de compra ────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS ordenes_compra (
      id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      numero         VARCHAR(30) NOT NULL UNIQUE,
      proveedor_id   INT UNSIGNED,
      usuario_id     INT UNSIGNED,
      almacen_id     INT UNSIGNED,
      estado         ENUM('borrador','enviada','recibida_parcial','recibida','cancelada') DEFAULT 'borrador',
      total          DECIMAL(12,2) DEFAULT 0.00,
      notas          TEXT,
      fecha_esperada DATE,
      created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL,
      FOREIGN KEY (usuario_id)   REFERENCES usuarios(id)    ON DELETE SET NULL,
      FOREIGN KEY (almacen_id)   REFERENCES almacenes(id)   ON DELETE SET NULL
    ) ENGINE=InnoDB`);

  await root.query(`
    CREATE TABLE IF NOT EXISTS orden_compra_items (
      id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      orden_id          INT UNSIGNED NOT NULL,
      producto_id       INT UNSIGNED,
      variante_id       INT UNSIGNED,
      cantidad_pedida   DECIMAL(12,3) NOT NULL,
      cantidad_recibida DECIMAL(12,3) DEFAULT 0,
      precio_unitario   DECIMAL(12,2) NOT NULL,
      subtotal          DECIMAL(12,2) NOT NULL,
      FOREIGN KEY (orden_id)    REFERENCES ordenes_compra(id)      ON DELETE CASCADE,
      FOREIGN KEY (producto_id) REFERENCES productos(id)           ON DELETE SET NULL,
      FOREIGN KEY (variante_id) REFERENCES producto_variantes(id)  ON DELETE SET NULL
    ) ENGINE=InnoDB`);
  log('Tablas ordenes_compra y orden_compra_items');

  // ── Cupones ──────────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS cupones (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      codigo        VARCHAR(50) NOT NULL UNIQUE,
      descripcion   VARCHAR(250),
      tipo          ENUM('porcentaje','monto_fijo','envio_gratis') DEFAULT 'porcentaje',
      valor         DECIMAL(12,2) DEFAULT 0.00,
      minimo_compra DECIMAL(12,2) DEFAULT 0.00,
      usos_maximos  INT UNSIGNED DEFAULT 0,
      usos_actuales INT UNSIGNED DEFAULT 0,
      activo        TINYINT(1) DEFAULT 1,
      fecha_inicio  DATE,
      fecha_fin     DATE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla cupones');

  // ── Configuración ────────────────────────────────────────
  await root.query(`
    CREATE TABLE IF NOT EXISTS configuracion (
      clave       VARCHAR(100) PRIMARY KEY,
      valor       TEXT,
      descripcion VARCHAR(300),
      tipo        ENUM('texto','numero','booleano','json') DEFAULT 'texto',
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
  log('Tabla configuracion');

  // ── Índices ──────────────────────────────────────────────
  step('Creando índices...');
  const indices = [
    'CREATE INDEX IF NOT EXISTS idx_productos_categoria  ON productos(categoria_id)',
    'CREATE INDEX IF NOT EXISTS idx_productos_marca      ON productos(marca_id)',
    'CREATE INDEX IF NOT EXISTS idx_productos_activo     ON productos(activo)',
    'CREATE INDEX IF NOT EXISTS idx_inventario_producto  ON inventario(producto_id)',
    'CREATE INDEX IF NOT EXISTS idx_movimientos_fecha    ON movimientos_stock(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_pedidos_cliente      ON pedidos(cliente_id)',
    'CREATE INDEX IF NOT EXISTS idx_pedidos_estado       ON pedidos(estado)',
    'CREATE INDEX IF NOT EXISTS idx_pedidos_fecha        ON pedidos(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_pedido_items_prod    ON pedido_items(producto_id)',
  ];
  for (const sql of indices) {
    try { await root.query(sql); } catch (e) { /* ya existe */ }
  }
  log('Índices creados');

  // ════════════════════════════════════════════════════════
  step('Insertando datos iniciales...');
  // ════════════════════════════════════════════════════════

  // Unidades de medida
  const unidades = [
    ['Pieza','Pza'],['Kilogramo','Kg'],['Litro','Lt'],['Unidad','Und'],
    ['Par','Par'],['Docena','Doc'],['Caja','Cja'],['Paquete','Paq'],
    ['Metro','Mt'],['Gramo','Gr'],
  ];
  for (const [nombre, abrev] of unidades) {
    await root.query(
      'INSERT IGNORE INTO unidades_medida (nombre, abreviatura) VALUES (?,?)',
      [nombre, abrev]
    );
  }
  log('Unidades de medida');

  // Almacén principal
  await root.query(
    'INSERT IGNORE INTO almacenes (nombre, es_principal, activo) VALUES (?,1,1)',
    ['Almacén Principal']
  );
  log('Almacén principal');

  // Atributos
  const atributos = [
    ['Color','color'],['Talla','texto'],['Modelo','texto'],['RAM','texto'],
    ['Procesador','texto'],['Capacidad','texto'],['Sabor','texto'],['Peso','texto'],
    ['Material','texto'],['Voltaje','texto'],
  ];
  for (const [nombre, tipo] of atributos) {
    await root.query(
      'INSERT IGNORE INTO atributos (nombre, tipo) VALUES (?,?)',
      [nombre, tipo]
    );
  }
  log('Atributos flexibles');

  // Valores de Color
  const [atrColor] = await root.query('SELECT id FROM atributos WHERE nombre = "Color"');
  if (atrColor[0]) {
    const colores = [
      ['Negro','#000000'],['Blanco','#FFFFFF'],['Rojo','#FF0000'],
      ['Azul','#0000FF'],['Verde','#008000'],['Gris','#808080'],
      ['Plateado','#C0C0C0'],['Dorado','#FFD700'],['Rosado','#FFC0CB'],
      ['Amarillo','#FFFF00'],['Naranja','#FFA500'],['Marrón','#8B4513'],
    ];
    for (const [valor, hex] of colores) {
      await root.query(
        'INSERT IGNORE INTO atributo_valores (atributo_id, valor, codigo_hex) VALUES (?,?,?)',
        [atrColor[0].id, valor, hex]
      );
    }
    log('Valores de color');
  }

  // Valores de Talla
  const [atrTalla] = await root.query('SELECT id FROM atributos WHERE nombre = "Talla"');
  if (atrTalla[0]) {
    const tallas = ['XS','S','M','L','XL','XXL','XXXL','36','37','38','39','40','41','42','43','44','45'];
    for (const t of tallas) {
      await root.query(
        'INSERT IGNORE INTO atributo_valores (atributo_id, valor) VALUES (?,?)',
        [atrTalla[0].id, t]
      );
    }
    log('Tallas (ropa y calzado)');
  }

  // Valores de RAM
  const [atrRam] = await root.query('SELECT id FROM atributos WHERE nombre = "RAM"');
  if (atrRam[0]) {
    for (const r of ['4GB','8GB','16GB','32GB','64GB']) {
      await root.query('INSERT IGNORE INTO atributo_valores (atributo_id, valor) VALUES (?,?)', [atrRam[0].id, r]);
    }
    log('Valores de RAM');
  }

  // Categorías principales
  const cats = [
    ['Electrónica','electronica','Computadoras, smartphones y tecnología',null,1],
    ['Abarrotes','abarrotes','Productos de primera necesidad',null,2],
    ['Pastelería y Panadería','pasteleria-panaderia','Productos de repostería y pastelería',null,3],
    ['Ropa y Vestimenta','ropa-vestimenta','Prendas de vestir para toda la familia',null,4],
    ['Calzado','calzado','Zapatos, zapatillas y sandalias',null,5],
    ['Hogar y Decoración','hogar-decoracion','Artículos para el hogar',null,6],
    ['Deportes','deportes','Artículos y ropa deportiva',null,7],
  ];
  const catIds = {};
  for (const [nombre, slug, desc, , orden] of cats) {
    const [r] = await root.query(
      'INSERT IGNORE INTO categorias (nombre, slug, descripcion, orden) VALUES (?,?,?,?)',
      [nombre, slug, desc, orden]
    );
    const [[row]] = await root.query('SELECT id FROM categorias WHERE slug = ?', [slug]);
    if (row) catIds[slug] = row.id;
  }
  log('Categorías principales (7)');

  // Subcategorías
  const subcats = [
    ['Computadoras y Laptops','computadoras-laptops','electronica',1],
    ['Smartphones','smartphones','electronica',2],
    ['Tablets','tablets','electronica',3],
    ['Accesorios Tech','accesorios-tech','electronica',4],
    ['Audio y Sonido','audio-sonido','electronica',5],
    ['Lácteos','lacteos','abarrotes',1],
    ['Granos y Cereales','granos-cereales','abarrotes',2],
    ['Snacks y Galletas','snacks-galletas','abarrotes',3],
    ['Bebidas','bebidas','abarrotes',4],
    ['Limpieza del Hogar','limpieza-hogar','abarrotes',5],
    ['Tortas y Pasteles','tortas-pasteles','pasteleria-panaderia',1],
    ['Panes Artesanales','panes-artesanales','pasteleria-panaderia',2],
    ['Galletas y Brownies','galletas-brownies','pasteleria-panaderia',3],
    ['Camisas y Polos','camisas-polos','ropa-vestimenta',1],
    ['Pantalones y Jeans','pantalones-jeans','ropa-vestimenta',2],
    ['Ropa Interior','ropa-interior','ropa-vestimenta',3],
    ['Ropa de Niños','ropa-ninos','ropa-vestimenta',4],
    ['Zapatillas Deportivas','zapatillas-deportivas','calzado',1],
    ['Zapatos Formales','zapatos-formales','calzado',2],
    ['Sandalias','sandalias','calzado',3],
    ['Botas','botas','calzado',4],
  ];
  for (const [nombre, slug, parentSlug, orden] of subcats) {
    if (catIds[parentSlug]) {
      await root.query(
        'INSERT IGNORE INTO categorias (nombre, slug, parent_id, orden) VALUES (?,?,?,?)',
        [nombre, slug, catIds[parentSlug], orden]
      );
    }
  }
  log(`Subcategorías (${subcats.length})`);

  // Marcas
  const marcas = [
    ['Apple','apple'],['Samsung','samsung'],['Lenovo','lenovo'],['HP','hp'],
    ['Dell','dell'],['Asus','asus'],['Acer','acer'],['Sony','sony'],
    ['LG','lg'],['Nike','nike'],['Adidas','adidas'],['Reebok','reebok'],
    ['Puma','puma'],['New Balance','new-balance'],['Bata','bata'],
    ['Gloria','gloria'],['Nestlé','nestle'],['Laive','laive'],
    ['Milo','milo'],['Genérico','generico'],
  ];
  for (const [nombre, slug] of marcas) {
    await root.query(
      'INSERT IGNORE INTO marcas (nombre, slug, activo) VALUES (?,?,1)',
      [nombre, slug]
    );
  }
  log(`Marcas (${marcas.length})`);

  // Configuración inicial
  const configs = [
    ['tienda_nombre',        'Mi Tienda Online',        'Nombre de la tienda',            'texto'],
    ['tienda_moneda',        'USD',                     'Moneda principal (ISO 4217)',     'texto'],
    ['tienda_moneda_simbolo','$',                       'Símbolo de la moneda',           'texto'],
    ['tienda_pais',          'Ecuador',                 'País de operación',              'texto'],
    ['impuesto_nombre',      'IVA',                     'Nombre del impuesto',            'texto'],
    ['impuesto_porcentaje',  '15',                      '% de impuesto por defecto',      'numero'],
    ['stock_alerta_minimo',  '5',                       'Stock mínimo para alertas',      'numero'],
    ['pedido_prefijo',       'PED',                     'Prefijo para números de pedido', 'texto'],
    ['compra_prefijo',       'OC',                      'Prefijo para órdenes de compra', 'texto'],
    ['tienda_email',         'info@tiendaonline.com',   'Email de contacto',              'texto'],
    ['tienda_telefono',      '+593 99 999 9999',        'Teléfono de contacto',           'texto'],
    ['tienda_logo',          '/uploads/general/logo.png','Ruta del logo',                 'texto'],
    ['tienda_tema',          'esmeralda',               'Paleta de color de la tienda',   'texto'],
    ['tienda_color_primario','#059669',                 'Color primario personalizado',   'texto'],
    ['tienda_color_boton',   '#059669',                 'Color de botones de acción',     'texto'],
    ['tienda_estilo_boton',  'redondeado',              'Estilo de botones de la tienda', 'texto'],
    ['tienda_nav_categorias','[]',                      'Categorías en barra superior',   'json'],
  ];
  for (const [clave, valor, desc, tipo] of configs) {
    await root.query(
      'INSERT IGNORE INTO configuracion (clave, valor, descripcion, tipo) VALUES (?,?,?,?)',
      [clave, valor, desc, tipo]
    );
  }
  log('Configuración inicial de la tienda');

  // ── Usuario administrador ────────────────────────────────
  step('Creando usuario administrador...');
  const hash = await bcrypt.hash('Admin123!', 10);
  await root.query(`
    INSERT INTO usuarios (nombre, email, password_hash, rol)
    VALUES ('Administrador', 'admin@tiendaonline.com', ?, 'admin')
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
    [hash]
  );
  log('Usuario admin creado');

  // ── Cliente de prueba ────────────────────────────────────
  step('Creando cliente de prueba...');
  const hashCliente = await bcrypt.hash('Cliente123!', 10);
  await root.query(`
    INSERT INTO clientes (codigo, nombres, apellidos, email, password_hash, telefono, activo)
    VALUES ('CLI-DEMO', 'Juan', 'García', 'cliente@demo.com', ?, '999888777', 1)
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
    [hashCliente]
  );
  log('Cliente demo: cliente@demo.com / Cliente123!');

  // ── Productos de demostración ────────────────────────────
  step('Insertando productos de demostración...');
  const [[almacen]] = await root.query('SELECT id FROM almacenes WHERE es_principal=1 LIMIT 1');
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

  for (const p of demoProd) {
    const [[cat]] = await root.query('SELECT id FROM categorias WHERE nombre = ? LIMIT 1', [p.categoria]);
    const [[mar]] = p.marca
      ? await root.query('SELECT id FROM marcas WHERE nombre = ? LIMIT 1', [p.marca])
      : [[null]];
    const [[uni]] = await root.query('SELECT id FROM unidades_medida WHERE abreviatura = "UND" LIMIT 1');

    const [ins] = await root.query(`
      INSERT IGNORE INTO productos
        (nombre, slug, codigo, categoria_id, marca_id, unidad_id,
         precio_costo, precio_venta, precio_oferta, descripcion_corta, destacado, activo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`,
      [p.nombre, p.slug, p.codigo, cat?.id||null, mar?.id||null, uni?.id||null,
       p.precio_costo, p.precio_venta, p.precio_oferta||null, p.descripcion_corta, p.destacado]
    );

    if (ins.insertId) {
      // Insertar/actualizar inventario
      await root.query(
        'INSERT IGNORE INTO inventario (producto_id, almacen_id, stock_actual, stock_minimo) VALUES (?,?,?,5)',
        [ins.insertId, almacenId, p.stock]
      );
      // Obtener el inventario_id recién creado
      const [[inv]] = await root.query(
        'SELECT id FROM inventario WHERE producto_id = ? AND almacen_id = ? LIMIT 1',
        [ins.insertId, almacenId]
      );
      if (inv) {
        await root.query(
          `INSERT INTO movimientos_stock
             (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, observacion)
           VALUES (?,'entrada',?,0,?,'Stock inicial setup')`,
          [inv.id, p.stock, p.stock]
        );
      }
    }
  }
  log('Productos de demostración insertados (8 productos)');

  await root.end();

  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║          ✅  SETUP COMPLETADO               ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║  Base de datos: tiendaonline_crm            ║');
  console.log('║  Email:   admin@tiendaonline.com            ║');
  console.log('║  Password: Admin123!                        ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║  Ahora reinicia el backend:  npm run dev    ║');
  console.log('╚══════════════════════════════════════════════╝\n');
}

run().catch(err => {
  console.error('\n❌ Error durante el setup:', err.message);
  console.error('   Verifica que MySQL esté corriendo y que las credenciales en .env sean correctas.\n');
  process.exit(1);
});
