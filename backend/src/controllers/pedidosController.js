const db = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

const generarNumero = async () => {
  const [[cfg]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'pedido_prefijo'");
  const prefijo = cfg?.valor || 'PED';
  const anio = new Date().getFullYear();
  const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM pedidos');
  return `${prefijo}-${anio}-${String(total + 1).padStart(6, '0')}`;
};

// GET /api/pedidos
exports.listar = async (req, res) => {
  try {
    const { page = 1, limit = 20, estado, cliente_id, desde, hasta, busqueda } = req.query;
    const offset = (page - 1) * limit;
    let where = ['1=1'];
    const params = [];

    if (estado)     { where.push('p.estado = ?');               params.push(estado); }
    if (cliente_id) { where.push('p.cliente_id = ?');           params.push(cliente_id); }
    if (desde)      { where.push('p.created_at >= ?');          params.push(desde); }
    if (hasta)      { where.push('p.created_at <= ?');          params.push(hasta); }
    if (busqueda)   { where.push('p.numero LIKE ?');            params.push(`%${busqueda}%`); }

    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM pedidos p ${whereStr}`, params);

    const [rows] = await db.query(
      `SELECT p.*, CONCAT(c.nombres,' ',COALESCE(c.apellidos,'')) AS cliente_nombre,
              c.email AS cliente_email, u.nombre AS vendedor
       FROM pedidos p
       LEFT JOIN clientes c  ON c.id = p.cliente_id
       LEFT JOIN usuarios u  ON u.id = p.usuario_id
       ${whereStr}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al listar pedidos', 500);
  }
};

// GET /api/pedidos/:id
exports.obtener = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, CONCAT(c.nombres,' ',COALESCE(c.apellidos,'')) AS cliente_nombre,
              c.email, c.telefono, u.nombre AS vendedor
       FROM pedidos p
       LEFT JOIN clientes c ON c.id = p.cliente_id
       LEFT JOIN usuarios u ON u.id = p.usuario_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return fail(res, 'Pedido no encontrado', 404);

    const [items] = await db.query(
      'SELECT * FROM pedido_items WHERE pedido_id = ?',
      [req.params.id]
    );
    return ok(res, { data: { ...rows[0], items } });
  } catch (err) {
    return fail(res, 'Error al obtener pedido', 500);
  }
};

