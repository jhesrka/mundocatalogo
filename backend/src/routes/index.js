const router = require("express").Router();
const { authMiddleware } = require("../middlewares/auth");

// Rutas publicas
router.use("/auth",   require("./auth"));
router.use("/tienda", require("./tienda"));
router.use("/pwa",    require("./pwa"));

// Rutas protegidas
router.use("/productos",    authMiddleware, require("./productos"));
router.use("/categorias",   authMiddleware, require("./categorias"));
router.use("/marcas",       authMiddleware, require("./marcas"));
router.use("/inventario",   authMiddleware, require("./inventario"));
router.use("/pedidos",      authMiddleware, require("./pedidos"));
router.use("/clientes",     authMiddleware, require("./clientes"));
router.use("/dashboard",    authMiddleware, require("./dashboard"));
router.use("/usuarios",     authMiddleware, require("./usuarios"));
router.use("/atributos",    authMiddleware, require("./atributos"));
router.use("/proveedores",  authMiddleware, require("./proveedores"));
router.use("/compras",      authMiddleware, require("./compras"));
router.use("/upload",       authMiddleware, require("./upload"));
router.use("/configuracion", authMiddleware, require("./configuracion"));
router.use("/cupones",      authMiddleware, require("./cupones"));
router.use("/valoraciones", authMiddleware, require("./valoraciones"));

module.exports = router;
