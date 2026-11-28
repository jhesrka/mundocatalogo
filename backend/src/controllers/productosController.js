const db = require('../config/database');
const slugify = require('slugify');
const { deleteUnusedUpload } = require('../utils/uploadCleanup');
const { ok, fail, paginate } = require('../utils/response');

// GET /api/productos
exports.listar = async (req, res) => {
  try {
    const { page = 1, limit = 20, categoria, marca, busqueda, activo = 1, destacado } = req.query;
    const offset = (page - 1) * limit;

    let where = ['p.activo = ?'];
    let params = [activo];

    if (categoria) { where.push('p.categoria_id = ?'); params.push(categoria); }
    if (marca)     { where.push('p.marca_id = ?');     params.push(marca); }
    if (destacado) { where.push('p.destacado = ?');    params.push(destacado); }
    if (busqueda)  {
      where.push('(p.nombre LIKE ? OR p.codigo LIKE ? OR p.codigo_barras LIKE ?)');
      params.push(`%${busqueda}%`, `%${busqueda}%`, `%${busqueda}%`);
    }

    const whereStr = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM productos p ${whereStr}`,
      params
    );

    const [rows] = await db.query(
      `SELECT p.*, c.nombre AS categoria_nombre, m.nombre AS marca_nombre,
              u.abreviatura AS unidad,
              COALESCE(SUM(inv.stock_actual),0) AS stock_total
       FROM productos p
       LEFT JOIN categorias c     ON c.id = p.categoria_id
       LEFT JOIN marcas m         ON m.id = p.marca_id
       LEFT JOIN unidades_medida u ON u.id = p.unidad_id
       LEFT JOIN inventario inv   ON inv.producto_id = p.id
       ${whereStr}
       GROUP BY p.id
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    return paginate(res, rows, total, page, limit);
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al listar productos', 500);
  }
};

// GET /api/productos/:id
exports.obtener = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, c.nombre AS categoria_nombre, m.nombre AS marca_nombre
       FROM productos p
       LEFT JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN marcas m     ON m.id = p.marca_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return fail(res, 'Producto no encontrado', 404);

    const producto = rows[0];

    // Imágenes
    const [imagenes] = await db.query(
      'SELECT * FROM producto_imagenes WHERE producto_id = ? ORDER BY orden',
      [producto.id]
    );

    // Variantes con sus atributos
    const attrConcat = db.sql.groupConcat(['a.nombre', "':'", 'av.valor'], ' | ');
    const [variantes] = await db.query(
      `SELECT v.*, ${attrConcat} AS atributos
       FROM producto_variantes v
       LEFT JOIN variante_atributos va ON va.variante_id = v.id
       LEFT JOIN atributo_valores av   ON av.id = va.atributo_valor_id
       LEFT JOIN atributos a           ON a.id = av.atributo_id
       WHERE v.producto_id = ? AND v.activo = 1
       GROUP BY v.id`,
      [producto.id]
    );

    // Stock total
    const [[inv]] = await db.query(
      'SELECT COALESCE(SUM(stock_actual),0) AS stock_total FROM inventario WHERE producto_id = ?',
      [producto.id]
    );

    return ok(res, { data: { ...producto, imagenes, variantes, stock_total: inv.stock_total } });
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al obtener producto', 500);
  }
};

