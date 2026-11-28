const router = require('express').Router();
const db = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

// GET /api/clientes
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, busqueda, orden = 'reciente' } = req.query;
    const offset = (page - 1) * limit;
    let where = ['c.activo = 1'];
    const params = [];
    if (busqueda) {
      where.push('(c.nombres LIKE ? OR c.apellidos LIKE ? OR c.email LIKE ? OR c.ruc_nit_dni LIKE ?)');
      params.push(...Array(4).fill(`%${busqueda}%`));
    }
    const whereStr = `WHERE ${where.join(' AND ')}`;

    const ordenMap = {
      reciente:     'c.created_at DESC',
      mas_compras:  'total_pedidos DESC',
      mas_gastado:  'total_gastado DESC',
      ticket_mayor: 'ticket_promedio DESC',
    };
    const orderBy = ordenMap[orden] || 'c.created_at DESC';

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM clientes c ${whereStr}`, params
    );
    const [rows] = await db.query(
      `SELECT c.*,
              COUNT(p.id)               AS total_pedidos,
              COALESCE(SUM(p.total),0)  AS total_gastado,
              COALESCE(AVG(p.total),0)  AS ticket_promedio,
              MAX(p.created_at)         AS ultimo_pedido
       FROM clientes c
       LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.estado NOT IN ('cancelado','devuelto')
       ${whereStr}
       GROUP BY c.id
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// GET /api/clientes/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*,
              COUNT(p.id)               AS total_pedidos,
              COALESCE(SUM(p.total),0)  AS total_gastado,
              COALESCE(AVG(p.total),0)  AS ticket_promedio,
              MAX(p.created_at)         AS ultimo_pedido
       FROM clientes c
       LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.estado NOT IN ('cancelado','devuelto')
       WHERE c.id = ?
       GROUP BY c.id`,
      [req.params.id]
    );
    if (!rows.length) return fail(res, 'Cliente no encontrado', 404);

    const [pedidos] = await db.query(
      `SELECT id, numero, estado, estado_pago, total, metodo_pago, created_at
       FROM pedidos WHERE cliente_id = ? ORDER BY created_at DESC LIMIT 20`,
      [req.params.id]
    );

    const [topProductos] = await db.query(
      `SELECT pi.nombre_producto, SUM(pi.cantidad) AS veces, SUM(pi.subtotal) AS subtotal
       FROM pedido_items pi
       JOIN pedidos p ON p.id = pi.pedido_id
       WHERE p.cliente_id = ? AND p.estado NOT IN ('cancelado','devuelto')
       GROUP BY pi.nombre_producto
       ORDER BY veces DESC
       LIMIT 5`,
      [req.params.id]
    );

    return ok(res, { data: { ...rows[0], pedidos, topProductos } });
  } catch (e) { console.error(e); return fail(res, 'Error', 500); }
});

// POST /api/clientes
router.post('/', async (req, res) => {
  try {
    const { nombres, apellidos, email, telefono, tipo, ruc_nit_dni, razon_social, direccion, ciudad } = req.body;
    if (!nombres) return fail(res, 'Nombre requerido');
    const codigo = `CLI-${Date.now()}`;
    const [r] = await db.query(
      `INSERT INTO clientes (codigo, nombres, apellidos, email, telefono, tipo, ruc_nit_dni, razon_social, direccion, ciudad)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [codigo, nombres, apellidos || null, email || null, telefono || null,
       tipo || 'persona', ruc_nit_dni || null, razon_social || null, direccion || null, ciudad || null]
    );
    return ok(res, { data: { id: r.insertId } }, 'Cliente creado', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'Email o documento ya registrado');
    return fail(res, 'Error', 500);
  }
});

// PUT /api/clientes/:id
router.put('/:id', async (req, res) => {
  try {
    const f = req.body;
    await db.query(
      `UPDATE clientes SET nombres=?,apellidos=?,email=?,telefono=?,tipo=?,ruc_nit_dni=?,
       razon_social=?,direccion=?,ciudad=? WHERE id=?`,
      [f.nombres, f.apellidos, f.email, f.telefono, f.tipo, f.ruc_nit_dni,
       f.razon_social, f.direccion, f.ciudad, req.params.id]
    );
    return ok(res, {}, 'Cliente actualizado');
  } catch (e) { return fail(res, 'Error', 500); }
});

// DELETE /api/clientes/:id  (soft delete)
router.delete('/:id', async (req, res) => {
  await db.query('UPDATE clientes SET activo = 0 WHERE id = ?', [req.params.id]);
  return ok(res, {}, 'Cliente desactivado');
});

module.exports = router;
