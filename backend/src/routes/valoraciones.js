const router = require('express').Router();
const db = require('../config/database');
const { ok, fail } = require('../utils/response');

// ── Migración automática ──────────────────────────────────────────────────
const ensureTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS valoraciones (
      id           INT AUTO_INCREMENT PRIMARY KEY,
      producto_id  INT UNSIGNED NOT NULL,
      cliente_id   INT UNSIGNED NOT NULL,
      pedido_id    INT UNSIGNED,
      puntuacion   TINYINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
      titulo       VARCHAR(120),
      comentario   TEXT,
      estado       ENUM('pendiente','aprobada','rechazada') DEFAULT 'pendiente',
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_val (producto_id, cliente_id),
      FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
};
ensureTable().catch(console.error);

// GET  /api/valoraciones          — admin: lista todas con filtros
router.get('/', async (req, res) => {
  try {
    const { estado, page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;
    let where = ['1=1'];
    const params = [];
    if (estado) { where.push('v.estado = ?'); params.push(estado); }
    const whereStr = `WHERE ${where.join(' AND ')}`;
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM valoraciones v ${whereStr}`, params
    );
    const [rows] = await db.query(
      `SELECT v.*, p.nombre AS producto_nombre, p.imagen_principal,
              CONCAT(c.nombres,' ',COALESCE(c.apellidos,'')) AS cliente_nombre
       FROM valoraciones v
       JOIN productos p ON p.id = v.producto_id
       JOIN clientes  c ON c.id = v.cliente_id
       ${whereStr}
       ORDER BY v.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    return ok(res, { data: rows, pagination: { total, page: +page, limit: +limit, totalPages: Math.ceil(total / limit) } });
  } catch (err) { console.error(err); return fail(res, 'Error', 500); }
});

// PATCH /api/valoraciones/:id/estado  — admin: aprobar/rechazar
router.patch('/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    if (!['aprobada','rechazada','pendiente'].includes(estado)) return fail(res, 'Estado inválido');
    await db.query('UPDATE valoraciones SET estado = ? WHERE id = ?', [estado, req.params.id]);
    return ok(res, {}, 'Estado actualizado');
  } catch (err) { return fail(res, 'Error', 500); }
});

// DELETE /api/valoraciones/:id  — admin: eliminar
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM valoraciones WHERE id = ?', [req.params.id]);
    return ok(res, {}, 'Eliminada');
  } catch (err) { return fail(res, 'Error', 500); }
});

module.exports = router;
