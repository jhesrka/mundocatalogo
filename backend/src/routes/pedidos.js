const router = require('express').Router();
const ctrl = require('../controllers/pedidosController');

router.get('/',                    ctrl.listar);
router.get('/:id',                 ctrl.obtener);
router.post('/',                   ctrl.crear);
router.patch('/:id/estado',        ctrl.actualizarEstado);
router.get('/:id/notas',           ctrl.obtenerNotas);
router.post('/:id/notas',          ctrl.agregarNota);
router.get('/:id/historial',       ctrl.historialEstados);

module.exports = router;