// POST /api/pedidos
exports.crear = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const {
      cliente_id, almacen_id, tipo_venta, metodo_pago, direccion_envio,
      notas, fecha_entrega, descuento_pct, costo_envio, items
    } = req.body;

    if (!items || !items.length) {
      return fail(res, 'El pedido debe tener al menos un ítem');
    }

    const numero = await generarNumero();
    let subtotal = 0;
    let impuesto_total = 0;

    // Validar y calcular totales
    for (const item of items) {
      const precio = parseFloat(item.precio_unitario);
      const qty = parseFloat(item.cantidad);
      const desc = parseFloat(item.descuento_pct || 0);
      const imp = parseFloat(item.impuesto_pct || 0);
      const precio_final = precio * (1 - desc / 100);
      item._precio_final = precio_final;
      item._subtotal = precio_final * qty;
      subtotal += item._subtotal;
      impuesto_total += (item._subtotal * imp) / 100;
    }

    const descMonto = (subtotal * parseFloat(descuento_pct || 0)) / 100;
    const envio = parseFloat(costo_envio || 0);
    const total = subtotal - descMonto + impuesto_total + envio;

    const [[almacen]] = await conn.query(
      'SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1'
    );

    const [result] = await conn.query(
      `INSERT INTO pedidos
       (numero, cliente_id, usuario_id, almacen_id, tipo_venta, metodo_pago,
        subtotal, descuento_pct, descuento_monto, impuesto_monto, costo_envio, total,
        direccion_envio, notas, fecha_entrega, estado, estado_pago)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'confirmado','pendiente')`,
      [numero, cliente_id || null, req.user?.id || null,
       almacen_id || almacen?.id || null, tipo_venta || 'tienda',
       metodo_pago || 'efectivo', subtotal, descuento_pct || 0, descMonto,
       impuesto_total, envio, total, direccion_envio || null, notas || null,
       fecha_entrega || null]
    );

    const pedido_id = result.insertId;

    // Insertar ítems y descontar stock
    for (const item of items) {
      await conn.query(
        `INSERT INTO pedido_items
         (pedido_id, producto_id, variante_id, nombre_producto, sku, cantidad,
          precio_unitario, descuento_pct, precio_final, impuesto_pct, subtotal)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [pedido_id, item.producto_id, item.variante_id || null, item.nombre_producto,
         item.sku || null, item.cantidad, item.precio_unitario,
         item.descuento_pct || 0, item._precio_final, item.impuesto_pct || 0, item._subtotal]
      );

      // Descontar inventario
      if (item.inventario_id) {
        const [[inv]] = await conn.query(
          'SELECT stock_actual FROM inventario WHERE id = ? FOR UPDATE', [item.inventario_id]
        );
        if (inv) {
          const nuevo_stock = inv.stock_actual - item.cantidad;
          await conn.query('UPDATE inventario SET stock_actual = ? WHERE id = ?',
            [nuevo_stock, item.inventario_id]);
          await conn.query(
            `INSERT INTO movimientos_stock
             (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, referencia_tipo, referencia_id, usuario_id)
             VALUES (?,?,?,?,?,'venta',?,?)`,
            [item.inventario_id, 'salida', item.cantidad, inv.stock_actual, nuevo_stock,
             pedido_id, req.user?.id || null]
          );
        }
      }
    }

    await conn.commit();
    return ok(res, { data: { id: pedido_id, numero, total } }, 'Pedido creado', 201);
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return fail(res, 'Error al crear pedido', 500);
  } finally {
    conn.release();
  }
};

// ── Migración automática de tablas auxiliares ──────────────────────────────
const ensureTables = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS pedido_notas (
      id           INT AUTO_INCREMENT PRIMARY KEY,
      pedido_id    INT UNSIGNED NOT NULL,
      usuario_id   INT UNSIGNED,
      tipo         ENUM('interna','cliente','sistema') DEFAULT 'interna',
      contenido    TEXT NOT NULL,
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS pedido_historial (
      id             INT AUTO_INCREMENT PRIMARY KEY,
      pedido_id      INT UNSIGNED NOT NULL,
      usuario_id     INT UNSIGNED,
      estado_antes   VARCHAR(30),
      estado_despues VARCHAR(30),
      pago_antes     VARCHAR(30),
      pago_despues   VARCHAR(30),
      observacion    TEXT,
      created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
};
ensureTables().catch(console.error);

// PATCH /api/pedidos/:id/estado
exports.actualizarEstado = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { estado, estado_pago, observacion } = req.body;

    const [[pedido]] = await conn.query(
      'SELECT estado, estado_pago FROM pedidos WHERE id = ?', [req.params.id]
    );
    if (!pedido) { await conn.rollback(); return fail(res, 'Pedido no encontrado', 404); }

    const updates = [];
    const params  = [];
    if (estado)       { updates.push('estado = ?');       params.push(estado); }
    if (estado_pago)  { updates.push('estado_pago = ?');  params.push(estado_pago); }
    if (!updates.length) { await conn.rollback(); return fail(res, 'Nada que actualizar'); }

    params.push(req.params.id);
    await conn.query(`UPDATE pedidos SET ${updates.join(', ')} WHERE id = ?`, params);

    await conn.query(
      `INSERT INTO pedido_historial
       (pedido_id, usuario_id, estado_antes, estado_despues, pago_antes, pago_despues, observacion)
       VALUES (?,?,?,?,?,?,?)`,
      [req.params.id, req.user?.id || null,
       pedido.estado,        estado      || pedido.estado,
       pedido.estado_pago,   estado_pago || pedido.estado_pago,
       observacion || null]
    );

    await conn.commit();
    return ok(res, {}, 'Estado actualizado');
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return fail(res, 'Error al actualizar estado', 500);
  } finally {
    conn.release();
  }
};

// GET /api/pedidos/:id/notas
exports.obtenerNotas = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT pn.*, u.nombre AS usuario_nombre
       FROM pedido_notas pn
       LEFT JOIN usuarios u ON u.id = pn.usuario_id
       WHERE pn.pedido_id = ?
       ORDER BY pn.created_at DESC`,
      [req.params.id]
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error al obtener notas', 500);
  }
};

// POST /api/pedidos/:id/notas
exports.agregarNota = async (req, res) => {
  try {
    const { contenido, tipo = 'interna' } = req.body;
    if (!contenido?.trim()) return fail(res, 'El contenido es requerido');
    const [r] = await db.query(
      `INSERT INTO pedido_notas (pedido_id, usuario_id, tipo, contenido)
       VALUES (?,?,?,?)`,
      [req.params.id, req.user?.id || null, tipo, contenido.trim()]
    );
    return ok(res, { data: { id: r.insertId } }, 'Nota agregada', 201);
  } catch (err) {
    return fail(res, 'Error al agregar nota', 500);
  }
};

// GET /api/pedidos/:id/historial
exports.historialEstados = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ph.*, u.nombre AS usuario_nombre
       FROM pedido_historial ph
       LEFT JOIN usuarios u ON u.id = ph.usuario_id
       WHERE ph.pedido_id = ?
       ORDER BY ph.created_at DESC`,
      [req.params.id]
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error al obtener historial', 500);
  }
};
