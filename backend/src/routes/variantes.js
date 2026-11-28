const router = require('express').Router({ mergeParams: true });
const ctrl = require('../controllers/variantesController');

router.get('/',       ctrl.listar);
router.post('/',      ctrl.crear);
router.put('/:vid',   ctrl.actualizar);
router.delete('/:vid',ctrl.eliminar);

module.exports = router;
