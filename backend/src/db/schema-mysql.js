/**
 * Esquema completo MySQL (24 tablas + índices) — idempotente
 */
const TABLES = [
  `CREATE TABLE IF NOT EXISTS categorias (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS marcas (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL UNIQUE,
    slug        VARCHAR(120) NOT NULL UNIQUE,
    logo_url    VARCHAR(500),
    descripcion TEXT,
    activo      TINYINT(1) DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS unidades_medida (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(60) NOT NULL UNIQUE,
    abreviatura VARCHAR(15) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS usuarios (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS productos (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS producto_imagenes (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    producto_id INT UNSIGNED NOT NULL,
    url         VARCHAR(500) NOT NULL,
    alt_text    VARCHAR(250),
    orden       INT UNSIGNED DEFAULT 0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS atributos (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL UNIQUE,
    tipo       ENUM('texto','numero','color','booleano') DEFAULT 'texto',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS atributo_valores (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    atributo_id INT UNSIGNED NOT NULL,
    valor       VARCHAR(200) NOT NULL,
    codigo_hex  VARCHAR(10),
    UNIQUE KEY uq_attr_val (atributo_id, valor),
    FOREIGN KEY (atributo_id) REFERENCES atributos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS producto_variantes (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS variante_atributos (
    variante_id       INT UNSIGNED NOT NULL,
    atributo_valor_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (variante_id, atributo_valor_id),
    FOREIGN KEY (variante_id)       REFERENCES producto_variantes(id) ON DELETE CASCADE,
    FOREIGN KEY (atributo_valor_id) REFERENCES atributo_valores(id)   ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS almacenes (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre       VARCHAR(150) NOT NULL UNIQUE,
    direccion    VARCHAR(300),
    telefono     VARCHAR(30),
    es_principal TINYINT(1) DEFAULT 0,
    activo       TINYINT(1) DEFAULT 1,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS inventario (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS movimientos_stock (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS clientes (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS pedidos (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS pedido_items (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS pedido_notas (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id  INT UNSIGNED NOT NULL,
    usuario_id INT UNSIGNED NULL,
    tipo       ENUM('interna','cliente','sistema') DEFAULT 'interna',
    contenido  TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS pedido_historial (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id      INT UNSIGNED NOT NULL,
    usuario_id     INT UNSIGNED NULL,
    estado_antes   VARCHAR(30),
    estado_despues VARCHAR(30),
    pago_antes     VARCHAR(30),
    pago_despues   VARCHAR(30),
    observacion    TEXT,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS proveedores (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS ordenes_compra (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS orden_compra_items (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS cupones (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS valoraciones (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    producto_id  INT UNSIGNED NOT NULL,
    cliente_id   INT UNSIGNED NOT NULL,
    pedido_id    INT UNSIGNED,
    puntuacion   TINYINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    titulo       VARCHAR(120),
    comentario   TEXT,
    estado       ENUM('pendiente','aprobada','rechazada') DEFAULT 'pendiente',
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_val (producto_id, cliente_id),
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS configuracion (
    clave       VARCHAR(100) PRIMARY KEY,
    valor       TEXT,
    descripcion VARCHAR(300),
    tipo        ENUM('texto','numero','booleano','json') DEFAULT 'texto',
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id  INT UNSIGNED NULL,
    endpoint    VARCHAR(500) NOT NULL UNIQUE,
    p256dh      VARCHAR(255) NOT NULL,
    auth        VARCHAR(255) NOT NULL,
    user_agent  VARCHAR(255) NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

const INDEXES = [
  'CREATE INDEX idx_productos_categoria  ON productos(categoria_id)',
  'CREATE INDEX idx_productos_marca      ON productos(marca_id)',
  'CREATE INDEX idx_productos_activo     ON productos(activo)',
  'CREATE INDEX idx_inventario_producto  ON inventario(producto_id)',
  'CREATE INDEX idx_movimientos_fecha    ON movimientos_stock(created_at)',
  'CREATE INDEX idx_pedidos_cliente      ON pedidos(cliente_id)',
  'CREATE INDEX idx_pedidos_estado       ON pedidos(estado)',
  'CREATE INDEX idx_pedidos_fecha        ON pedidos(created_at)',
  'CREATE INDEX idx_pedido_items_prod    ON pedido_items(producto_id)',
  'CREATE INDEX idx_pedido_notas_ped     ON pedido_notas(pedido_id)',
  'CREATE INDEX idx_pedido_hist_ped      ON pedido_historial(pedido_id)',
];

module.exports = { TABLES, INDEXES };
