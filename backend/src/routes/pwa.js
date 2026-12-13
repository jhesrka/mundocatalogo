const router = require('express').Router();
const db = require('../config/database');
const { ok, fail } = require('../utils/response');
const { authMiddleware } = require('../middlewares/auth');

// GET /api/pwa/admin-manifest.json  (Público: exclusivo para scope /admin)
router.get('/admin-manifest.json', async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT clave, valor FROM configuracion WHERE clave IN ('tienda_nombre', 'tienda_color_primario')"
    );
    const cfg = {};
    rows.forEach((r) => {
      cfg[r.clave] = r.valor;
    });

    const nombreTienda = (cfg.tienda_nombre || 'TiendaOnline').trim();
    const color = /^#[0-9A-Fa-f]{6}$/.test(cfg.tienda_color_primario || '')
      ? cfg.tienda_color_primario
      : '#4f46e5';

    const manifest = {
      id: '/admin',
      name: `${nombreTienda} · Admin`,
      short_name: `${nombreTienda.slice(0, 12)} Admin`,
      description: `Panel administrativo de ${nombreTienda} con alertas de pedidos en tiempo real.`,
      start_url: '/admin',
      scope: '/admin',
      display: 'standalone',
      orientation: 'any',
      background_color: '#0f172a',
      theme_color: color,
      lang: 'es',
      icons: [
        {
          src: '/pwa-icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: '/pwa-icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ],
      shortcuts: [
        {
          name: 'Ventas y Pedidos',
          short_name: 'Pedidos',
          url: '/admin/pedidos',
          icons: [{ src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
        {
          name: 'Productos',
          short_name: 'Productos',
          url: '/admin/productos',
          icons: [{ src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
      ],
    };

    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    return res.json(manifest);
  } catch (err) {
    console.error('Error generando admin-manifest.json:', err.message);
    return fail(res, 'Error al generar manifest', 500);
  }
});

// GET /api/pwa/vapid-public-key
router.get('/vapid-public-key', authMiddleware, async (req, res) => {
  try {
    const { getPublicVapidKey } = require('../utils/webPush');
    const publicKey = await getPublicVapidKey();
    return ok(res, { data: { publicKey } });
  } catch (err) {
    console.error('Error obteniendo VAPID key:', err.message);
    return fail(res, 'Error obteniendo clave VAPID', 500);
  }
});

// POST /api/pwa/subscribe
router.post('/subscribe', authMiddleware, async (req, res) => {
  try {
    const { saveSubscription } = require('../utils/webPush');
    const { subscription } = req.body;
    await saveSubscription({
      usuarioId: req.usuario?.id,
      subscription,
      userAgent: req.headers['user-agent'],
    });
    return ok(res, { data: { subscribed: true } }, 'Notificaciones activadas en este dispositivo');
  } catch (err) {
    console.error('Error guardando suscripción push:', err.message);
    return fail(res, err.message || 'No se pudo activar las notificaciones', 400);
  }
});

// POST /api/pwa/unsubscribe
router.post('/unsubscribe', authMiddleware, async (req, res) => {
  try {
    const { removeSubscription } = require('../utils/webPush');
    const { endpoint } = req.body;
    await removeSubscription(endpoint);
    return ok(res, { data: { subscribed: false } }, 'Notificaciones desactivadas en este dispositivo');
  } catch (err) {
    console.error('Error eliminando suscripción push:', err.message);
    return fail(res, 'No se pudo desactivar las notificaciones', 500);
  }
});

// POST /api/pwa/test-push
router.post('/test-push', authMiddleware, async (req, res) => {
  try {
    const { enviarPushAdmins } = require('../utils/webPush');
    const result = await enviarPushAdmins({
      title: '🔔 Prueba de Notificaciones Admin',
      body: 'Así recibirás los avisos cada vez que llegue un nuevo pedido en tu tienda.',
      url: '/admin/pedidos',
      tag: 'test-push',
    });
    if (result.total === 0) {
      return fail(res, 'Activa primero las notificaciones en este dispositivo', 400);
    }
    return ok(res, { data: result }, `Notificación enviada (${result.sent}/${result.total} dispositivos)`);
  } catch (err) {
    console.error('Error enviando push de prueba:', err.message);
    return fail(res, 'Error al enviar notificación de prueba', 500);
  }
});

module.exports = router;
