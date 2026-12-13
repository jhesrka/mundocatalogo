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
const routesMod = require('./routes/index.js');
const apiRoutes = typeof routesMod === 'function' ? routesMod : routesMod?.default;
app.use('/api', apiRoutes);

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
