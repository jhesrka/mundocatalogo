-- ============================================================
--  TIENDA ONLINE CRM — Esquema de Base de Datos MySQL
--  Base de datos: tiendaonline_crm
--  Versión: 1.0  |  Fecha: 2026-05-02
-- ============================================================

CREATE DATABASE IF NOT EXISTS tiendaonline_crm
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE tiendaonline_crm;

-- ------------------------------------------------------------
-- 1. CATEGORÍAS (Jerarquía: Electrónica > Computadoras > Laptops)
-- ------------------------------------------------------------
CREATE TABLE categorias (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(120) NOT NULL,
  slug          VARCHAR(120) NOT NULL UNIQUE,
  descripcion   TEXT,
  imagen_url    VARCHAR(500),
  parent_id     INT UNSIGNED NULL,
  orden         INT UNSIGNED DEFAULT 0,
  activo        TINYINT(1) DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES categorias(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. MARCAS
-- ------------------------------------------------------------
CREATE TABLE marcas (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(120) NOT NULL UNIQUE,
  slug          VARCHAR(120) NOT NULL UNIQUE,
  logo_url      VARCHAR(500),
  descripcion   TEXT,
  activo        TINYINT(1) DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. UNIDADES DE MEDIDA
-- ------------------------------------------------------------
CREATE TABLE unidades_medida (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(60) NOT NULL,  -- 'Pieza', 'Kg', 'Litro', 'Par', 'Docena'
  abreviatura   VARCHAR(15) NOT NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. PRODUCTOS (Tabla principal)
-- ------------------------------------------------------------
CREATE TABLE productos (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo          VARCHAR(60) NOT NULL UNIQUE,       -- SKU / código interno
  codigo_barras   VARCHAR(60) UNIQUE,
  nombre          VARCHAR(250) NOT NULL,
  slug            VARCHAR(250) NOT NULL UNIQUE,
  descripcion     TEXT,
  descripcion_corta VARCHAR(500),
  categoria_id    INT UNSIGNED NOT NULL,
  marca_id        INT UNSIGNED,
  unidad_id       INT UNSIGNED,
  precio_costo    DECIMAL(12,2) DEFAULT 0.00,
  precio_venta    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  precio_oferta   DECIMAL(12,2),
  impuesto_pct    DECIMAL(5,2) DEFAULT 0.00,        -- % de impuesto (IVA, etc.)
  tiene_variantes TINYINT(1) DEFAULT 0,             -- 0=producto simple, 1=con variantes
  imagen_principal VARCHAR(500),
  peso_kg         DECIMAL(8,3),
  requiere_receta TINYINT(1) DEFAULT 0,             -- para productos especiales
  es_perecedero   TINYINT(1) DEFAULT 0,
  activo          TINYINT(1) DEFAULT 1,
  destacado       TINYINT(1) DEFAULT 0,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id),
  FOREIGN KEY (marca_id)     REFERENCES marcas(id)  ON DELETE SET NULL,
  FOREIGN KEY (unidad_id)    REFERENCES unidades_medida(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. IMÁGENES DE PRODUCTOS
-- ------------------------------------------------------------
CREATE TABLE producto_imagenes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id INT UNSIGNED NOT NULL,
  url         VARCHAR(500) NOT NULL,
  alt_text    VARCHAR(250),
  orden       INT UNSIGNED DEFAULT 0,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. ATRIBUTOS FLEXIBLES (Color, Talla, Sabor, Procesador, RAM…)
-- ------------------------------------------------------------
CREATE TABLE atributos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(100) NOT NULL UNIQUE,  -- 'Color', 'Talla', 'RAM', 'Sabor'
  tipo        ENUM('texto','numero','color','booleano') DEFAULT 'texto',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE atributo_valores (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  atributo_id  INT UNSIGNED NOT NULL,
  valor        VARCHAR(200) NOT NULL,
  codigo_hex   VARCHAR(10),               -- Para atributos de tipo color (#FF0000)
  FOREIGN KEY (atributo_id) REFERENCES atributos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. VARIANTES DE PRODUCTO (Laptop Azul 16GB, Zapato Rojo Talla 42…)
-- ------------------------------------------------------------
CREATE TABLE producto_variantes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id     INT UNSIGNED NOT NULL,
  sku_variante    VARCHAR(100) NOT NULL UNIQUE,
  codigo_barras   VARCHAR(100),
  precio_costo    DECIMAL(12,2),
  precio_venta    DECIMAL(12,2),
  precio_oferta   DECIMAL(12,2),
  imagen_url      VARCHAR(500),
  activo          TINYINT(1) DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Qué atributos/valores tiene cada variante
CREATE TABLE variante_atributos (
  variante_id      INT UNSIGNED NOT NULL,
  atributo_valor_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (variante_id, atributo_valor_id),
  FOREIGN KEY (variante_id)       REFERENCES producto_variantes(id) ON DELETE CASCADE,
  FOREIGN KEY (atributo_valor_id) REFERENCES atributo_valores(id)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. ALMACENES / SUCURSALES
-- ------------------------------------------------------------
CREATE TABLE almacenes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(150) NOT NULL,
  direccion   VARCHAR(300),
  telefono    VARCHAR(30),
  es_principal TINYINT(1) DEFAULT 0,
  activo      TINYINT(1) DEFAULT 1,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. INVENTARIO (Stock por producto/variante y almacén)
-- ------------------------------------------------------------
CREATE TABLE inventario (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  producto_id     INT UNSIGNED,
  variante_id     INT UNSIGNED,
  almacen_id      INT UNSIGNED NOT NULL,
  stock_actual    DECIMAL(12,3) DEFAULT 0,
  stock_minimo    DECIMAL(12,3) DEFAULT 0,   -- Para alertas
  stock_maximo    DECIMAL(12,3),
  ubicacion       VARCHAR(100),              -- Pasillo/Estante/Posición
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (producto_id) REFERENCES productos(id)          ON DELETE CASCADE,
  FOREIGN KEY (variante_id) REFERENCES producto_variantes(id) ON DELETE CASCADE,
  FOREIGN KEY (almacen_id)  REFERENCES almacenes(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. MOVIMIENTOS DE STOCK (Kardex / Historial)
-- ------------------------------------------------------------
CREATE TABLE movimientos_stock (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  inventario_id   INT UNSIGNED NOT NULL,
  tipo            ENUM('entrada','salida','ajuste','devolucion','transferencia') NOT NULL,
  cantidad        DECIMAL(12,3) NOT NULL,
  stock_anterior  DECIMAL(12,3) NOT NULL,
  stock_nuevo     DECIMAL(12,3) NOT NULL,
  precio_unitario DECIMAL(12,2),
  referencia_tipo VARCHAR(50),      -- 'compra', 'venta', 'ajuste_manual'
  referencia_id   INT UNSIGNED,     -- ID del pedido, compra, etc.
  observacion     TEXT,
  usuario_id      INT UNSIGNED,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (inventario_id) REFERENCES inventario(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 11. CLIENTES
-- ------------------------------------------------------------
CREATE TABLE clientes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo          VARCHAR(30) UNIQUE,
  tipo            ENUM('persona','empresa') DEFAULT 'persona',
  nombres         VARCHAR(150),
  apellidos       VARCHAR(150),
  razon_social    VARCHAR(200),
  ruc_nit_dni     VARCHAR(30) UNIQUE,
  email           VARCHAR(200) UNIQUE,
  telefono        VARCHAR(30),
  telefono2       VARCHAR(30),
  direccion       VARCHAR(300),
  ciudad          VARCHAR(100),
  pais            VARCHAR(100) DEFAULT 'Ecuador',
  fecha_nacimiento DATE,
  genero          ENUM('M','F','otro'),
  foto_url        VARCHAR(500),
  notas           TEXT,
  activo          TINYINT(1) DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 12. USUARIOS DEL SISTEMA (Admin, Vendedor, Almacenero)
-- ------------------------------------------------------------
CREATE TABLE usuarios (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre          VARCHAR(150) NOT NULL,
  email           VARCHAR(200) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  rol             ENUM('admin','vendedor','almacenero','supervisor') DEFAULT 'vendedor',
  foto_url        VARCHAR(500),
  activo          TINYINT(1) DEFAULT 1,
  ultimo_acceso   TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 13. PEDIDOS / VENTAS
-- ------------------------------------------------------------
CREATE TABLE pedidos (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero          VARCHAR(30) NOT NULL UNIQUE,    -- PED-2026-000001
  cliente_id      INT UNSIGNED,
  usuario_id      INT UNSIGNED,                   -- Vendedor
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
  FOREIGN KEY (cliente_id)  REFERENCES clientes(id)  ON DELETE SET NULL,
  FOREIGN KEY (usuario_id)  REFERENCES usuarios(id)  ON DELETE SET NULL,
  FOREIGN KEY (almacen_id)  REFERENCES almacenes(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 14. DETALLE DE PEDIDOS
-- ------------------------------------------------------------
CREATE TABLE pedido_items (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id       INT UNSIGNED NOT NULL,
  producto_id     INT UNSIGNED,
  variante_id     INT UNSIGNED,
  nombre_producto VARCHAR(300) NOT NULL,     -- Snapshot del nombre al momento de la venta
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
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 15. PROVEEDORES
-- ------------------------------------------------------------
CREATE TABLE proveedores (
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
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 16. ÓRDENES DE COMPRA (a Proveedores)
-- ------------------------------------------------------------
CREATE TABLE ordenes_compra (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero          VARCHAR(30) NOT NULL UNIQUE,
  proveedor_id    INT UNSIGNED,
  usuario_id      INT UNSIGNED,
  almacen_id      INT UNSIGNED,
  estado          ENUM('borrador','enviada','recibida_parcial','recibida','cancelada') DEFAULT 'borrador',
  total           DECIMAL(12,2) DEFAULT 0.00,
  notas           TEXT,
  fecha_esperada  DATE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE SET NULL,
  FOREIGN KEY (usuario_id)   REFERENCES usuarios(id)    ON DELETE SET NULL,
  FOREIGN KEY (almacen_id)   REFERENCES almacenes(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE orden_compra_items (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  orden_id        INT UNSIGNED NOT NULL,
  producto_id     INT UNSIGNED,
  variante_id     INT UNSIGNED,
  cantidad_pedida DECIMAL(12,3) NOT NULL,
  cantidad_recibida DECIMAL(12,3) DEFAULT 0,
  precio_unitario DECIMAL(12,2) NOT NULL,
  subtotal        DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (orden_id)    REFERENCES ordenes_compra(id)      ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id)           ON DELETE SET NULL,
  FOREIGN KEY (variante_id) REFERENCES producto_variantes(id)  ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 17. CUPONES / DESCUENTOS
-- ------------------------------------------------------------
CREATE TABLE cupones (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo          VARCHAR(50) NOT NULL UNIQUE,
  descripcion     VARCHAR(250),
  tipo            ENUM('porcentaje','monto_fijo','envio_gratis') DEFAULT 'porcentaje',
  valor           DECIMAL(12,2) DEFAULT 0.00,
  minimo_compra   DECIMAL(12,2) DEFAULT 0.00,
  usos_maximos    INT UNSIGNED DEFAULT 0,    -- 0 = ilimitado
  usos_actuales   INT UNSIGNED DEFAULT 0,
  activo          TINYINT(1) DEFAULT 1,
  fecha_inicio    DATE,
  fecha_fin       DATE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 18. CONFIGURACIÓN GENERAL DE LA TIENDA
-- ------------------------------------------------------------
CREATE TABLE configuracion (
  clave       VARCHAR(100) PRIMARY KEY,
  valor       TEXT,
  descripcion VARCHAR(300),
  tipo        ENUM('texto','numero','booleano','json') DEFAULT 'texto',
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
--  ÍNDICES ADICIONALES PARA PERFORMANCE
-- ============================================================
CREATE INDEX idx_productos_categoria  ON productos(categoria_id);
CREATE INDEX idx_productos_marca      ON productos(marca_id);
CREATE INDEX idx_productos_activo     ON productos(activo);
CREATE INDEX idx_productos_destacado  ON productos(destacado);
CREATE INDEX idx_inventario_producto  ON inventario(producto_id);
CREATE INDEX idx_inventario_variante  ON inventario(variante_id);
CREATE INDEX idx_movimientos_fecha    ON movimientos_stock(created_at);
CREATE INDEX idx_pedidos_cliente      ON pedidos(cliente_id);
CREATE INDEX idx_pedidos_estado       ON pedidos(estado);
CREATE INDEX idx_pedidos_fecha        ON pedidos(created_at);
CREATE INDEX idx_pedido_items_pedido  ON pedido_items(pedido_id);
CREATE INDEX idx_pedido_items_prod    ON pedido_items(producto_id);

-- ============================================================
--  DATOS INICIALES (SEED)
-- ============================================================

-- Unidades de medida base
INSERT INTO unidades_medida (nombre, abreviatura) VALUES
  ('Pieza',   'Pza'),
  ('Kilogramo','Kg'),
  ('Litro',   'Lt'),
  ('Unidad',  'Und'),
  ('Par',     'Par'),
  ('Docena',  'Doc'),
  ('Caja',    'Cja'),
  ('Paquete', 'Paq'),
  ('Metro',   'Mt'),
  ('Gramo',   'Gr');

-- Almacén principal
INSERT INTO almacenes (nombre, es_principal, activo) VALUES
  ('Almacén Principal', 1, 1);

-- Atributos flexibles base
INSERT INTO atributos (nombre, tipo) VALUES
  ('Color',     'color'),
  ('Talla',     'texto'),
  ('Modelo',    'texto'),
  ('RAM',       'texto'),
  ('Procesador','texto'),
  ('Capacidad', 'texto'),
  ('Sabor',     'texto'),
  ('Peso',      'texto');

-- Valores de Color
INSERT INTO atributo_valores (atributo_id, valor, codigo_hex) VALUES
  (1, 'Negro',    '#000000'),
  (1, 'Blanco',   '#FFFFFF'),
  (1, 'Rojo',     '#FF0000'),
  (1, 'Azul',     '#0000FF'),
  (1, 'Verde',    '#008000'),
  (1, 'Gris',     '#808080'),
  (1, 'Plateado', '#C0C0C0'),
  (1, 'Dorado',   '#FFD700'),
  (1, 'Rosado',   '#FFC0CB'),
  (1, 'Amarillo', '#FFFF00');

-- Valores de Talla (ropa/calzado)
INSERT INTO atributo_valores (atributo_id, valor) VALUES
  (2, 'XS'), (2, 'S'), (2, 'M'), (2, 'L'), (2, 'XL'), (2, 'XXL'),
  (2, '36'), (2, '37'), (2, '38'), (2, '39'), (2, '40'),
  (2, '41'), (2, '42'), (2, '43'), (2, '44'), (2, '45');

-- Categorías principales
INSERT INTO categorias (nombre, slug, descripcion, parent_id, orden) VALUES
  ('Electrónica',          'electronica',           'Productos electrónicos y tecnología', NULL, 1),
  ('Abarrotes',            'abarrotes',             'Productos de primera necesidad',       NULL, 2),
  ('Pastelería y Panadería','pasteleria-panaderia',  'Productos de repostería y pastelería', NULL, 3),
  ('Ropa y Vestimenta',    'ropa-vestimenta',        'Prendas de vestir para toda la familia',NULL, 4),
  ('Calzado',              'calzado',                'Zapatos, zapatillas y sandalias',      NULL, 5),
  ('Hogar y Decoración',   'hogar-decoracion',       'Artículos para el hogar',              NULL, 6);

-- Subcategorías de Electrónica
INSERT INTO categorias (nombre, slug, parent_id, orden) VALUES
  ('Computadoras y Laptops', 'computadoras-laptops',  1, 1),
  ('Smartphones',            'smartphones',            1, 2),
  ('Tablets',                'tablets',                1, 3),
  ('Accesorios Tech',        'accesorios-tech',        1, 4),
  ('Audio y Sonido',         'audio-sonido',           1, 5);

-- Subcategorías de Abarrotes
INSERT INTO categorias (nombre, slug, parent_id, orden) VALUES
  ('Lácteos',               'lacteos',               2, 1),
  ('Granos y Cereales',     'granos-cereales',        2, 2),
  ('Snacks y Galletas',     'snacks-galletas',        2, 3),
  ('Bebidas',               'bebidas',                2, 4),
  ('Limpieza y Hogar',      'limpieza-hogar',         2, 5);

-- Subcategorías de Calzado
INSERT INTO categorias (nombre, slug, parent_id, orden) VALUES
  ('Zapatillas Deportivas', 'zapatillas-deportivas', 5, 1),
  ('Zapatos Formales',      'zapatos-formales',       5, 2),
  ('Sandalias',             'sandalias',              5, 3),
  ('Botas',                 'botas',                  5, 4);

-- Marcas ejemplo
INSERT INTO marcas (nombre, slug, activo) VALUES
  ('Apple',       'apple',       1),
  ('Samsung',     'samsung',     1),
  ('Lenovo',      'lenovo',      1),
  ('HP',          'hp',          1),
  ('Dell',        'dell',        1),
  ('Nike',        'nike',        1),
  ('Adidas',      'adidas',      1),
  ('Reebok',      'reebok',      1),
  ('Genérico',    'generico',    1),
  ('Gloria',      'gloria',      1),
  ('Nestlé',      'nestle',      1);

-- Usuario administrador inicial (contraseña: Admin123! → se hará hash en el backend)
INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES
  ('Administrador', 'admin@tiendaonline.com', '$2b$10$placeholder_change_on_first_login', 'admin');

-- Configuración inicial de la tienda
INSERT INTO configuracion (clave, valor, descripcion, tipo) VALUES
  ('tienda_nombre',        'Mi Tienda Online',          'Nombre de la tienda',                  'texto'),
  ('tienda_moneda',        'USD',                       'Moneda principal (ISO 4217)',           'texto'),
  ('tienda_moneda_simbolo','$',                         'Símbolo de la moneda',                 'texto'),
  ('tienda_pais',          'Ecuador',                   'País de operación',                    'texto'),
  ('impuesto_nombre',      'IVA',                       'Nombre del impuesto',                  'texto'),
  ('impuesto_porcentaje',  '15',                        '% de impuesto por defecto',            'numero'),
  ('stock_alerta_minimo',  '5',                         'Stock mínimo para alertas',            'numero'),
  ('pedido_prefijo',       'PED',                       'Prefijo para números de pedido',       'texto'),
  ('compra_prefijo',       'OC',                        'Prefijo para órdenes de compra',       'texto'),
  ('tienda_email',         'info@tiendaonline.com',     'Email de contacto',                    'texto'),
  ('tienda_telefono',      '+593 99 999 9999',          'Teléfono de contacto',                 'texto'),
  ('tienda_logo',          '/uploads/logo.png',         'Ruta del logo',                        'texto'),
  ('tienda_tema',          'esmeralda',                 'Paleta de color de la tienda',         'texto'),
  ('tienda_color_primario','#059669',                   'Color primario personalizado',         'texto'),
  ('tienda_color_boton',   '#059669',                   'Color de botones de acción',           'texto'),
  ('tienda_estilo_boton',  'redondeado',                'Estilo de botones de la tienda',       'texto'),
  ('tienda_nav_categorias','[]',                        'Categorías en barra superior',         'json');
