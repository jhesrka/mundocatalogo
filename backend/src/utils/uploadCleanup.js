const fs = require('fs');
const path = require('path');

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

/**
 * Elimina físicamente un archivo local en /uploads/... si ya no está referenciado en la BD.
 */
async function deleteUnusedUpload(db, url) {
  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) return false;

  const rel = url.replace(/^\/uploads\//, '');
  const fullPath = path.resolve(UPLOADS_ROOT, rel);
  if (!fullPath.startsWith(UPLOADS_ROOT + path.sep)) return false;

  const checks = [
    ['SELECT COUNT(*) AS n FROM productos WHERE imagen_principal = ?', [url]],
    ['SELECT COUNT(*) AS n FROM producto_imagenes WHERE url = ?', [url]],
    ['SELECT COUNT(*) AS n FROM producto_variantes WHERE imagen_url = ?', [url]],
    ['SELECT COUNT(*) AS n FROM categorias WHERE imagen_url = ?', [url]],
    ['SELECT COUNT(*) AS n FROM marcas WHERE logo_url = ?', [url]],
    ["SELECT COUNT(*) AS n FROM configuracion WHERE clave IN ('tienda_logo', 'tienda_favicon', 'tienda_hero_bg_imagen') AND valor = ?", [url]],
  ];

  for (const [sql, params] of checks) {
    try {
      const [[row]] = await db.query(sql, params);
      if (row?.n > 0) return false;
    } catch {
      // Si alguna tabla/columna no aplica, continuar
    }
  }

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    return true;
  }
  return false;
}

module.exports = { deleteUnusedUpload, UPLOADS_ROOT };
