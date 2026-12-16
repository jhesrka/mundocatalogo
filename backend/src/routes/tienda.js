/**
 * Rutas PÚBLICAS de la tienda online
 * No requieren autenticación de admin
 * Prefijo: /api/tienda
 */
const router  = require('express').Router();
const db      = require('../config/database');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { ok, fail, paginate } = require('../utils/response');

// ─── Middleware auth CLIENTE ──────────────────────────────
const clienteAuth = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ ok: false, message: 'Token requerido' });
  try {
    req.cliente = jwt.verify(token, process.env.JWT_SECRET + '_cliente');
    next();
  } catch {
    return res.status(403).json({ ok: false, message: 'Token inválido' });
  }
};

const STOCK_EXISTS_SQL = 'COALESCE((SELECT SUM(inv_s.stock_actual) FROM inventario inv_s WHERE inv_s.producto_id = p.id), 0) > 0';

async function getSinStockModo() {
  try {
    const [[row]] = await db.query(
      "SELECT valor FROM configuracion WHERE clave = 'tienda_sin_stock_modo'"
    );
    return row?.valor === 'ocultar' ? 'ocultar' : 'agotado';
  } catch {
    return 'agotado';
  }
}

// ════════════════════════════════════════════════════════
// CONFIG PÚBLICA
// ════════════════════════════════════════════════════════
router.get('/config', async (req, res) => {
  try {
    const claves = ['tienda_nombre','tienda_moneda','tienda_moneda_simbolo',
                    'tienda_logo','tienda_favicon','tienda_logo_modo','tienda_logo_fondo',
                    'impuesto_nombre','impuesto_porcentaje',
                    'tienda_email','tienda_telefono','tienda_pais','tienda_horario',
                    'tienda_tema','tienda_color_primario',
                    'tienda_color_boton','tienda_estilo_boton',
                    'tienda_nav_categorias','tienda_sin_stock_modo',
                    'tienda_whatsapp_activo','tienda_whatsapp_numero',
                    'tienda_hero_productos','tienda_hero_bg_tipo',
                    'tienda_hero_bg_color','tienda_hero_bg_imagen',
                    'tienda_beneficios_activo','tienda_beneficios',
                    'tienda_redes_sociales','tienda_footer_descripcion','tienda_politicas'];
    const [rows] = await db.query(
      `SELECT clave, valor FROM configuracion WHERE clave IN (${claves.map(()=>'?').join(',')})`,
      claves
    );
    const cfg = {};
    rows.forEach(r => { cfg[r.clave] = r.valor; });
    return ok(res, { data: cfg });
  } catch { return fail(res, 'Error', 500); }
});

// ════════════════════════════════════════════════════════
// CATEGORÍAS PÚBLICAS
// ════════════════════════════════════════════════════════
router.get('/categorias', async (req, res) => {
  try {
    const ocultarSinStock = (await getSinStockModo()) === 'ocultar';
    const stockJoin = ocultarSinStock ? ` AND ${STOCK_EXISTS_SQL}` : '';
    const [all] = await db.query(
      `SELECT c.*, COUNT(p.id) AS total_productos
       FROM categorias c
       LEFT JOIN productos p ON p.categoria_id = c.id AND p.activo = 1${stockJoin}
       WHERE c.activo = 1
       GROUP BY c.id ORDER BY c.nombre ASC`
    );
    const map = {};
    all.forEach(c => { map[c.id] = { ...c, hijos: [] }; });
    const tree = [];
    all.forEach(c => {
      if (c.parent_id && map[c.parent_id]) map[c.parent_id].hijos.push(map[c.id]);
      else tree.push(map[c.id]);
    });
    return ok(res, { data: tree });
  } catch { return fail(res, 'Error', 500); }
});

