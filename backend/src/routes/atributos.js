const router = require('express').Router();
const ctrl = require('../controllers/variantesController');
const db = require('../config/database');
const { ok, fail } = require('../utils/response');

router.get('/',  ctrl.listarAtributos);

router.post('/', async (req, res) => {
  try {
    const { nombre, tipo } = req.body;
    if (!nombre) return fail(res, 'Nombre requerido');
    const [r] = await db.query(
      'INSERT INTO atributos (nombre, tipo) VALUES (?,?)',
      [nombre, tipo || 'texto']
    );
    return ok(res, { data: { id: r.insertId } }, 'Atributo creado', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'El atributo ya existe');
    return fail(res, 'Error', 500);
  }
});

router.post('/:id/valores', ctrl.agregarValor);

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM atributo_valores WHERE atributo_id = ?', [req.params.id]);
    const [r] = await db.query('DELETE FROM atributos WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return fail(res, 'Atributo no encontrado', 404);
    return ok(res, {}, 'Atributo eliminado');
  } catch (e) {
    if (e.code === 'ER_ROW_IS_REFERENCED_2' || e.code === '23503') {
      return fail(res, 'No se puede eliminar porque está en uso por variantes de productos', 409);
    }
    return fail(res, 'Error al eliminar atributo', 500);
  }
});

module.exports = router;