// POST /api/productos
exports.crear = async (req, res) => {
  try {
    const {
      codigo, nombre, descripcion, descripcion_corta, categoria_id, marca_id,
      unidad_id, precio_costo, precio_venta, precio_oferta, impuesto_pct,
      tiene_variantes, imagen_principal, peso_kg, es_perecedero, activo, destacado,
      stock_inicial
    } = req.body;

    if (!nombre || !categoria_id || !precio_venta) {
      return fail(res, 'Nombre, categoría y precio de venta son requeridos');
    }

    const slug = slugify(nombre, { lower: true, strict: true }) + '-' + Date.now();
    const codigoFinal = codigo || `PROD-${Date.now()}`;

    const [result] = await db.query(
      `INSERT INTO productos
       (codigo, nombre, slug, descripcion, descripcion_corta, categoria_id, marca_id,
        unidad_id, precio_costo, precio_venta, precio_oferta, impuesto_pct,
        tiene_variantes, imagen_principal, peso_kg, es_perecedero, activo, destacado)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [codigoFinal, nombre, slug, descripcion || null, descripcion_corta || null, categoria_id, marca_id || null,
       unidad_id || null, precio_costo || 0, precio_venta, precio_oferta || null,
       impuesto_pct || 0, tiene_variantes || 0, imagen_principal || null, peso_kg || null, es_perecedero || 0,
       activo !== undefined ? activo : 1, destacado || 0]
    );

    // Crear inventario inicial en almacén principal
    const stockIni = Math.max(0, parseFloat(stock_inicial) || 0);
    const [[almacen]] = await db.query('SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1');
    if (almacen) {
      const [invRes] = await db.query(
        'INSERT INTO inventario (producto_id, almacen_id, stock_actual) VALUES (?,?,?)',
        [result.insertId, almacen.id, stockIni]
      );
      if (stockIni > 0 && invRes.insertId) {
        await db.query(
          `INSERT INTO movimientos_stock (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, observacion)
           VALUES (?,'entrada',?,0,?,'Stock inicial al crear producto')`,
          [invRes.insertId, stockIni, stockIni]
        );
      }
    }

    return ok(res, { data: { id: result.insertId } }, 'Producto creado', 201);
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') return fail(res, 'El código del producto ya existe');
    return fail(res, 'Error al crear producto', 500);
  }
};

// PUT /api/productos/:id
exports.actualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const campos = req.body;

    // Campos de texto — permiten null
    const textoCampos  = ['descripcion','descripcion_corta','imagen_principal'];
    // Campos FK (INT) — string vacío → null
    const fkCampos     = ['categoria_id','marca_id','unidad_id'];
    // Campos numéricos — string vacío → null
    const numCampos    = ['precio_costo','precio_venta','precio_oferta','impuesto_pct','peso_kg'];
    // Campos booleanos — siempre 0 o 1
    const boolCampos   = ['tiene_variantes','es_perecedero','activo','destacado'];
    // Campos de texto obligatorio
    const strCampos    = ['nombre'];

    const todos = [...strCampos, ...textoCampos, ...fkCampos, ...numCampos, ...boolCampos];

    const updates = [];
    const values  = [];

    for (const key of todos) {
      if (campos[key] === undefined) continue;
      let val = campos[key];

      if (fkCampos.includes(key) || numCampos.includes(key)) {
        // Convertir string vacío o 0 a null para FK; mantener 0 solo en numéricos
        val = (val === '' || val === null) ? null : Number(val) || null;
        if (fkCampos.includes(key) && val === 0) val = null;
      } else if (boolCampos.includes(key)) {
        val = val ? 1 : 0;
      } else {
        val = val === '' ? null : val;
      }

      updates.push(`${key} = ?`);
      values.push(val);
    }

    if (!updates.length) return fail(res, 'No hay campos para actualizar');

    // Validar que categoria_id no sea null (es NOT NULL en BD)
    const catIdx = todos.indexOf('categoria_id');
    if (campos.categoria_id !== undefined) {
      const catVal = campos.categoria_id;
      if (!catVal || catVal === '' || catVal === '0') {
        return fail(res, 'La categoría es obligatoria');
      }
    }

    const [[prevProd]] = await db.query('SELECT imagen_principal FROM productos WHERE id = ?', [id]);

    values.push(id);
    await db.query(`UPDATE productos SET ${updates.join(', ')} WHERE id = ?`, values);

    if (campos.imagen_principal !== undefined && prevProd?.imagen_principal) {
      const nuevaImg = campos.imagen_principal === '' ? null : campos.imagen_principal;
      if (prevProd.imagen_principal !== nuevaImg) {
        await deleteUnusedUpload(db, prevProd.imagen_principal);
      }
    }

    return ok(res, {}, 'Producto actualizado');
  } catch (err) {
    console.error('Error actualizar producto:', err.message);
    return fail(res, err.sqlMessage || 'Error al actualizar producto', 500);
  }
};

// DELETE /api/productos/:id  (soft delete)
exports.eliminar = async (req, res) => {
  try {
    await db.query('UPDATE productos SET activo = 0 WHERE id = ?', [req.params.id]);
    return ok(res, {}, 'Producto desactivado');
  } catch (err) {
    return fail(res, 'Error al eliminar producto', 500);
  }
};

// GET /api/productos/mas-vendidos
exports.masVendidos = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.imagen_principal, p.precio_venta, p.slug,
              COALESCE(SUM(pi.cantidad), 0) AS total_vendido
       FROM productos p
       LEFT JOIN pedido_items pi ON pi.producto_id = p.id
       LEFT JOIN pedidos pe ON pe.id = pi.pedido_id AND pe.estado NOT IN ('cancelado','devuelto')
       WHERE p.activo = 1
       GROUP BY p.id
       ORDER BY total_vendido DESC
       LIMIT ?`,
      [parseInt(limit)]
    );
    return ok(res, { data: rows });
  } catch (err) {
    console.error(err);
    return fail(res, 'Error', 500);
  }
};
