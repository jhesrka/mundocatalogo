const db = require('../config/database');
const { ok, fail } = require('../utils/response');

exports.resumen = async (req, res) => {
  try {
    // KPIs principales
    const [[ventas_hoy]] = await db.query(
      `SELECT COALESCE(SUM(total),0) AS total, COUNT(*) AS pedidos
       FROM pedidos WHERE DATE(created_at) = CURDATE() AND estado NOT IN ('cancelado','devuelto')`
    );
    const [[ventas_mes]] = await db.query(
      `SELECT COALESCE(SUM(total),0) AS total, COUNT(*) AS pedidos
       FROM pedidos WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())
       AND estado NOT IN ('cancelado','devuelto')`
    );
    const [[total_productos]] = await db.query(
      'SELECT COUNT(*) AS total FROM productos WHERE activo = 1'
    );
    const [[total_clientes]] = await db.query(
      'SELECT COUNT(*) AS total FROM clientes WHERE activo = 1'
    );
    const [[bajo_stock]] = await db.query(
      'SELECT COUNT(*) AS total FROM inventario WHERE stock_actual <= stock_minimo'
    );
    const [[pedidos_pendientes]] = await db.query(
      "SELECT COUNT(*) AS total FROM pedidos WHERE estado_pago = 'pendiente' AND estado NOT IN ('cancelado','devuelto')"
    );

    return ok(res, {
      data: {
        ventas_hoy,
        ventas_mes,
        total_productos: total_productos.total,
        total_clientes: total_clientes.total,
        bajo_stock: bajo_stock.total,
        pedidos_pendientes: pedidos_pendientes.total,
      }
    });
  } catch (err) {
    console.error(err);
    return fail(res, 'Error al obtener resumen', 500);
  }
};

exports.ventasPorDia = async (req, res) => {
  try {
    const { dias = 30 } = req.query;
    const [rows] = await db.query(
      `SELECT DATE(created_at) AS fecha,
              COALESCE(SUM(total),0) AS total_ventas,
              COUNT(*) AS num_pedidos
       FROM pedidos
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       AND estado NOT IN ('cancelado','devuelto')
       GROUP BY DATE(created_at)
       ORDER BY fecha ASC`,
      [parseInt(dias)]
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error al obtener ventas por día', 500);
  }
};

exports.ventasPorCategoria = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.nombre AS categoria, COALESCE(SUM(pi.subtotal),0) AS total_ventas,
              SUM(pi.cantidad) AS unidades
       FROM pedido_items pi
       JOIN productos p   ON p.id = pi.producto_id
       JOIN categorias c  ON c.id = p.categoria_id
       JOIN pedidos pe    ON pe.id = pi.pedido_id
       WHERE pe.estado NOT IN ('cancelado','devuelto')
       AND pe.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY c.id
       ORDER BY total_ventas DESC
       LIMIT 10`
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};

exports.topClientes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, CONCAT(c.nombres,' ',COALESCE(c.apellidos,'')) AS nombre,
              c.email, COUNT(p.id) AS total_pedidos,
              COALESCE(SUM(p.total),0) AS total_gastado
       FROM pedidos p
       JOIN clientes c ON c.id = p.cliente_id
       WHERE p.estado NOT IN ('cancelado','devuelto')
       GROUP BY c.id
       ORDER BY total_gastado DESC
       LIMIT 10`
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};

exports.ultimosPedidos = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.numero, p.estado, p.estado_pago, p.total, p.metodo_pago,
              p.created_at,
              COALESCE(
                CONCAT_WS(' ', c.nombres, c.apellidos),
                'Invitado'
              ) AS cliente
       FROM pedidos p
       LEFT JOIN clientes c ON c.id = p.cliente_id
       ORDER BY p.created_at DESC
       LIMIT 8`
    );
    return ok(res, { data: rows });
  } catch (err) {
    console.error('ultimosPedidos:', err);
    return fail(res, 'Error', 500);
  }
};

exports.bajoStock = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.codigo, p.imagen_principal,
              i.stock_actual, i.stock_minimo,
              a.nombre AS almacen
       FROM inventario i
       JOIN productos p   ON p.id = i.producto_id
       JOIN almacenes a   ON a.id = i.almacen_id
       WHERE i.stock_actual <= i.stock_minimo AND p.activo = 1
       ORDER BY i.stock_actual ASC
       LIMIT 8`
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};

exports.productosTop = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.nombre, p.imagen_principal,
              COALESCE(SUM(pi.cantidad),0) AS unidades_vendidas,
              COALESCE(SUM(pi.subtotal),0) AS ingresos
       FROM pedido_items pi
       JOIN productos p ON p.id = pi.producto_id
       JOIN pedidos pe  ON pe.id = pi.pedido_id
       WHERE pe.estado NOT IN ('cancelado','devuelto')
         AND pe.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY p.id
       ORDER BY unidades_vendidas DESC
       LIMIT 5`
    );
    return ok(res, { data: rows });
  } catch (err) {
    return fail(res, 'Error', 500);
  }
};
