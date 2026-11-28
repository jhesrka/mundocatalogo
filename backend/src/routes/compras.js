const router = require('express').Router();
const db = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

const generarNumero = async () => {
  const [[cfg]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'compra_prefijo'");
  const prefijo = cfg?.valor || 'OC';
  const anio = new Date().getFullYear();
  const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM ordenes_compra');
  return `${prefijo}-${anio}-${String(total + 1).padStart(5, '0')}`;
};

// GET /api/compras
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, estado, proveedor_id } = req.query;
    const offset = (page - 1) * limit;
    let where = ['1=1'];
    const params = [];
    if (estado)       { where.push('oc.estado = ?');        params.push(estado); }
    if (proveedor_id) { where.push('oc.proveedor_id = ?');  params.push(proveedor_id); }
    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM ordenes_compra oc ${whereStr}`, params);
    const [rows] = await db.query(
      `SELECT oc.*, p.nombre AS proveedor_nombre, u.nombre AS usuario_nombre
       FROM ordenes_compra oc
       LEFT JOIN proveedores p ON p.id = oc.proveedor_id
       LEFT JOIN usuarios u    ON u.id = oc.usuario_id
       ${whereStr}
       ORDER BY oc.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// GET /api/compras/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT oc.*, p.nombre AS proveedor_nombre
       FROM ordenes_compra oc
       LEFT JOIN proveedores p ON p.id = oc.proveedor_id
       WHERE oc.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return fail(res, 'Orden no encontrada', 404);
    const [items] = await db.query(
      `SELECT oci.*, pr.nombre AS producto_nombre, pr.codigo
       FROM orden_compra_items oci
       LEFT JOIN productos pr ON pr.id = oci.producto_id
       WHERE oci.orden_id = ?`,
      [req.params.id]
    );
    return ok(res, { data: { ...rows[0], items } });
  } catch (e) { return fail(res, 'Error', 500); }
});

// POST /api/compras
router.post('/', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { proveedor_id, almacen_id, notas, fecha_esperada, items } = req.body;
    if (!items?.length) return fail(res, 'La orden debe tener al menos un ítem');

    const numero = await generarNumero();
    let total = 0;
    for (const item of items) {
      item._subtotal = parseFloat(item.precio_unitario) * parseFloat(item.cantidad_pedida);
      total += item._subtotal;
    }

    const [[almacen]] = await conn.query('SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1');
    const [result] = await conn.query(
      `INSERT INTO ordenes_compra (numero, proveedor_id, usuario_id, almacen_id, total, notas, fecha_esperada)
       VALUES (?,?,?,?,?,?,?)`,
      [numero, proveedor_id || null, req.user?.id || null,
       almacen_id || almacen?.id || null, total, notas || null, fecha_esperada || null]
    );

    for (const item of items) {
      await conn.query(
        `INSERT INTO orden_compra_items (orden_id, producto_id, variante_id, cantidad_pedida, precio_unitario, subtotal)
         VALUES (?,?,?,?,?,?)`,
        [result.insertId, item.producto_id, item.variante_id || null,
         item.cantidad_pedida, item.precio_unitario, item._subtotal]
      );
    }

    await conn.commit();
    return ok(res, { data: { id: result.insertId, numero, total } }, 'Orden de compra creada', 201);
  } catch (e) {
    await conn.rollback();
    console.error(e);
    return fail(res, 'Error al crear orden de compra', 500);
  } finally {
    conn.release();
  }
});

// POST /api/compras/:id/recibir — Recibir mercadería
router.post('/:id/recibir', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { recepciones } = req.body; // [{ item_id, cantidad_recibida }]
    const [[orden]] = await conn.query('SELECT * FROM ordenes_compra WHERE id = ?', [req.params.id]);
    if (!orden) { await conn.rollback(); return fail(res, 'Orden no encontrada', 404); }

    for (const rec of recepciones) {
      const [[item]] = await conn.query(
        'SELECT * FROM orden_compra_items WHERE id = ? AND orden_id = ?',
        [rec.item_id, req.params.id]
      );
      if (!item) continue;

      const cant = parseFloat(rec.cantidad_recibida);
      await conn.query(
        'UPDATE orden_compra_items SET cantidad_recibida = cantidad_recibida + ? WHERE id = ?',
        [cant, rec.item_id]
      );

      // Actualizar inventario
      const [[inv]] = await conn.query(
        'SELECT * FROM inventario WHERE producto_id = ? AND almacen_id = ? FOR UPDATE',
        [item.producto_id, orden.almacen_id]
      );
      if (inv) {
        const nuevo = parseFloat(inv.stock_actual) + cant;
        await conn.query('UPDATE inventario SET stock_actual = ? WHERE id = ?', [nuevo, inv.id]);
        await conn.query(
          `INSERT INTO movimientos_stock (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, precio_unitario, referencia_tipo, referencia_id, usuario_id)
           VALUES (?,?,?,?,?,?,'compra',?,?)`,
          [inv.id, 'entrada', cant, inv.stock_actual, nuevo, item.precio_unitario, req.params.id, req.user?.id || null]
        );
      }
    }

    // Actualizar estado de la orden
    const [todosItems] = await conn.query(
      'SELECT cantidad_pedida, cantidad_recibida FROM orden_compra_items WHERE orden_id = ?',
      [req.params.id]
    );
    const completo = todosItems.every(i => i.cantidad_recibida >= i.cantidad_pedida);
    const parcial  = todosItems.some(i => i.cantidad_recibida > 0);
    const nuevoEstado = completo ? 'recibida' : parcial ? 'recibida_parcial' : orden.estado;
    await conn.query('UPDATE ordenes_compra SET estado = ? WHERE id = ?', [nuevoEstado, req.params.id]);

    await conn.commit();
    return ok(res, {}, 'Recepción registrada y stock actualizado');
  } catch (e) {
    await conn.rollback();
    console.error(e);
    return fail(res, 'Error al recibir mercadería', 500);
  } finally {
    conn.release();
  }
});

module.exports = router;
