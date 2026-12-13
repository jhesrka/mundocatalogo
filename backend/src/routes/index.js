const router = require("express").Router();
const { authMiddleware } = require("../middlewares/auth");

const pickRouter = (mod, name) => {
  const fn = typeof mod === "function" ? mod : mod?.default;
  if (typeof fn !== "function") {
    throw new TypeError(`Route module "${name}" did not export a router function (got ${typeof mod})`);
  }
  return fn;
};

// Rutas publicas
router.use("/auth",   pickRouter(require("./auth.js"), "auth"));
router.use("/tienda", pickRouter(require("./tienda.js"), "tienda"));
router.use("/pwa",    pickRouter(require("./pwa.js"), "pwa"));

// Rutas protegidas
router.use("/productos",     authMiddleware, pickRouter(require("./productos.js"), "productos"));
router.use("/categorias",    authMiddleware, pickRouter(require("./categorias.js"), "categorias"));
router.use("/marcas",        authMiddleware, pickRouter(require("./marcas.js"), "marcas"));
router.use("/inventario",    authMiddleware, pickRouter(require("./inventario.js"), "inventario"));
router.use("/pedidos",       authMiddleware, pickRouter(require("./pedidos.js"), "pedidos"));
router.use("/clientes",      authMiddleware, pickRouter(require("./clientes.js"), "clientes"));
router.use("/dashboard",     authMiddleware, pickRouter(require("./dashboard.js"), "dashboard"));
router.use("/usuarios",      authMiddleware, pickRouter(require("./usuarios.js"), "usuarios"));
router.use("/atributos",     authMiddleware, pickRouter(require("./atributos.js"), "atributos"));
router.use("/proveedores",   authMiddleware, pickRouter(require("./proveedores.js"), "proveedores"));
router.use("/compras",       authMiddleware, pickRouter(require("./compras.js"), "compras"));
router.use("/upload",        authMiddleware, pickRouter(require("./upload.js"), "upload"));
router.use("/configuracion", authMiddleware, pickRouter(require("./configuracion.js"), "configuracion"));
router.use("/cupones",       authMiddleware, pickRouter(require("./cupones.js"), "cupones"));
router.use("/valoraciones",  authMiddleware, pickRouter(require("./valoraciones.js"), "valoraciones"));

module.exports = router;
