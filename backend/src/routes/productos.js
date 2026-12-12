const router = require('express').Router();
const ctrl = require('../controllers/productosController');

router.get('/mas-vendidos', ctrl.masVendidos);
router.post('/importar',    ctrl.importarMasivo);
router.get('/',             ctrl.listar);
router.get('/:id',   ctrl.obtener);
router.post('/',     ctrl.crear);
router.put('/:id',   ctrl.actualizar);
router.delete('/:id',ctrl.eliminar);

module.exports = router;
