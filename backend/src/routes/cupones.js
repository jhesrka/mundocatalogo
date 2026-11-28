const router = require('express').Router();
const db     = require('../config/database');
const { ok, fail } = require('../utils/response');

// Listar cupones
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT *,
        (SELECT COUNT(*) FROM pedidos WHERE JSON_CONTAINS(notas, JSON_QUOTE(codigo))) AS usos_actuales
       FROM cupones ORDER BY created_at DESC`
    );
    return ok(res, { data: rows });
  } catch { return fail(res, 'Error', 500); }
});

// Validar cupón (público, para checkout)
router.get('/validar/:codigo', async (req, res) => {
  try {
    const [[cupon]] = await db.query(
      'SELECT * FROM cupones WHERE codigo = ? AND activo = 1', [req.params.codigo]
    );
    if (!cupon) return fail(res, 'Cupón inválido o inactivo', 404);
    const ahora = new Date();
    if (cupon.fecha_inicio && new Date(cupon.fecha_inicio) > ahora)
      return fail(res, 'El cupón aún no está vigente');
    if (cupon.fecha_fin && new Date(cupon.fecha_fin) < ahora)
      return fail(res, 'El cupón ha expirado');
    return ok(res, { data: cupon });
  } catch { return fail(res, 'Error', 500); }
});

// Crear cupón
router.post('/', async (req, res) => {
  try {
    const {
      codigo, tipo = 'porcentaje', valor, descripcion,
      minimo_compra, maximo_descuento, usos_maximos,
      fecha_inicio, fecha_fin, activo = 1,
    } = req.body;
    if (!codigo || !valor) return fail(res, 'Código y valor son requeridos');
    const [r] = await db.query(
      `INSERT INTO cupones
         (codigo, tipo, valor, descripcion, minimo_compra, maximo_descuento,
          usos_maximos, fecha_inicio, fecha_fin, activo)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [codigo.toUpperCase(), tipo, valor, descripcion||null,
       minimo_compra||null, maximo_descuento||null, usos_maximos||null,
       fecha_inicio||null, fecha_fin||null, activo]
    );
    return ok(res, { data: { id: r.insertId } }, 'Cupón creado', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'El código ya existe');
    return fail(res, 'Error', 500);
  }
});

// Actualizar cupón
router.put('/:id', async (req, res) => {
  try {
    const {
      codigo, tipo, valor, descripcion, minimo_compra,
      maximo_descuento, usos_maximos, fecha_inicio, fecha_fin, activo,
    } = req.body;
    await db.query(
      `UPDATE cupones SET
         codigo=?, tipo=?, valor=?, descripcion=?, minimo_compra=?,
         maximo_descuento=?, usos_maximos=?, fecha_inicio=?, fecha_fin=?, activo=?
       WHERE id=?`,
      [codigo?.toUpperCase(), tipo, valor, descripcion||null, minimo_compra||null,
       maximo_descuento||null, usos_maximos||null, fecha_inicio||null, fecha_fin||null,
       activo, req.params.id]
    );
    return ok(res, {}, 'Cupón actualizado');
  } catch { return fail(res, 'Error', 500); }
});

// Eliminar cupón
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM cupones WHERE id=?', [req.params.id]);
    return ok(res, {}, 'Cupón eliminado');
  } catch { return fail(res, 'Error al eliminar', 500); }
});

module.exports = router;
