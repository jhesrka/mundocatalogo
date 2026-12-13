require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { autoSetupIfNeeded } = require('./db/installer');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middlewares globales ──────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Archivos estáticos (uploads) ─────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
  maxAge: '30d',
  immutable: true,
}));

// Asegura auto-setup en el primer request cuando corre en serverless (Vercel)
let setupPromise = null;
app.use(async (req, res, next) => {
  if (process.env.AUTO_SETUP_DB === 'true') {
    if (!setupPromise) {
      setupPromise = autoSetupIfNeeded().catch(err => {
        console.error('❌ Error en auto-setup:', err.message);
      });
    }
    await setupPromise;
  }
  next();
});

// ── Rutas API ─────────────────────────────────────────────────
const { authMiddleware } = require('./middlewares/auth');
const db = require('./config/database');

const pickRouter = (mod, name) => {
  const fn = typeof mod === 'function' ? mod : mod?.default;
  if (typeof fn !== 'function') {
    const keys = mod && typeof mod === 'object' ? Object.keys(mod).join(',') : 'none';
    throw new TypeError(`Route "${name}" did not export a middleware function (type=${typeof mod}, keys=${keys})`);
  }
  return fn;
};

const apiRouter = express.Router();
apiRouter.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ ok: true, db: db.isPostgres ? 'postgres' : 'mysql', connected: true });
  } catch (err) {
    res.status(500).json({ ok: false, db: db.isPostgres ? 'postgres' : 'mysql', connected: false, error: err.message });
  }
});

apiRouter.use('/auth',          pickRouter(require('./routes/auth'), 'auth'));
apiRouter.use('/tienda',        pickRouter(require('./routes/tienda'), 'tienda'));
apiRouter.use('/pwa',           pickRouter(require('./routes/pwa'), 'pwa'));
apiRouter.use('/productos',     authMiddleware, pickRouter(require('./routes/productos'), 'productos'));
apiRouter.use('/categorias',    authMiddleware, pickRouter(require('./routes/categorias'), 'categorias'));
apiRouter.use('/marcas',        authMiddleware, pickRouter(require('./routes/marcas'), 'marcas'));
apiRouter.use('/inventario',    authMiddleware, pickRouter(require('./routes/inventario'), 'inventario'));
apiRouter.use('/pedidos',       authMiddleware, pickRouter(require('./routes/pedidos'), 'pedidos'));
apiRouter.use('/clientes',      authMiddleware, pickRouter(require('./routes/clientes'), 'clientes'));
apiRouter.use('/dashboard',     authMiddleware, pickRouter(require('./routes/dashboard'), 'dashboard'));
apiRouter.use('/usuarios',      authMiddleware, pickRouter(require('./routes/usuarios'), 'usuarios'));
apiRouter.use('/atributos',     authMiddleware, pickRouter(require('./routes/atributos'), 'atributos'));
apiRouter.use('/proveedores',   authMiddleware, pickRouter(require('./routes/proveedores'), 'proveedores'));
apiRouter.use('/compras',       authMiddleware, pickRouter(require('./routes/compras'), 'compras'));
apiRouter.use('/upload',        authMiddleware, pickRouter(require('./routes/upload'), 'upload'));
apiRouter.use('/configuracion', authMiddleware, pickRouter(require('./routes/configuracion'), 'configuracion'));
apiRouter.use('/cupones',       authMiddleware, pickRouter(require('./routes/cupones'), 'cupones'));
apiRouter.use('/valoraciones',  authMiddleware, pickRouter(require('./routes/valoraciones'), 'valoraciones'));

app.use('/api', apiRouter);

// ── Health check ──────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ ok: true, timestamp: new Date() }));

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ ok: false, message: 'Ruta no encontrada' }));

// ── Error handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Error no manejado:', err);
  res.status(500).json({ ok: false, message: 'Error interno del servidor' });
});

if (!process.env.VERCEL) {
  autoSetupIfNeeded()
    .catch(err => console.error('❌ Error en auto-setup:', err.message))
    .finally(() => {
      app.listen(PORT, () => {
        console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
        console.log(`📡 API disponible en http://localhost:${PORT}/api`);
      });
    });
}

module.exports = app;
