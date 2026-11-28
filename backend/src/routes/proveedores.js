const router = require('express').Router();
const db = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, busqueda } = req.query;
    const offset = (page - 1) * limit;
    let where = ['activo = 1'];
    const params = [];
    if (busqueda) {
      where.push('(nombre LIKE ? OR ruc_nit LIKE ? OR email LIKE ?)');
      params.push(`%${busqueda}%`, `%${busqueda}%`, `%${busqueda}%`);
    }
    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM proveedores ${whereStr}`, params);
    const [rows] = await db.query(
      `SELECT p.*, COUNT(oc.id) AS total_compras,
              COALESCE(SUM(oc.total),0) AS total_comprado
       FROM proveedores p
       LEFT JOIN ordenes_compra oc ON oc.proveedor_id = p.id
       ${whereStr}
       GROUP BY p.id
       ORDER BY p.nombre LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (e) { return fail(res, 'Error', 500); }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM proveedores WHERE id = ?', [req.params.id]);
    if (!rows.length) return fail(res, 'Proveedor no encontrado', 404);
    const [compras] = await db.query(
      'SELECT id, numero, estado, total, created_at FROM ordenes_compra WHERE proveedor_id = ? ORDER BY created_at DESC LIMIT 10',
      [req.params.id]
    );
    return ok(res, { data: { ...rows[0], compras } });
  } catch (e) { return fail(res, 'Error', 500); }
});

router.post('/', async (req, res) => {
  try {
    const { nombre, ruc_nit, email, telefono, direccion, contacto_nombre, notas } = req.body;
    if (!nombre) return fail(res, 'Nombre requerido');
    const codigo = `PROV-${Date.now()}`;
    const [r] = await db.query(
      'INSERT INTO proveedores (codigo, nombre, ruc_nit, email, telefono, direccion, contacto_nombre, notas) VALUES (?,?,?,?,?,?,?,?)',
      [codigo, nombre, ruc_nit || null, email || null, telefono || null, direccion || null, contacto_nombre || null, notas || null]
    );
    return ok(res, { data: { id: r.insertId } }, 'Proveedor creado', 201);
  } catch (e) { return fail(res, 'Error', 500); }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, ruc_nit, email, telefono, direccion, contacto_nombre, notas, activo } = req.body;
    await db.query(
      'UPDATE proveedores SET nombre=?,ruc_nit=?,email=?,telefono=?,direccion=?,contacto_nombre=?,notas=?,activo=? WHERE id=?',
      [nombre, ruc_nit, email, telefono, direccion, contacto_nombre, notas, activo !== undefined ? activo : 1, req.params.id]
    );
    return ok(res, {}, 'Proveedor actualizado');
  } catch (e) { return fail(res, 'Error', 500); }
});

router.delete('/:id', async (req, res) => {
  await db.query('UPDATE proveedores SET activo = 0 WHERE id = ?', [req.params.id]);
  return ok(res, {}, 'Proveedor desactivado');
});

module.exports = router;
