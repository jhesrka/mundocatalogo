const db = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

// GET /api/inventario
exports.listar = async (req, res) => {
  try {
    const { page = 1, limit = 20, almacen, bajo_stock } = req.query;
    const offset = (page - 1) * limit;
    let where = ['1=1'];
    const params = [];

    if (almacen)    { where.push('inv.almacen_id = ?'); params.push(almacen); }
    if (bajo_stock) { where.push('inv.stock_actual <= inv.stock_minimo'); }

    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM inventario inv ${whereStr}`, params);

    const [rows] = await db.query(
      `SELECT inv.*, p.nombre AS producto, p.codigo, p.imagen_principal,
              a.nombre AS almacen_nombre,
              pv.sku_variante, pv.id AS variante_id
       FROM inventario inv
       LEFT JOIN productos p          ON p.id = inv.producto_id
       LEFT JOIN producto_variantes pv ON pv.id = inv.variante_id
       LEFT JOIN almacenes a          ON a.id = inv.almacen_id
       ${whereStr}
       ORDER BY inv.stock_actual ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al listar inventario', 500);
  }
};

// POST /api/inventario/movimiento  — registrar entrada o salida
exports.registrarMovimiento = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { inventario_id, tipo, cantidad, precio_unitario, observacion, referencia_tipo, referencia_id } = req.body;

    if (!inventario_id || !tipo || !cantidad) {
      return fail(res, 'inventario_id, tipo y cantidad son requeridos');
    }

    const [[inv]] = await conn.query('SELECT * FROM inventario WHERE id = ? FOR UPDATE', [inventario_id]);
    if (!inv) { await conn.rollback(); return fail(res, 'Registro de inventario no encontrado', 404); }

    const stock_anterior = parseFloat(inv.stock_actual);
    let stock_nuevo;

    if (tipo === 'entrada' || tipo === 'devolucion') {
      stock_nuevo = stock_anterior + parseFloat(cantidad);
    } else if (tipo === 'salida') {
      if (stock_anterior < cantidad) {
        await conn.rollback();
        return fail(res, `Stock insuficiente. Disponible: ${stock_anterior}`);
      }
      stock_nuevo = stock_anterior - parseFloat(cantidad);
    } else if (tipo === 'ajuste' || tipo === 'transferencia') {
      stock_nuevo = parseFloat(cantidad); // ajuste directo
    } else {
      await conn.rollback();
      return fail(res, 'Tipo de movimiento inválido');
    }

    // Actualizar stock
    await conn.query('UPDATE inventario SET stock_actual = ? WHERE id = ?', [stock_nuevo, inventario_id]);

    // Registrar movimiento
    const [result] = await conn.query(
      `INSERT INTO movimientos_stock
       (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, precio_unitario, observacion, referencia_tipo, referencia_id, usuario_id)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [inventario_id, tipo, cantidad, stock_anterior, stock_nuevo,
       precio_unitario || null, observacion || null, referencia_tipo || null,
       referencia_id || null, req.user?.id || null]
    );

    await conn.commit();
    return ok(res, { data: { id: result.insertId, stock_nuevo } }, 'Movimiento registrado', 201);
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return fail(res, 'Error al registrar movimiento', 500);
  } finally {
    conn.release();
  }
};

// GET /api/inventario/:id/movimientos
exports.movimientos = async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;

    const [[{ total }]] = await db.query(
      'SELECT COUNT(*) AS total FROM movimientos_stock WHERE inventario_id = ?',
      [req.params.id]
    );

    const [rows] = await db.query(
      `SELECT ms.*, u.nombre AS usuario
       FROM movimientos_stock ms
       LEFT JOIN usuarios u ON u.id = ms.usuario_id
       WHERE ms.inventario_id = ?
       ORDER BY ms.created_at DESC
       LIMIT ? OFFSET ?`,
      [req.params.id, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (err) {
    return fail(res, 'Error al obtener movimientos', 500);
  }
};

// GET /api/inventario/alertas  — productos con bajo stock
exports.alertas = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT inv.*, p.nombre AS producto, p.codigo, p.imagen_principal, a.nombre AS almacen
       FROM inventario inv
       JOIN productos p  ON p.id = inv.producto_id
       JOIN almacenes a  ON a.id = inv.almacen_id
       WHERE inv.stock_actual <= inv.stock_minimo AND p.activo = 1
       ORDER BY inv.stock_actual ASC`
    );
    return ok(res, { data: rows, total: rows.length });
  } catch (err) {
    return fail(res, 'Error al obtener alertas', 500);
  }
};
