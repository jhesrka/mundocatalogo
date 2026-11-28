const router = require('express').Router();
const db = require('../config/database');
const { ok, fail } = require('../utils/response');
const slugify = require('slugify');

router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM marcas WHERE activo = 1 ORDER BY nombre');
  return ok(res, { data: rows });
});

router.post('/', async (req, res) => {
  try {
    const { nombre, descripcion, logo_url } = req.body;
    if (!nombre) return fail(res, 'Nombre requerido');
    const slug = slugify(nombre, { lower: true, strict: true });
    const [r] = await db.query(
      'INSERT INTO marcas (nombre, slug, descripcion, logo_url) VALUES (?,?,?,?)',
      [nombre, slug, descripcion || null, logo_url || null]
    );
    return ok(res, { data: { id: r.insertId } }, 'Marca creada', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'La marca ya existe');
    return fail(res, 'Error', 500);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nombre, descripcion, logo_url, activo } = req.body;
    await db.query(
      'UPDATE marcas SET nombre=?, descripcion=?, logo_url=?, activo=? WHERE id=?',
      [nombre, descripcion, logo_url, activo, req.params.id]
    );
    return ok(res, {}, 'Marca actualizada');
  } catch (e) { return fail(res, 'Error', 500); }
});

router.delete('/:id', async (req, res) => {
  await db.query('UPDATE marcas SET activo = 0 WHERE id = ?', [req.params.id]);
  return ok(res, {}, 'Marca desactivada');
});

module.exports = router;
