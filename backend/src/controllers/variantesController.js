const db = require('../config/database');
const { ok, fail } = require('../utils/response');

// GET /api/productos/:id/variantes
exports.listar = async (req, res) => {
  try {
    const attrTextSql = db.sql.groupConcat(['a.nombre', "':'", 'av.valor'], ' | ');
    const attrJsonSql = db.sql.jsonArrayAgg([
      ['atributo', 'a.nombre'],
      ['valor', 'av.valor'],
      ['hex', 'av.codigo_hex'],
    ]);
    const [variantes] = await db.query(
      `SELECT v.*,
              ${attrTextSql} AS atributos_texto,
              ${attrJsonSql} AS atributos_json,
              COALESCE(MAX(inv.stock_actual), 0) AS stock
       FROM producto_variantes v
       LEFT JOIN variante_atributos va  ON va.variante_id = v.id
       LEFT JOIN atributo_valores av    ON av.id = va.atributo_valor_id
       LEFT JOIN atributos a            ON a.id  = av.atributo_id
       LEFT JOIN inventario inv         ON inv.variante_id = v.id
       WHERE v.producto_id = ?
       GROUP BY v.id
       ORDER BY v.id`,
      [req.params.id]
    );
    return ok(res, { data: variantes });
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al obtener variantes', 500);
  }
};

// POST /api/productos/:id/variantes
exports.crear = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { sku_variante, precio_costo, precio_venta, precio_oferta, atributo_valor_ids, imagen_url } = req.body;

    if (!sku_variante) return fail(res, 'SKU de variante requerido');

    const [result] = await conn.query(
      `INSERT INTO producto_variantes (producto_id, sku_variante, precio_costo, precio_venta, precio_oferta, imagen_url)
       VALUES (?,?,?,?,?,?)`,
      [req.params.id, sku_variante, precio_costo || null, precio_venta || null,
       precio_oferta || null, imagen_url || null]
    );

    const variante_id = result.insertId;

    // Vincular atributos
    if (atributo_valor_ids?.length) {
      const insertVarAttrSql = db.sql.insertIgnore('variante_atributos', ['variante_id', 'atributo_valor_id']);
      for (const av_id of atributo_valor_ids) {
        await conn.query(insertVarAttrSql, [variante_id, av_id]);
      }
    }

    // Crear registro de inventario para la variante
    const [[almacen]] = await conn.query('SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1');
    if (almacen) {
      await conn.query(
        'INSERT INTO inventario (producto_id, variante_id, almacen_id, stock_actual) VALUES (?,?,?,0)',
        [req.params.id, variante_id, almacen.id]
      );
    }

    await conn.commit();
    return ok(res, { data: { id: variante_id } }, 'Variante creada', 201);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') return fail(res, 'El SKU de variante ya existe');
    console.error(err);
    return fail(res, 'Error al crear variante', 500);
  } finally {
    conn.release();
  }
};

// PUT /api/productos/:id/variantes/:vid
exports.actualizar = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { vid } = req.params;
    const { sku_variante, precio_costo, precio_venta, precio_oferta, imagen_url, activo, atributo_valor_ids } = req.body;

    await conn.query(
      `UPDATE producto_variantes SET sku_variante=?, precio_costo=?, precio_venta=?,
       precio_oferta=?, imagen_url=?, activo=? WHERE id=? AND producto_id=?`,
      [sku_variante, precio_costo || null, precio_venta || null, precio_oferta || null,
       imagen_url || null, activo !== undefined ? activo : 1, vid, req.params.id]
    );

    if (atributo_valor_ids) {
      await conn.query('DELETE FROM variante_atributos WHERE variante_id = ?', [vid]);
      const insertVarAttrSql = db.sql.insertIgnore('variante_atributos', ['variante_id', 'atributo_valor_id']);
      for (const av_id of atributo_valor_ids) {
        await conn.query(insertVarAttrSql, [vid, av_id]);
      }
    }

    await conn.commit();
    return ok(res, {}, 'Variante actualizada');
  } catch (err) {
    await conn.rollback();
    return fail(res, 'Error al actualizar variante', 500);
  } finally {
    conn.release();
  }
};

// DELETE /api/productos/:id/variantes/:vid
exports.eliminar = async (req, res) => {
  try {
    await db.query(
      'UPDATE producto_variantes SET activo = 0 WHERE id = ? AND producto_id = ?',
      [req.params.vid, req.params.id]
    );
    return ok(res, {}, 'Variante desactivada');
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};

// GET /api/atributos  — para los selects del formulario
exports.listarAtributos = async (req, res) => {
  try {
    const [atributos] = await db.query('SELECT * FROM atributos ORDER BY nombre');
    const [valores]   = await db.query(
      'SELECT av.*, a.nombre AS atributo_nombre FROM atributo_valores av JOIN atributos a ON a.id = av.atributo_id ORDER BY a.nombre, av.valor'
    );
    return ok(res, { data: { atributos, valores } });
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};

// POST /api/atributos/:id/valores
exports.agregarValor = async (req, res) => {
  try {
    const { valor, codigo_hex } = req.body;
    if (!valor) return fail(res, 'Valor requerido');
    const [r] = await db.query(
      'INSERT INTO atributo_valores (atributo_id, valor, codigo_hex) VALUES (?,?,?)',
      [req.params.id, valor, codigo_hex || null]
    );
    return ok(res, { data: { id: r.insertId } }, 'Valor agregado', 201);
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};
