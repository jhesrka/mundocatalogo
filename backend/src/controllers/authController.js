const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { ok, fail } = require('../utils/response');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return fail(res, 'Email y contraseña requeridos');

    const [rows] = await db.query(
      'SELECT * FROM usuarios WHERE email = ? AND activo = 1',
      [email]
    );
    if (!rows.length) return fail(res, 'Credenciales inválidas', 401);

    const usuario = rows[0];
    const valid = await bcrypt.compare(password, usuario.password_hash);
    if (!valid) return fail(res, 'Credenciales inválidas', 401);

    // Actualizar último acceso
    await db.query('UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?', [usuario.id]);

    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const { password_hash, ...userData } = usuario;
    return ok(res, { data: { usuario: userData, token } }, 'Login exitoso');
  } catch (err) {
    console.error(err);
    return fail(res, 'Error interno del servidor', 500);
  }
};

exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nombre, email, rol, foto_url, ultimo_acceso FROM usuarios WHERE id = ?',
      [req.user.id]
    );
    if (!rows.length) return fail(res, 'Usuario no encontrado', 404);
    return ok(res, { data: rows[0] });
  } catch (err) {
    return fail(res, 'Error interno del servidor', 500);
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { password_actual, password_nueva } = req.body;
    const [rows] = await db.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
    if (!rows.length) return fail(res, 'Usuario no encontrado', 404);

    const valid = await bcrypt.compare(password_actual, rows[0].password_hash);
    if (!valid) return fail(res, 'Contraseña actual incorrecta', 401);

    const hash = await bcrypt.hash(password_nueva, 10);
    await db.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    return ok(res, {}, 'Contraseña actualizada');
  } catch (err) {
    return fail(res, 'Error interno', 500);
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { nombre, email, password_actual, password_nueva } = req.body;
    const [rows] = await db.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
    if (!rows.length) return fail(res, 'Usuario no encontrado', 404);

    const usuario = rows[0];
    const nuevoNombre = (nombre ?? usuario.nombre).trim();
    const nuevoEmail = (email ?? usuario.email).trim();
    if (!nuevoNombre || !nuevoEmail) {
      return fail(res, 'Nombre y correo son requeridos', 400);
    }

    const cambiaEmail = nuevoEmail !== usuario.email;
    const cambiaPassword = Boolean(password_nueva && password_nueva.trim());

    if (cambiaEmail || cambiaPassword) {
      if (!password_actual) {
        return fail(res, 'Ingresa tu contraseña actual para confirmar los cambios', 400);
      }
      const valid = await bcrypt.compare(password_actual, usuario.password_hash);
      if (!valid) return fail(res, 'Contraseña actual incorrecta', 401);
    }

    if (cambiaEmail) {
      const [dup] = await db.query(
        'SELECT id FROM usuarios WHERE email = ? AND id != ?',
        [nuevoEmail, req.user.id]
      );
      if (dup.length) return fail(res, 'Ese correo ya está registrado', 409);
    }

    if (cambiaPassword) {
      const hash = await bcrypt.hash(password_nueva, 10);
      await db.query(
        'UPDATE usuarios SET nombre = ?, email = ?, password_hash = ? WHERE id = ?',
        [nuevoNombre, nuevoEmail, hash, req.user.id]
      );
    } else {
      await db.query(
        'UPDATE usuarios SET nombre = ?, email = ? WHERE id = ?',
        [nuevoNombre, nuevoEmail, req.user.id]
      );
    }

    const [updated] = await db.query(
      'SELECT id, nombre, email, rol, foto_url, ultimo_acceso FROM usuarios WHERE id = ?',
      [req.user.id]
    );
    return ok(res, { data: updated[0] }, 'Perfil actualizado');
  } catch (err) {
    console.error(err);
    return fail(res, 'Error interno del servidor', 500);
  }
};
