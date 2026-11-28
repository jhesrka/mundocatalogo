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

module.exports = router;