// ════════════════════════════════════════════════════════
// MARCAS PÚBLICAS
// ════════════════════════════════════════════════════════
router.get('/marcas', async (req, res) => {
  try {
    const ocultarSinStock = (await getSinStockModo()) === 'ocultar';
    const stockJoin = ocultarSinStock ? ` AND ${STOCK_EXISTS_SQL}` : '';
    const [rows] = await db.query(
      `SELECT m.id, m.nombre, m.slug, m.logo, COUNT(p.id) AS total_productos
       FROM marcas m
       LEFT JOIN productos p ON p.marca_id = m.id AND p.activo = 1${stockJoin}
       WHERE m.activo = 1
       GROUP BY m.id, m.nombre, m.slug, m.logo
       HAVING COUNT(p.id) > 0
       ORDER BY m.nombre ASC`
    );
    return ok(res, { data: rows });
  } catch { return fail(res, 'Error', 500); }
});

// ════════════════════════════════════════════════════════
// PRODUCTOS PÚBLICOS
// ════════════════════════════════════════════════════════
router.get('/productos', async (req, res) => {
  try {
    const { page = 1, limit = 20, categoria, marca, busqueda,
            precio_min, precio_max, orden = 'reciente', destacado } = req.query;
    const offset = (page - 1) * limit;

    let where = ['p.activo = 1'];
    const params = [];
    if ((await getSinStockModo()) === 'ocultar') {
      where.push(STOCK_EXISTS_SQL);
    }

    if (categoria)  {
      // buscar por slug O por id
      const [[cat]] = await db.query(
        'SELECT id FROM categorias WHERE slug = ? OR id = ?', [categoria, categoria]
      );
      if (cat) { where.push('p.categoria_id = ?'); params.push(cat.id); }
    }
    if (marca)      { where.push('m.id = ?');              params.push(marca); }
    if (busqueda && busqueda.trim()) {
      const terms = busqueda.trim().split(/\s+/).filter(Boolean).slice(0, 5);
      const likeOp = db.isPostgres ? 'ILIKE' : 'LIKE';
      for (const term of terms) {
        where.push(`(p.nombre ${likeOp} ? OR p.codigo ${likeOp} ? OR p.descripcion_corta ${likeOp} ? OR c.nombre ${likeOp} ? OR m.nombre ${likeOp} ?)`);
        const like = `%${term}%`;
        params.push(like, like, like, like, like);
      }
    }
    if (precio_min) { where.push('p.precio_venta >= ?');   params.push(precio_min); }
    if (precio_max) { where.push('p.precio_venta <= ?');   params.push(precio_max); }
    if (destacado)  { where.push('p.destacado = 1'); }

    const orderMap = {
      reciente:    'p.created_at DESC',
      precio_asc:  'p.precio_venta ASC',
      precio_desc: 'p.precio_venta DESC',
      nombre:      'p.nombre ASC',
    };
    const orderBy = orderMap[orden] || 'p.created_at DESC';
    const whereStr = `WHERE ${where.join(' AND ')}`;

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m ON m.id = p.marca_id ${whereStr}`, params
    );
    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.slug, p.descripcion_corta, p.imagen_principal,
              p.precio_venta, p.precio_oferta, p.tiene_variantes, p.destacado,
              c.nombre AS categoria, m.nombre AS marca,
              COALESCE(SUM(inv.stock_actual),0) AS stock_total
       FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m     ON m.id = p.marca_id
       LEFT JOIN inventario inv ON inv.producto_id = p.id
       ${whereStr}
       GROUP BY p.id, c.nombre, m.nombre
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// Productos del Hero (seleccionados por admin o respaldo automático de ofertas)
router.get('/ofertas', async (req, res) => {
  try {
    const ocultarSinStock = (await getSinStockModo()) === 'ocultar';
    let heroIds = [];
    try {
      const [[heroRow]] = await db.query(
        "SELECT valor FROM configuracion WHERE clave = 'tienda_hero_productos'"
      );
      const parsed = heroRow?.valor ? JSON.parse(heroRow.valor) : [];
      if (Array.isArray(parsed)) {
        heroIds = parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 5);
      }
    } catch { heroIds = []; }

    if (heroIds.length > 0) {
      const placeholders = heroIds.map(() => '?').join(',');
      const [rows] = await db.query(
        `SELECT p.id, p.nombre, p.slug, p.descripcion_corta, p.imagen_principal,
                p.precio_venta, p.precio_oferta, p.destacado,
                c.nombre AS categoria, m.nombre AS marca,
                COALESCE(SUM(inv.stock_actual), 0) AS stock_total
         FROM productos p
         LEFT JOIN categorias c ON c.id = p.categoria_id
         LEFT JOIN marcas m     ON m.id = p.marca_id
         LEFT JOIN inventario inv ON inv.producto_id = p.id
         WHERE p.activo = 1 AND p.id IN (${placeholders})
         GROUP BY p.id, c.nombre, m.nombre
         ${ocultarSinStock ? 'HAVING COALESCE(SUM(inv.stock_actual),0) > 0' : ''}`,
        heroIds
      );
      const mapById = new Map(rows.map((r) => [Number(r.id), r]));
      const ordered = heroIds.map((id) => mapById.get(id)).filter(Boolean);
      if (ordered.length > 0) return ok(res, { data: ordered });
    }

    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.slug, p.descripcion_corta, p.imagen_principal,
              p.precio_venta, p.precio_oferta, p.destacado,
              c.nombre AS categoria, m.nombre AS marca,
              COALESCE(SUM(inv.stock_actual), 0) AS stock_total
       FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m     ON m.id = p.marca_id
       LEFT JOIN inventario inv ON inv.producto_id = p.id
       WHERE p.activo = 1
         AND p.precio_oferta IS NOT NULL
         AND p.precio_oferta > 0
         AND p.precio_oferta < p.precio_venta
       GROUP BY p.id, c.nombre, m.nombre
       ${ocultarSinStock ? 'HAVING COALESCE(SUM(inv.stock_actual),0) > 0' : ''}
       ORDER BY (1 - p.precio_oferta / p.precio_venta) DESC
       LIMIT 5`
    );
    return ok(res, { data: rows });
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// Destacados / hero
router.get('/destacados', async (req, res) => {
  try {
    const ocultarSinStock = (await getSinStockModo()) === 'ocultar';
    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.slug, p.descripcion_corta, p.imagen_principal,
              p.precio_venta, p.precio_oferta, c.nombre AS categoria, m.nombre AS marca,
              COALESCE(SUM(inv.stock_actual), 0) AS stock_total
       FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m     ON m.id = p.marca_id
       LEFT JOIN inventario inv ON inv.producto_id = p.id
       WHERE p.activo = 1 AND p.destacado = 1
       GROUP BY p.id, c.nombre, m.nombre
       ${ocultarSinStock ? 'HAVING COALESCE(SUM(inv.stock_actual),0) > 0' : ''}
       ORDER BY p.updated_at DESC LIMIT 8`
    );
    return ok(res, { data: rows });
  } catch { return fail(res, 'Error', 500); }
});

// Detalle de producto por SLUG
router.get('/productos/:slug', async (req, res) => {
  try {
    const [[prod]] = await db.query(
      `SELECT p.*, c.nombre AS categoria, c.slug AS categoria_slug,
              m.nombre AS marca, u.abreviatura AS unidad
       FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m     ON m.id = p.marca_id
       LEFT JOIN unidades_medida u ON u.id = p.unidad_id
       WHERE p.slug = ? AND p.activo = 1`, [req.params.slug]
    );
    if (!prod) return fail(res, 'Producto no encontrado', 404);

    const [imagenes]  = await db.query(
      'SELECT * FROM producto_imagenes WHERE producto_id = ? ORDER BY orden', [prod.id]
    );
    // 1) Variantes con stock total (GROUP BY para múltiples almacenes)
    const [variantes] = await db.query(
      `SELECT v.id, v.sku_variante AS sku, v.precio_venta, v.precio_oferta,
              v.imagen_url AS imagen,
              COALESCE(SUM(inv.stock_actual), 0) AS stock
       FROM producto_variantes v
       LEFT JOIN inventario inv ON inv.variante_id = v.id
       WHERE v.producto_id = ? AND v.activo = 1
       GROUP BY v.id, v.sku_variante, v.precio_venta, v.precio_oferta, v.imagen_url
       ORDER BY v.id`, [prod.id]
    );
    // 2) Atributos de todas las variantes en una sola consulta
    if (variantes.length > 0) {
      const ids = variantes.map(() => '?').join(',');
      const [attrRows] = await db.query(
        `SELECT va.variante_id, a.nombre AS atributo, av.valor, av.codigo_hex AS hex
         FROM variante_atributos va
         JOIN atributo_valores av ON av.id = va.atributo_valor_id
         JOIN atributos a         ON a.id  = av.atributo_id
         WHERE va.variante_id IN (${ids})`,
        variantes.map(v => v.id)
      );
      const attrMap = {};
      attrRows.forEach(r => {
        if (!attrMap[r.variante_id]) attrMap[r.variante_id] = [];
        attrMap[r.variante_id].push({ atributo: r.atributo, valor: r.valor, hex: r.hex });
      });
      variantes.forEach(v => { v.atributos_json = attrMap[v.id] || []; });
    } else {
      variantes.forEach(v => { v.atributos_json = []; });
    }
    const [[{ stock_total }]] = await db.query(
      'SELECT COALESCE(SUM(stock_actual),0) AS stock_total FROM inventario WHERE producto_id = ?',
      [prod.id]
    );
    const ocultarSinStock = (await getSinStockModo()) === 'ocultar';
    if (ocultarSinStock && Number(stock_total) <= 0) {
      return fail(res, 'Producto no disponible', 404);
    }
    // Relacionados (misma categoría)
    const [relacionados] = await db.query(
      `SELECT p.id, p.nombre, p.slug, p.imagen_principal, p.precio_venta, p.precio_oferta,
              COALESCE(SUM(inv.stock_actual), 0) AS stock_total
       FROM productos p
       LEFT JOIN inventario inv ON inv.producto_id = p.id
       WHERE p.categoria_id = ? AND p.id != ? AND p.activo = 1
       GROUP BY p.id
       ${ocultarSinStock ? 'HAVING COALESCE(SUM(inv.stock_actual),0) > 0' : ''}
       ORDER BY ${db.isPostgres ? 'RANDOM()' : 'RAND()'} LIMIT 4`, [prod.categoria_id, prod.id]
    );
    return ok(res, { data: { ...prod, imagenes, variantes, stock_total, relacionados } });
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// ════════════════════════════════════════════════════════
// AUTH CLIENTE
// ════════════════════════════════════════════════════════
router.post('/auth/registro', async (req, res) => {
  try {
    const { nombres, apellidos, email, password, telefono } = req.body;
    if (!nombres || !email || !password)
      return fail(res, 'Nombre, email y contraseña son requeridos');

    // Verificar si ya existe
    const [[existe]] = await db.query(
      'SELECT id, password_hash FROM clientes WHERE email = ?', [email]
    );
    if (existe && existe.password_hash) {
      return fail(res, 'El email ya está registrado');
    }

    const hash = await bcrypt.hash(password, 10);
    let clienteId;
    if (existe && !existe.password_hash) {
      await db.query(
        'UPDATE clientes SET nombres = ?, apellidos = ?, telefono = ?, password_hash = ?, activo = 1 WHERE id = ?',
        [nombres, apellidos || null, telefono || null, hash, existe.id]
      );
      clienteId = existe.id;
    } else {
      const codigo = `CLI-${Date.now()}`;
      const [r] = await db.query(
        `INSERT INTO clientes (codigo, nombres, apellidos, email, password_hash, telefono)
         VALUES (?,?,?,?,?,?)`,
        [codigo, nombres, apellidos || null, email, hash, telefono || null]
      );
      clienteId = r.insertId;
    }
    const token = jwt.sign(
      { id: clienteId, nombres, email },
      process.env.JWT_SECRET + '_cliente',
      { expiresIn: '30d' }
    );
    return ok(res, { data: { token, cliente: { id: clienteId, nombres, apellidos: apellidos || null, email, telefono: telefono || null } } },
      'Registro exitoso', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'El email ya está registrado');
    return fail(res, 'Error al registrar', 500);
  }
});

// Actualizar perfil rápido del cliente autenticado (ej. completar teléfono en checkout)
router.put('/mi-perfil', clienteAuth, async (req, res) => {
  try {
    const { nombres, apellidos, telefono } = req.body;
    await db.query(
      `UPDATE clientes
       SET nombres = COALESCE(NULLIF(?, ''), nombres),
           apellidos = COALESCE(NULLIF(?, ''), apellidos),
           telefono = COALESCE(NULLIF(?, ''), telefono)
       WHERE id = ?`,
      [nombres || '', apellidos || '', telefono || '', req.cliente.id]
    );
    const [[updated]] = await db.query(
      'SELECT id, codigo, nombres, apellidos, email, telefono FROM clientes WHERE id = ?',
      [req.cliente.id]
    );
    return ok(res, { data: updated }, 'Perfil actualizado');
  } catch {
    return fail(res, 'Error al actualizar perfil', 500);
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return fail(res, 'Email y contraseña requeridos');

    const [[cliente]] = await db.query(
      'SELECT * FROM clientes WHERE email = ? AND activo = 1', [email]
    );
    if (!cliente || !cliente.password_hash)
      return fail(res, 'Credenciales inválidas', 401);

    const valid = await bcrypt.compare(password, cliente.password_hash);
    if (!valid) return fail(res, 'Credenciales inválidas', 401);

    const token = jwt.sign(
      { id: cliente.id, nombres: cliente.nombres, email: cliente.email },
      process.env.JWT_SECRET + '_cliente',
      { expiresIn: '30d' }
    );
    const { password_hash, ...data } = cliente;
    return ok(res, { data: { token, cliente: data } }, 'Login exitoso');
  } catch { return fail(res, 'Error', 500); }
});

// ════════════════════════════════════════════════════════
// CUPONES — validación pública
// ════════════════════════════════════════════════════════
router.get('/cupones/validar/:codigo', async (req, res) => {
  try {
    const [[cupon]] = await db.query(
      'SELECT * FROM cupones WHERE codigo = ? AND activo = 1',
      [req.params.codigo.toUpperCase()]
    );
    if (!cupon) return fail(res, 'Cupón inválido o inactivo', 404);
    const ahora = new Date();
    if (cupon.fecha_inicio && new Date(cupon.fecha_inicio) > ahora)
      return fail(res, 'El cupón aún no está vigente', 400);
    if (cupon.fecha_fin && new Date(cupon.fecha_fin) < ahora)
      return fail(res, 'El cupón ha expirado', 400);
    // Validar usos máximos
    if (cupon.usos_maximos) {
      const [[{ usos }]] = await db.query(
        "SELECT COUNT(*) AS usos FROM pedidos WHERE cupon_codigo = ?",
        [cupon.codigo]
      );
      if (usos >= cupon.usos_maximos)
        return fail(res, 'El cupón ha alcanzado su límite de usos', 400);
    }
    return ok(res, { data: cupon });
  } catch (e) {
    console.error(e);
    return fail(res, 'Error al validar cupón', 500);
  }
});

// ════════════════════════════════════════════════════════
// PEDIDOS DE CLIENTE
// ════════════════════════════════════════════════════════
router.post('/pedidos', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const {
      cliente_id, nombre_invitado, email_invitado, telefono_invitado,
      items, metodo_pago, direccion_envio, notas,
      comprobante_url, datos_pago, cupon_codigo
    } = req.body;

    if (!items?.length) return fail(res, 'El carrito está vacío');

    // Generar número de pedido
    const [[cfg]]     = await conn.query("SELECT valor FROM configuracion WHERE clave='pedido_prefijo'");
    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM pedidos');
    const numero = `${cfg?.valor||'PED'}-${new Date().getFullYear()}-${String(Number(cnt)+1).padStart(6,'0')}`;

    // Calcular subtotal e impuesto
    let subtotal = 0, impuesto_monto = 0;
    for (const item of items) {
      const precio = parseFloat(item.precio_unitario);
      const qty    = parseFloat(item.cantidad);
      const imp    = parseFloat(item.impuesto_pct || 0);
      item._subtotal = precio * qty;
      subtotal += item._subtotal;
      impuesto_monto += item._subtotal * imp / 100;
    }

    // Aplicar cupón si viene
    let descuento_monto = 0;
    let cupon_id = null;
    if (cupon_codigo) {
      const [[cupon]] = await conn.query(
        'SELECT * FROM cupones WHERE codigo = ? AND activo = 1',
        [cupon_codigo.toUpperCase()]
      );
      if (cupon) {
        if (cupon.tipo === 'porcentaje') {
          descuento_monto = subtotal * parseFloat(cupon.valor) / 100;
          if (cupon.maximo_descuento)
            descuento_monto = Math.min(descuento_monto, parseFloat(cupon.maximo_descuento));
        } else {
          descuento_monto = Math.min(parseFloat(cupon.valor), subtotal);
        }
        cupon_id = cupon.id;
      }
    }
    const total = Math.max(0, subtotal + impuesto_monto - descuento_monto);

    const [[almacen]] = await conn.query('SELECT id FROM almacenes WHERE es_principal=1 LIMIT 1');

    // Si es invitado (sin cliente_id) pero ingresó datos, vincular o crear cliente sin contraseña
    let finalClienteId = cliente_id || null;
    if (!finalClienteId && email_invitado) {
      const [[cliExistente]] = await conn.query(
        'SELECT id, nombres, apellidos, telefono FROM clientes WHERE email = ?',
        [email_invitado.trim()]
      );
      if (cliExistente) {
        finalClienteId = cliExistente.id;
        if (!cliExistente.telefono && telefono_invitado) {
          await conn.query('UPDATE clientes SET telefono = ? WHERE id = ?', [telefono_invitado, cliExistente.id]);
        }
      } else {
        const partes = (nombre_invitado || '').trim().split(/\s+/);
        const nom = partes[0] || 'Cliente';
        const ape = partes.slice(1).join(' ') || null;
        const codigo = `CLI-${Date.now()}`;
        const [cliIns] = await conn.query(
          `INSERT INTO clientes (codigo, nombres, apellidos, email, password_hash, telefono)
           VALUES (?,?,?,?,NULL,?)`,
          [codigo, nom, ape, email_invitado.trim(), telefono_invitado || null]
        );
        finalClienteId = cliIns.insertId;
      }
    }

    // Crear pedido
    const notaFinal = [
      notas,
      datos_pago ? `[PAGO] ${JSON.stringify(datos_pago)}` : null,
      comprobante_url ? `[COMPROBANTE] ${comprobante_url}` : null,
      !cliente_id && nombre_invitado ? `[INVITADO] ${nombre_invitado} | ${email_invitado} | ${telefono_invitado || ''}` : null,
    ].filter(Boolean).join('\n');

    // Verificar si la columna cupon_codigo existe en pedidos
    let cuponFields = '';
    let cuponVals   = [];
    try {
      const [[col]] = await conn.query(
        db.isPostgres
          ? "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pedidos' AND column_name = 'cupon_codigo'"
          : "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='pedidos' AND COLUMN_NAME='cupon_codigo'"
      );
      if (col) {
        cuponFields = ', cupon_codigo, descuento_monto';
        cuponVals   = [cupon_codigo ? cupon_codigo.toUpperCase() : null, descuento_monto];
      }
    } catch {}

    const [result] = await conn.query(
      `INSERT INTO pedidos
       (numero, cliente_id, almacen_id, tipo_venta, metodo_pago, subtotal,
        impuesto_monto, total, direccion_envio, notas, estado, estado_pago${cuponFields})
       VALUES (?,?,?,?,?,?,?,?,?,?,'confirmado','pendiente'${cuponVals.length ? ',?,?' : ''})`,
      [numero, finalClienteId, almacen?.id||null, 'online',
       metodo_pago||'efectivo', subtotal, impuesto_monto, total,
       JSON.stringify(direccion_envio)||null, notaFinal||null, ...cuponVals]
    );
    const pedido_id = result.insertId;

    // Insertar items
    for (const item of items) {
      await conn.query(
        `INSERT INTO pedido_items
         (pedido_id, producto_id, variante_id, nombre_producto, sku,
          cantidad, precio_unitario, precio_final, impuesto_pct, subtotal)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [pedido_id, item.producto_id, item.variante_id||null,
         item.nombre, item.sku||null, item.cantidad,
         item.precio_unitario, item.precio_unitario,
         item.impuesto_pct||0, item._subtotal]
      );
    }

    await conn.commit();

    // Notificar en segundo plano a los dispositivos Admin suscritos (no bloquea la respuesta al cliente)
    (async () => {
      try {
        const { enviarPushAdmins } = require('../utils/webPush');
        const [[cfgMoneda]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'tienda_moneda_simbolo'");
        const [[pendRow]] = await db.query("SELECT COUNT(*) AS cnt FROM pedidos WHERE estado = 'pendiente'");
        const sim = cfgMoneda?.valor || '$';
        const clienteLabel = `${nombres || ''} ${apellidos || ''}`.trim() || 'Cliente';
        await enviarPushAdmins({
          title: `🛒 Nuevo pedido #${numero}`,
          body: `${clienteLabel} · ${sim} ${Number(total || 0).toFixed(2)}`,
          url: '/admin/pedidos',
          tag: `pedido-${pedido_id}`,
          badgeCount: Number(pendRow?.cnt || 1),
        });
      } catch (pushErr) {
        console.error('Error preparando push de nuevo pedido:', pushErr.message);
      }
    })();

    return ok(res, { data: { numero, pedido_id, total, descuento_monto } }, 'Pedido creado', 201);
  } catch (e) {
    await conn.rollback();
    console.error(e);
    return fail(res, 'Error al crear pedido', 500);
  } finally { conn.release(); }
});

// ── Mis pedidos (requiere auth cliente) ─────────────────
router.get('/mis-pedidos', clienteAuth, async (req, res) => {
  try {
    const [pedidos] = await db.query(
      `SELECT p.id, p.numero, p.estado, p.estado_pago, p.total,
              p.metodo_pago, p.created_at, p.direccion_envio
       FROM pedidos p
       WHERE p.cliente_id = ?
       ORDER BY p.created_at DESC LIMIT 50`,
      [req.cliente.id]
    );
    for (const p of pedidos) {
      const [items] = await db.query(
        `SELECT pi.nombre_producto, pi.cantidad, pi.precio_unitario, pi.subtotal,
                pi.sku, pr.imagen_principal
         FROM pedido_items pi
         LEFT JOIN productos pr ON pr.id = pi.producto_id
         WHERE pi.pedido_id = ?`,
        [p.id]
      );
      p.items = items;
      // Parsear dirección si es JSON
      try { if (p.direccion_envio) p.direccion_envio = JSON.parse(p.direccion_envio); } catch {}
    }
    return ok(res, { data: pedidos });
  } catch { return fail(res, 'Error', 500); }
});

// ── Actualizar perfil del cliente ────────────────────────
router.put('/perfil', clienteAuth, async (req, res) => {
  try {
    const { nombres, apellidos, telefono, direccion, ciudad } = req.body;
    if (!nombres) return fail(res, 'El nombre es requerido');
    await db.query(
      'UPDATE clientes SET nombres=?, apellidos=?, telefono=?, direccion=?, ciudad=? WHERE id=?',
      [nombres, apellidos||null, telefono||null, direccion||null, ciudad||null, req.cliente.id]
    );
    const [[cliente]] = await db.query('SELECT id, nombres, apellidos, email, telefono, direccion, ciudad FROM clientes WHERE id=?', [req.cliente.id]);
    return ok(res, { data: cliente }, 'Perfil actualizado');
  } catch { return fail(res, 'Error al actualizar perfil', 500); }
});

// ── Valoraciones ─────────────────────────────────────────

// GET /tienda/productos/:id/valoraciones
router.get('/productos/:id/valoraciones', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT v.id, v.puntuacion, v.titulo, v.comentario, v.created_at,
              CONCAT(LEFT(c.nombres,1),'***') AS cliente_nombre
       FROM valoraciones v
       JOIN clientes c ON c.id = v.cliente_id
       WHERE v.producto_id = ? AND v.estado = 'aprobada'
       ORDER BY v.created_at DESC`,
      [req.params.id]
    );
    const [[stats]] = await db.query(
      `SELECT COUNT(*) AS total, ROUND(AVG(puntuacion),1) AS promedio
       FROM valoraciones WHERE producto_id = ? AND estado = 'aprobada'`,
      [req.params.id]
    );
    return ok(res, { data: rows, stats });
  } catch (err) { console.error(err); return fail(res, 'Error', 500); }
});

// POST /tienda/valoraciones — cliente autenticado
router.post('/valoraciones', clienteAuth, async (req, res) => {
  try {
    const { producto_id, pedido_id, puntuacion, titulo, comentario } = req.body;
    if (!producto_id || !puntuacion) return fail(res, 'producto_id y puntuacion son requeridos');
    if (puntuacion < 1 || puntuacion > 5) return fail(res, 'Puntuacion debe ser entre 1 y 5');
    const [[compro]] = await db.query(
      `SELECT pi.id FROM pedido_items pi
       JOIN pedidos p ON p.id = pi.pedido_id
       WHERE p.cliente_id = ? AND pi.producto_id = ? AND p.estado IN ('entregado','confirmado')
       LIMIT 1`,
      [req.cliente.id, producto_id]
    );
    if (!compro) return fail(res, 'Solo puedes valorar productos que hayas comprado', 403);
    const valSql = db.sql.upsert(
      'valoraciones',
      ['producto_id', 'cliente_id', 'pedido_id', 'puntuacion', 'titulo', 'comentario', 'estado'],
      ['producto_id', 'cliente_id'],
      ['puntuacion', 'titulo', 'comentario', 'estado']
    );
    await db.query(
      valSql,
      [producto_id, req.cliente.id, pedido_id||null, puntuacion, titulo||null, comentario||null, 'pendiente']
    );
    return ok(res, {}, 'Valoracion enviada. Sera revisada antes de publicarse.', 201);
  } catch (err) { console.error(err); return fail(res, 'Error al enviar valoracion', 500); }
});

// ── Detalle de pedido por numero ─────────────────────────
router.get('/pedido/:numero', async (req, res) => {
  try {
    const [[pedido]] = await db.query(
      'SELECT * FROM pedidos WHERE numero = ?', [req.params.numero]
    );
    if (!pedido) return fail(res, 'Pedido no encontrado', 404);
    const [items] = await db.query(
      `SELECT pi.*, pr.imagen_principal FROM pedido_items pi
       LEFT JOIN productos pr ON pr.id = pi.producto_id
       WHERE pi.pedido_id = ?`,
      [pedido.id]
    );
    try { if (pedido.direccion_envio) pedido.direccion_envio = JSON.parse(pedido.direccion_envio); } catch {}
    return ok(res, { data: { ...pedido, items } });
  } catch { return fail(res, 'Error', 500); }
});

module.exports = router;
