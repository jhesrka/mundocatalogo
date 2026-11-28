const router = require('express').Router();
const db = require('../config/database');
const { ok, fail } = require('../utils/response');
const slugify = require('slugify');

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, parent.nombre AS parent_nombre
       FROM categorias c
       LEFT JOIN categorias parent ON parent.id = c.parent_id
       ORDER BY c.nombre ASC`
    );
    return ok(res, { data: rows });
  } catch (e) { return fail(res, 'Error', 500); }
});

router.get('/arbol', async (req, res) => {
  try {
    const [all] = await db.query('SELECT * FROM categorias WHERE activo = 1 ORDER BY nombre ASC');
    const map = {};
    all.forEach(c => { map[c.id] = { ...c, children: [] }; });
    const tree = [];
    all.forEach(c => {
      if (c.parent_id && map[c.parent_id]) {
        map[c.id].parent_nombre = map[c.parent_id].nombre;
        map[c.parent_id].children.push(map[c.id]);
      } else {
        tree.push(map[c.id]);
      }
    });
    return ok(res, { data: tree });
  } catch (e) { return fail(res, 'Error', 500); }
});

router.post('/', async (req, res) => {
  try {
    const { nombre, descripcion, parent_id, orden } = req.body;
    if (!nombre) return fail(res, 'Nombre requerido');
    const slug = slugify(nombre, { lower: true, strict: true }) + '-' + Date.now();
    const [r] = await db.query(
      'INSERT INTO categorias (nombre, slug, descripcion, parent_id, orden) VALUES (?,?,?,?,?)',
      [nombre, slug, descripcion || null, parent_id || null, orden || 0]
    );
    return ok(res, { data: { id: r.insertId } }, 'Categoría creada', 201);
  } catch (e) { return fail(res, 'Error al crear categoría', 500); }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, descripcion, parent_id, orden, activo } = req.body;
    await db.query(
      'UPDATE categorias SET nombre=?, descripcion=?, parent_id=?, orden=?, activo=? WHERE id=?',
      [nombre, descripcion, parent_id || null, orden, activo, req.params.id]
    );
    return ok(res, {}, 'Categoría actualizada');
  } catch (e) { return fail(res, 'Error', 500); }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('UPDATE categorias SET activo = 0 WHERE id = ?', [req.params.id]);
    return ok(res, {}, 'Categoría desactivada');
  } catch (e) { return fail(res, 'Error', 500); }
});

module.exports = router;
