const router = require('express').Router();
const db = require('../config/database');
const bcrypt = require('bcryptjs');
const { ok, fail } = require('../utils/response');
const { requireRol } = require('../middlewares/auth');

router.get('/', requireRol('admin','supervisor'), async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, nombre, email, rol, activo, ultimo_acceso, created_at FROM usuarios ORDER BY nombre'
  );
  return ok(res, { data: rows });
});

router.post('/', requireRol('admin'), async (req, res) => {
  try {
    const { nombre, email, password, rol } = req.body;
    if (!nombre || !email || !password) return fail(res, 'Nombre, email y contraseña son requeridos');
    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.query(
      'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?,?,?,?)',
      [nombre, email, hash, rol || 'vendedor']
    );
    return ok(res, { data: { id: r.insertId } }, 'Usuario creado', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY' || e.code === '23505') return fail(res, 'El email ya está registrado');
    return fail(res, 'Error', 500);
  }
});

router.put('/:id', requireRol('admin'), async (req, res) => {
  try {
    const { nombre, rol, activo } = req.body;
    await db.query('UPDATE usuarios SET nombre=?, rol=?, activo=? WHERE id=?',
      [nombre, rol, activo, req.params.id]);
    return ok(res, {}, 'Usuario actualizado');
  } catch (e) { return fail(res, 'Error', 500); }
});

module.exports = router;
