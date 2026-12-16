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
       GROUP BY p.id, c.nombre, m.nombre, u.abreviatura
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

    if (!nombre || !categoria_id) {
      return fail(res, 'Nombre y categoría son requeridos');
    }

    const precioVentaFinal = precio_venta !== '' && precio_venta !== null && precio_venta !== undefined
      ? Math.max(0, Number(precio_venta) || 0)
      : 0;
    const slug = slugify(nombre, { lower: true, strict: true }) + '-' + Date.now();
    const codigoFinal = codigo || `PROD-${Date.now()}`;

    const [result] = await db.query(
      `INSERT INTO productos
       (codigo, nombre, slug, descripcion, descripcion_corta, categoria_id, marca_id,
        unidad_id, precio_costo, precio_venta, precio_oferta, impuesto_pct,
        tiene_variantes, imagen_principal, peso_kg, es_perecedero, activo, destacado)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [codigoFinal, nombre, slug, descripcion || null, descripcion_corta || null, categoria_id, marca_id || null,
       unidad_id || null, precio_costo || 0, precioVentaFinal, precio_oferta || null,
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
    try {
      await db.query(`UPDATE productos SET ${updates.join(', ')} WHERE id = ?`, values);
    } catch (err) {
      if (err.code === '22001' && db.isPostgres) {
        await db.query('ALTER TABLE productos ALTER COLUMN imagen_principal TYPE TEXT');
        await db.query(`UPDATE productos SET ${updates.join(', ')} WHERE id = ?`, values);
      } else {
        throw err;
      }
    }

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
       GROUP BY p.id, c.nombre, m.nombre, u.abreviatura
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

// POST /api/productos/importar
exports.importarMasivo = async (req, res) => {
  const { productos, modo_duplicado = 'actualizar' } = req.body;
  if (!Array.isArray(productos) || productos.length === 0) {
    return fail(res, 'No se recibieron productos para importar');
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [cats] = await conn.query('SELECT id, nombre, slug FROM categorias');
    const [marcas] = await conn.query('SELECT id, nombre, slug FROM marcas');
    const [unidades] = await conn.query('SELECT id, nombre, abreviatura FROM unidades_medida');
    const [[almacen]] = await conn.query('SELECT id FROM almacenes WHERE es_principal = 1 LIMIT 1');

    const catMap = new Map();
    cats.forEach(c => {
      if (c.nombre) catMap.set(c.nombre.trim().toLowerCase(), c.id);
      if (c.slug) catMap.set(c.slug.trim().toLowerCase(), c.id);
    });

    const marcaMap = new Map();
    marcas.forEach(m => {
      if (m.nombre) marcaMap.set(m.nombre.trim().toLowerCase(), m.id);
      if (m.slug) marcaMap.set(m.slug.trim().toLowerCase(), m.id);
    });

    const unidadMap = new Map();
    unidades.forEach(u => {
      if (u.abreviatura) unidadMap.set(u.abreviatura.trim().toLowerCase(), u.id);
      if (u.nombre) unidadMap.set(u.nombre.trim().toLowerCase(), u.id);
    });

    let creados = 0;
    let actualizados = 0;
    let omitidos = 0;
    let categorias_creadas = 0;
    let marcas_creadas = 0;

    const toBool = (val, def = 0) => {
      if (val === '' || val === null || val === undefined) return def;
      if (typeof val === 'boolean') return val ? 1 : 0;
      const s = String(val).trim().toLowerCase();
      if (['1', 'si', 'sí', 'true', 'yes', 'activo'].includes(s)) return 1;
      if (['0', 'no', 'false', 'inactivo'].includes(s)) return 0;
      return def;
    };

    const toNumOrNull = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      const n = Number(String(val).replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    };

    const resolveCategoria = async (raw) => {
      const nombre = String(raw || '').trim() || 'Sin categoría';
      const key = nombre.toLowerCase();
      if (catMap.has(key)) return catMap.get(key);
      const slugBase = slugify(nombre, { lower: true, strict: true }) || 'categoria';
      if (catMap.has(slugBase)) return catMap.get(slugBase);
      const slugFinal = `${slugBase}-${Date.now().toString().slice(-4)}`;
      const [ins] = await conn.query(
        'INSERT INTO categorias (nombre, slug, activo) VALUES (?,?,1)',
        [nombre, slugFinal]
      );
      catMap.set(key, ins.insertId);
      catMap.set(slugFinal, ins.insertId);
      categorias_creadas++;
      return ins.insertId;
    };

    const resolveMarca = async (raw) => {
      const nombre = String(raw || '').trim();
      if (!nombre) return null;
      const key = nombre.toLowerCase();
      if (marcaMap.has(key)) return marcaMap.get(key);
      const slugBase = slugify(nombre, { lower: true, strict: true }) || 'marca';
      if (marcaMap.has(slugBase)) return marcaMap.get(slugBase);
      const slugFinal = `${slugBase}-${Date.now().toString().slice(-4)}`;
      const [ins] = await conn.query(
        'INSERT INTO marcas (nombre, slug, activo) VALUES (?,?,1)',
        [nombre, slugFinal]
      );
      marcaMap.set(key, ins.insertId);
      marcaMap.set(slugFinal, ins.insertId);
      marcas_creadas++;
      return ins.insertId;
    };

    const resolveUnidad = (raw) => {
      const u = String(raw || '').trim().toLowerCase();
      return u ? (unidadMap.get(u) || null) : null;
    };

    const tsBase = Date.now();
    for (let i = 0; i < productos.length; i++) {
      const item = productos[i] || {};
      const hasAnyValue = Object.values(item).some(v => v !== null && v !== undefined && String(v).trim() !== '');
      if (!hasAnyValue) continue;

      const codigoRaw = String(item.codigo || '').trim();
      const codigoFinal = codigoRaw || `PROD-${tsBase}-${i + 1}`;
      const nombreFinal = String(item.nombre || '').trim() || codigoFinal;
      const categoriaId = await resolveCategoria(item.categoria);
      const marcaId = await resolveMarca(item.marca);
      const unidadId = resolveUnidad(item.unidad);

      const precioVenta = Math.max(0, toNumOrNull(item.precio_venta) ?? 0);
      const precioOferta = toNumOrNull(item.precio_oferta);
      const precioCosto = Math.max(0, toNumOrNull(item.precio_costo) ?? 0);
      const impuestoPct = Math.max(0, toNumOrNull(item.impuesto_pct) ?? 0);
      const pesoKg = toNumOrNull(item.peso_kg);
      const codigoBarras = String(item.codigo_barras || '').trim() || null;
      const descCorta = String(item.descripcion_corta || '').trim() || null;
      const descLarga = String(item.descripcion || '').trim() || null;
      const esPerecedero = toBool(item.es_perecedero, 0);
      const destacado = toBool(item.destacado, 0);
      const activo = toBool(item.activo, 1);

      let existing = null;
      if (codigoRaw) {
        const [[found]] = await conn.query('SELECT id FROM productos WHERE codigo = ? LIMIT 1', [codigoRaw]);
        existing = found || null;
      }

      if (existing) {
        if (modo_duplicado === 'omitir') {
          omitidos++;
          continue;
        }
        await conn.query(
          `UPDATE productos
           SET nombre=?, descripcion=?, descripcion_corta=?, categoria_id=?, marca_id=?,
               unidad_id=?, precio_costo=?, precio_venta=?, precio_oferta=?, impuesto_pct=?,
               codigo_barras=?, peso_kg=?, es_perecedero=?, activo=?, destacado=?
           WHERE id=?`,
          [nombreFinal, descLarga, descCorta, categoriaId, marcaId,
           unidadId, precioCosto, precioVenta, precioOferta, impuestoPct,
           codigoBarras, pesoKg, esPerecedero, activo, destacado, existing.id]
        );

        const stockIni = toNumOrNull(item.stock_inicial);
        const stockMin = toNumOrNull(item.stock_minimo);
        if (almacen && (stockIni !== null || stockMin !== null)) {
          const [[inv]] = await conn.query(
            'SELECT id, stock_actual, stock_minimo FROM inventario WHERE producto_id = ? AND almacen_id = ? LIMIT 1',
            [existing.id, almacen.id]
          );
          if (inv) {
            const nuevoStock = stockIni !== null ? Math.max(0, stockIni) : inv.stock_actual;
            const nuevoMin = stockMin !== null ? Math.max(0, stockMin) : inv.stock_minimo;
            await conn.query(
              'UPDATE inventario SET stock_actual = ?, stock_minimo = ? WHERE id = ?',
              [nuevoStock, nuevoMin, inv.id]
            );
          } else {
            await conn.query(
              'INSERT INTO inventario (producto_id, almacen_id, stock_actual, stock_minimo) VALUES (?,?,?,?)',
              [existing.id, almacen.id, Math.max(0, stockIni ?? 0), Math.max(0, stockMin ?? 5)]
            );
          }
        }
        actualizados++;
      } else {
        const slug = `${slugify(nombreFinal, { lower: true, strict: true }) || 'prod'}-${tsBase}-${i + 1}`;
        const [ins] = await conn.query(
          `INSERT INTO productos
           (codigo, codigo_barras, nombre, slug, descripcion, descripcion_corta, categoria_id, marca_id,
            unidad_id, precio_costo, precio_venta, precio_oferta, impuesto_pct,
            tiene_variantes, peso_kg, es_perecedero, activo, destacado)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,?)`,
          [codigoFinal, codigoBarras, nombreFinal, slug, descLarga, descCorta, categoriaId, marcaId,
           unidadId, precioCosto, precioVenta, precioOferta, impuestoPct,
           pesoKg, esPerecedero, activo, destacado]
        );

        const stockIni = Math.max(0, toNumOrNull(item.stock_inicial) ?? 0);
        const stockMin = Math.max(0, toNumOrNull(item.stock_minimo) ?? 5);
        if (almacen) {
          const [invRes] = await conn.query(
            'INSERT INTO inventario (producto_id, almacen_id, stock_actual, stock_minimo) VALUES (?,?,?,?)',
            [ins.insertId, almacen.id, stockIni, stockMin]
          );
          if (stockIni > 0 && invRes.insertId) {
            await conn.query(
              `INSERT INTO movimientos_stock (inventario_id, tipo, cantidad, stock_anterior, stock_nuevo, observacion)
               VALUES (?,'entrada',?,0,?,'Importación masiva Excel')`,
              [invRes.insertId, stockIni, stockIni]
            );
          }
        }
        creados++;
      }
    }

    await conn.commit();
    return ok(
      res,
      { data: { creados, actualizados, omitidos, categorias_creadas, marcas_creadas } },
      'Importación masiva completada',
      201
    );
  } catch (err) {
    await conn.rollback();
    console.error('importarMasivo:', err);
    return fail(res, err.message || 'Error al importar productos', 500);
  } finally {
    conn.release();
  }
};
