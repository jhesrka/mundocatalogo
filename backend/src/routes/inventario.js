const router = require('express').Router();
const ctrl   = require('../controllers/inventarioController');
const db     = require('../config/database');
const { ok, fail, paginate } = require('../utils/response');

router.get('/alertas',            ctrl.alertas);
router.get('/historial',          async (req, res) => {
  try {
    const { page = 1, limit = 30, tipo, busqueda } = req.query;
    const offset = (page - 1) * limit;
    let where = ['1=1'];
    const params = [];
    if (tipo)     { where.push('ms.tipo = ?');        params.push(tipo); }
    if (busqueda) { where.push('(p.nombre LIKE ? OR p.codigo LIKE ?)'); params.push(`%${busqueda}%`, `%${busqueda}%`); }
    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM movimientos_stock ms
       JOIN inventario i ON i.id = ms.inventario_id
       JOIN productos p  ON p.id = i.producto_id
       ${whereStr}`, params
    );
    const [rows] = await db.query(
      `SELECT ms.id, ms.tipo, ms.cantidad, ms.stock_anterior, ms.stock_nuevo,
              ms.precio_unitario, ms.referencia_tipo, ms.referencia_id,
              ms.observacion, ms.created_at,
              p.nombre AS producto_nombre, p.codigo AS producto_codigo,
              p.imagen_principal, a.nombre AS almacen_nombre,
              u.nombre AS usuario_nombre
       FROM movimientos_stock ms
       JOIN inventario i ON i.id = ms.inventario_id
       JOIN productos p  ON p.id = i.producto_id
       JOIN almacenes a  ON a.id = i.almacen_id
       LEFT JOIN usuarios u ON u.id = ms.usuario_id
       ${whereStr}
       ORDER BY ms.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return paginate(res, rows, total, page, limit);
  } catch (err) { console.error(err); return fail(res, 'Error', 500); }
});
router.get('/',                   ctrl.listar);
router.get('/:id/movimientos',    ctrl.movimientos);
router.post('/movimiento',        ctrl.registrarMovimiento);

module.exports = router;
