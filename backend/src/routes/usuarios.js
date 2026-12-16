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
    const { nombre, email, rol, activo, password } = req.body;
    const [rows] = await db.query('SELECT * FROM usuarios WHERE id = ?', [req.params.id]);
    if (!rows.length) return fail(res, 'Usuario no encontrado', 404);
    const actual = rows[0];

    const nuevoNombre = (nombre ?? actual.nombre).trim();
    const nuevoEmail = (email ?? actual.email).trim();
    const nuevoRol = rol ?? actual.rol;
    const nuevoActivo = activo ?? actual.activo;

    if (nuevoEmail !== actual.email) {
      const [dup] = await db.query('SELECT id FROM usuarios WHERE email = ? AND id != ?', [nuevoEmail, req.params.id]);
      if (dup.length) return fail(res, 'El email ya está registrado', 409);
    }

    if (password && password.trim()) {
      const hash = await bcrypt.hash(password.trim(), 10);
      await db.query(
        'UPDATE usuarios SET nombre=?, email=?, rol=?, activo=?, password_hash=? WHERE id=?',
        [nuevoNombre, nuevoEmail, nuevoRol, nuevoActivo, hash, req.params.id]
      );
    } else {
      await db.query(
        'UPDATE usuarios SET nombre=?, email=?, rol=?, activo=? WHERE id=?',
        [nuevoNombre, nuevoEmail, nuevoRol, nuevoActivo, req.params.id]
      );
    }
    return ok(res, {}, 'Usuario actualizado');
  } catch (e) { return fail(res, 'Error', 500); }
});

module.exports = router;
