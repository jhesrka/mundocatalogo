/**
 * Esquema completo PostgreSQL (24 tablas + índices) — idempotente
 */
const TABLES = [
  `CREATE TABLE IF NOT EXISTS categorias (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL,
    slug        VARCHAR(120) NOT NULL UNIQUE,
    descripcion TEXT,
    imagen_url  VARCHAR(500),
    parent_id   INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
    orden       INTEGER DEFAULT 0,
    activo      SMALLINT DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS marcas (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL UNIQUE,
    slug        VARCHAR(120) NOT NULL UNIQUE,
    logo_url    VARCHAR(500),
    descripcion TEXT,
    activo      SMALLINT DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS unidades_medida (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(60) NOT NULL UNIQUE,
    abreviatura VARCHAR(15) NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS usuarios (
    id            SERIAL PRIMARY KEY,
    nombre        VARCHAR(150) NOT NULL,
    email         VARCHAR(200) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol           VARCHAR(20) DEFAULT 'vendedor' CHECK (rol IN ('admin','vendedor','almacenero','supervisor')),
    foto_url      VARCHAR(500),
    activo        SMALLINT DEFAULT 1,
    ultimo_acceso TIMESTAMP NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS productos (
    id                SERIAL PRIMARY KEY,
    codigo            VARCHAR(60) NOT NULL UNIQUE,
    codigo_barras     VARCHAR(60) UNIQUE,
    nombre            VARCHAR(250) NOT NULL,
    slug              VARCHAR(250) NOT NULL UNIQUE,
    descripcion       TEXT,
    descripcion_corta VARCHAR(500),
    categoria_id      INTEGER NOT NULL REFERENCES categorias(id),
    marca_id          INTEGER REFERENCES marcas(id) ON DELETE SET NULL,
    unidad_id         INTEGER REFERENCES unidades_medida(id) ON DELETE SET NULL,
    precio_costo      NUMERIC(12,2) DEFAULT 0.00,
    precio_venta      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    precio_oferta     NUMERIC(12,2),
    impuesto_pct      NUMERIC(5,2) DEFAULT 0.00,
    tiene_variantes   SMALLINT DEFAULT 0,
    imagen_principal  VARCHAR(500),
    peso_kg           NUMERIC(8,3),
    requiere_receta   SMALLINT DEFAULT 0,
    es_perecedero     SMALLINT DEFAULT 0,
    activo            SMALLINT DEFAULT 1,
    destacado         SMALLINT DEFAULT 0,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS producto_imagenes (
    id          SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    alt_text    VARCHAR(250),
    orden       INTEGER DEFAULT 0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS atributos (
    id         SERIAL PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL UNIQUE,
    tipo       VARCHAR(20) DEFAULT 'texto' CHECK (tipo IN ('texto','numero','color','booleano')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS atributo_valores (
    id          SERIAL PRIMARY KEY,
    atributo_id INTEGER NOT NULL REFERENCES atributos(id) ON DELETE CASCADE,
    valor       VARCHAR(200) NOT NULL,
    codigo_hex  VARCHAR(10),
    UNIQUE (atributo_id, valor)
  )`,

  `CREATE TABLE IF NOT EXISTS producto_variantes (
    id            SERIAL PRIMARY KEY,
    producto_id   INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    sku_variante  VARCHAR(100) NOT NULL UNIQUE,
    codigo_barras VARCHAR(100),
    precio_costo  NUMERIC(12,2),
    precio_venta  NUMERIC(12,2),
    precio_oferta NUMERIC(12,2),
    imagen_url    VARCHAR(500),
    activo        SMALLINT DEFAULT 1,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS variante_atributos (
    variante_id       INTEGER NOT NULL REFERENCES producto_variantes(id) ON DELETE CASCADE,
    atributo_valor_id INTEGER NOT NULL REFERENCES atributo_valores(id) ON DELETE CASCADE,
    PRIMARY KEY (variante_id, atributo_valor_id)
  )`,

  `CREATE TABLE IF NOT EXISTS almacenes (
    id           SERIAL PRIMARY KEY,
    nombre       VARCHAR(150) NOT NULL UNIQUE,
    direccion    VARCHAR(300),
    telefono     VARCHAR(30),
    es_principal SMALLINT DEFAULT 0,
    activo       SMALLINT DEFAULT 1,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS inventario (
    id           SERIAL PRIMARY KEY,
    producto_id  INTEGER REFERENCES productos(id) ON DELETE CASCADE,
    variante_id  INTEGER REFERENCES producto_variantes(id) ON DELETE CASCADE,
    almacen_id   INTEGER NOT NULL REFERENCES almacenes(id),
    stock_actual NUMERIC(12,3) DEFAULT 0,
    stock_minimo NUMERIC(12,3) DEFAULT 0,
    stock_maximo NUMERIC(12,3),
    ubicacion    VARCHAR(100),
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS movimientos_stock (
    id              SERIAL PRIMARY KEY,
    inventario_id   INTEGER NOT NULL REFERENCES inventario(id),
    tipo            VARCHAR(20) NOT NULL CHECK (tipo IN ('entrada','salida','ajuste','devolucion','transferencia')),
    cantidad        NUMERIC(12,3) NOT NULL,
    stock_anterior  NUMERIC(12,3) NOT NULL,
    stock_nuevo     NUMERIC(12,3) NOT NULL,
    precio_unitario NUMERIC(12,2),
    referencia_tipo VARCHAR(50),
    referencia_id   INTEGER,
    observacion     TEXT,
    usuario_id      INTEGER,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS clientes (
    id               SERIAL PRIMARY KEY,
    codigo           VARCHAR(30) UNIQUE,
    tipo             VARCHAR(20) DEFAULT 'persona' CHECK (tipo IN ('persona','empresa')),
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
    genero           VARCHAR(10) CHECK (genero IN ('M','F','otro')),
    foto_url         VARCHAR(500),
    notas            TEXT,
    password_hash    VARCHAR(255),
    activo           SMALLINT DEFAULT 1,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS pedidos (
    id              SERIAL PRIMARY KEY,
    numero          VARCHAR(30) NOT NULL UNIQUE,
    cliente_id      INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
    usuario_id      INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    almacen_id      INTEGER REFERENCES almacenes(id) ON DELETE SET NULL,
    estado          VARCHAR(20) DEFAULT 'borrador' CHECK (estado IN ('borrador','confirmado','en_proceso','enviado','entregado','cancelado','devuelto')),
    tipo_venta      VARCHAR(20) DEFAULT 'tienda' CHECK (tipo_venta IN ('tienda','online','telefono','delivery')),
    subtotal        NUMERIC(12,2) DEFAULT 0.00,
    descuento_pct   NUMERIC(5,2) DEFAULT 0.00,
    descuento_monto NUMERIC(12,2) DEFAULT 0.00,
    impuesto_monto  NUMERIC(12,2) DEFAULT 0.00,
    costo_envio     NUMERIC(12,2) DEFAULT 0.00,
    total           NUMERIC(12,2) DEFAULT 0.00,
    moneda          VARCHAR(5) DEFAULT 'USD',
    metodo_pago     VARCHAR(20) DEFAULT 'efectivo' CHECK (metodo_pago IN ('efectivo','tarjeta','transferencia','yape','plin','credito','otro')),
    estado_pago     VARCHAR(20) DEFAULT 'pendiente' CHECK (estado_pago IN ('pendiente','pagado','parcial','anulado')),
    direccion_envio TEXT,
    notas           TEXT,
    fecha_entrega   DATE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS pedido_items (
    id              SERIAL PRIMARY KEY,
    pedido_id       INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id     INTEGER REFERENCES productos(id) ON DELETE SET NULL,
    variante_id     INTEGER REFERENCES producto_variantes(id) ON DELETE SET NULL,
    nombre_producto VARCHAR(300) NOT NULL,
    sku             VARCHAR(100),
    cantidad        NUMERIC(12,3) NOT NULL,
    precio_unitario NUMERIC(12,2) NOT NULL,
    descuento_pct   NUMERIC(5,2) DEFAULT 0.00,
    precio_final    NUMERIC(12,2) NOT NULL,
    impuesto_pct    NUMERIC(5,2) DEFAULT 0.00,
    subtotal        NUMERIC(12,2) NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS pedido_notas (
    id         SERIAL PRIMARY KEY,
    pedido_id  INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    usuario_id INTEGER,
    tipo       VARCHAR(20) DEFAULT 'interna' CHECK (tipo IN ('interna','cliente','sistema')),
    contenido  TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS pedido_historial (
    id             SERIAL PRIMARY KEY,
    pedido_id      INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    usuario_id     INTEGER,
    estado_antes   VARCHAR(30),
    estado_despues VARCHAR(30),
    pago_antes     VARCHAR(30),
    pago_despues   VARCHAR(30),
    observacion    TEXT,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS proveedores (
    id              SERIAL PRIMARY KEY,
    codigo          VARCHAR(30) UNIQUE,
    nombre          VARCHAR(200) NOT NULL,
    ruc_nit         VARCHAR(30),
    email           VARCHAR(200),
    telefono        VARCHAR(30),
    direccion       VARCHAR(300),
    contacto_nombre VARCHAR(150),
    notas           TEXT,
    activo          SMALLINT DEFAULT 1,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS ordenes_compra (
    id             SERIAL PRIMARY KEY,
    numero         VARCHAR(30) NOT NULL UNIQUE,
    proveedor_id   INTEGER REFERENCES proveedores(id) ON DELETE SET NULL,
    usuario_id     INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    almacen_id     INTEGER REFERENCES almacenes(id) ON DELETE SET NULL,
    estado         VARCHAR(20) DEFAULT 'borrador' CHECK (estado IN ('borrador','enviada','recibida_parcial','recibida','cancelada')),
    total          NUMERIC(12,2) DEFAULT 0.00,
    notas          TEXT,
    fecha_esperada DATE,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS orden_compra_items (
    id                SERIAL PRIMARY KEY,
    orden_id          INTEGER NOT NULL REFERENCES ordenes_compra(id) ON DELETE CASCADE,
    producto_id       INTEGER REFERENCES productos(id) ON DELETE SET NULL,
    variante_id       INTEGER REFERENCES producto_variantes(id) ON DELETE SET NULL,
    cantidad_pedida   NUMERIC(12,3) NOT NULL,
    cantidad_recibida NUMERIC(12,3) DEFAULT 0,
    precio_unitario   NUMERIC(12,2) NOT NULL,
    subtotal          NUMERIC(12,2) NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS cupones (
    id            SERIAL PRIMARY KEY,
    codigo        VARCHAR(50) NOT NULL UNIQUE,
    descripcion   VARCHAR(250),
    tipo          VARCHAR(20) DEFAULT 'porcentaje' CHECK (tipo IN ('porcentaje','monto_fijo','envio_gratis')),
    valor         NUMERIC(12,2) DEFAULT 0.00,
    minimo_compra NUMERIC(12,2) DEFAULT 0.00,
    usos_maximos  INTEGER DEFAULT 0,
    usos_actuales INTEGER DEFAULT 0,
    activo        SMALLINT DEFAULT 1,
    fecha_inicio  DATE,
    fecha_fin     DATE,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS valoraciones (
    id           SERIAL PRIMARY KEY,
    producto_id  INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    cliente_id   INTEGER NOT NULL,
    pedido_id    INTEGER,
    puntuacion   SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    titulo       VARCHAR(120),
    comentario   TEXT,
    estado       VARCHAR(20) DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobada','rechazada')),
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (producto_id, cliente_id)
  )`,

  `CREATE TABLE IF NOT EXISTS configuracion (
    clave       VARCHAR(100) PRIMARY KEY,
    valor       TEXT,
    descripcion VARCHAR(300),
    tipo        VARCHAR(20) DEFAULT 'texto' CHECK (tipo IN ('texto','numero','booleano','json')),
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id          SERIAL PRIMARY KEY,
    usuario_id  INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    endpoint    VARCHAR(500) NOT NULL UNIQUE,
    p256dh      VARCHAR(255) NOT NULL,
    auth        VARCHAR(255) NOT NULL,
    user_agent  VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
];

const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_productos_categoria  ON productos(categoria_id)',
  'CREATE INDEX IF NOT EXISTS idx_productos_marca      ON productos(marca_id)',
  'CREATE INDEX IF NOT EXISTS idx_productos_activo     ON productos(activo)',
  'CREATE INDEX IF NOT EXISTS idx_inventario_producto  ON inventario(producto_id)',
  'CREATE INDEX IF NOT EXISTS idx_movimientos_fecha    ON movimientos_stock(created_at)',
  'CREATE INDEX IF NOT EXISTS idx_pedidos_cliente      ON pedidos(cliente_id)',
  'CREATE INDEX IF NOT EXISTS idx_pedidos_estado       ON pedidos(estado)',
  'CREATE INDEX IF NOT EXISTS idx_pedidos_fecha        ON pedidos(created_at)',
  'CREATE INDEX IF NOT EXISTS idx_pedido_items_prod    ON pedido_items(producto_id)',
  'CREATE INDEX IF NOT EXISTS idx_pedido_notas_ped     ON pedido_notas(pedido_id)',
  'CREATE INDEX IF NOT EXISTS idx_pedido_hist_ped      ON pedido_historial(pedido_id)',
];

module.exports = { TABLES, INDEXES };
