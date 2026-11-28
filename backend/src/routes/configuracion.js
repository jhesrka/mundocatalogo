const router = require('express').Router();
const db = require('../config/database');
const { ok, fail } = require('../utils/response');
const { requireRol } = require('../middlewares/auth');
const { deleteUnusedUpload } = require('../utils/uploadCleanup');

// GET /api/configuracion
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM configuracion ORDER BY clave');
    const config = {};
    rows.forEach(r => { config[r.clave] = r.valor; });
    return ok(res, { data: config });
  } catch (e) { return fail(res, 'Error', 500); }
});

// PUT /api/configuracion  — actualizar múltiples claves a la vez
router.put('/', requireRol('admin'), async (req, res) => {
  try {
    let oldLogo = null;
    let oldFavicon = null;
    let oldHeroBg = null;
    if (req.body.tienda_logo !== undefined) {
      const [[row]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'tienda_logo'");
      oldLogo = row?.valor || null;
    }
    if (req.body.tienda_favicon !== undefined) {
      const [[row]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'tienda_favicon'");
      oldFavicon = row?.valor || null;
    }
    if (req.body.tienda_hero_bg_imagen !== undefined) {
      const [[row]] = await db.query("SELECT valor FROM configuracion WHERE clave = 'tienda_hero_bg_imagen'");
      oldHeroBg = row?.valor || null;
    }

    const entries = Object.entries(req.body);
    const upsertSql = db.sql.upsert('configuracion', ['clave', 'valor'], ['clave'], ['valor']);
    for (const [clave, valor] of entries) {
      const valStr = typeof valor === 'object' && valor !== null ? JSON.stringify(valor) : valor;
      await db.query(upsertSql, [clave, valStr]);
    }

    if (oldLogo && req.body.tienda_logo !== oldLogo) {
      await deleteUnusedUpload(db, oldLogo);
    }
    if (oldFavicon && req.body.tienda_favicon !== oldFavicon) {
      await deleteUnusedUpload(db, oldFavicon);
    }
    if (oldHeroBg && req.body.tienda_hero_bg_imagen !== oldHeroBg) {
      await deleteUnusedUpload(db, oldHeroBg);
    }

    return ok(res, {}, 'Configuración guardada');
  } catch (e) { return fail(res, 'Error', 500); }
});

// GET /api/configuracion/publica — sin auth, para el frontend público
router.get('/publica', async (req, res) => {
  try {
    const claves = ['tienda_nombre','tienda_moneda','tienda_moneda_simbolo','tienda_logo','tienda_favicon','tienda_logo_modo','tienda_logo_fondo','impuesto_nombre','impuesto_porcentaje','tienda_tema','tienda_color_primario','tienda_color_boton','tienda_estilo_boton','tienda_nav_categorias','tienda_sin_stock_modo','tienda_whatsapp_activo','tienda_whatsapp_numero','tienda_hero_productos','tienda_hero_bg_tipo','tienda_hero_bg_color','tienda_hero_bg_imagen','tienda_beneficios_activo','tienda_beneficios','tienda_redes_sociales','tienda_footer_descripcion','tienda_politicas','tienda_email','tienda_telefono','tienda_pais','tienda_horario'];
    const [rows] = await db.query(`SELECT clave, valor FROM configuracion WHERE clave IN (${claves.map(() => '?').join(',')})`, claves);
    const config = {};
    rows.forEach(r => { config[r.clave] = r.valor; });
    return ok(res, { data: config });
  } catch (e) { return fail(res, 'Error', 500); }
});

module.exports = router;
