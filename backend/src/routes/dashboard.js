const router = require('express').Router();
const ctrl = require('../controllers/dashboardController');

router.get('/resumen',            ctrl.resumen);
router.get('/ventas-por-dia',     ctrl.ventasPorDia);
router.get('/ventas-por-categoria', ctrl.ventasPorCategoria);
router.get('/top-clientes',       ctrl.topClientes);
router.get('/ultimos-pedidos',    ctrl.ultimosPedidos);
router.get('/bajo-stock',         ctrl.bajoStock);
router.get('/productos-top',      ctrl.productosTop);

module.exports = router;
